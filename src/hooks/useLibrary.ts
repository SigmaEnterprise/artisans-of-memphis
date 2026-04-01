import { useNostr } from '@nostrify/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import type { NostrEvent } from '@nostrify/nostrify';

export type ShelfType = 'want-to-read' | 'reading' | 'finished';

export interface BookEntry {
  isbn?: string;
  title: string;
  author?: string;
  cover?: string;
  addedAt: number;
}

export interface Shelf {
  type: ShelfType;
  label: string;
  books: BookEntry[];
  event?: NostrEvent;
}

const SHELF_LABELS: Record<ShelfType, string> = {
  'want-to-read': 'Want to Read',
  'reading': 'Reading',
  'finished': 'Finished',
};

function parseShelf(event: NostrEvent, type: ShelfType): Shelf {
  const books: BookEntry[] = event.tags
    .filter(([t]) => t === 'b' || t === 'isbn' || t === 'i')
    .map(([, value, , title, author, cover]) => ({
      isbn: value,
      title: title ?? value,
      author: author,
      cover: cover,
      addedAt: event.created_at,
    }));

  return {
    type,
    label: SHELF_LABELS[type],
    books,
    event,
  };
}

export function useLibrary(pubkey: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'library', pubkey],
    queryFn: async (): Promise<Record<ShelfType, Shelf>> => {
      if (!pubkey) {
        return {
          'want-to-read': { type: 'want-to-read', label: 'Want to Read', books: [] },
          'reading': { type: 'reading', label: 'Reading', books: [] },
          'finished': { type: 'finished', label: 'Finished', books: [] },
        };
      }

      const events = await nostr.query([{
        kinds: [30003],
        authors: [pubkey],
        '#d': ['want-to-read', 'reading', 'finished'],
      }], { signal: AbortSignal.timeout(8000) });

      const shelves: Record<ShelfType, Shelf> = {
        'want-to-read': { type: 'want-to-read', label: 'Want to Read', books: [] },
        'reading': { type: 'reading', label: 'Reading', books: [] },
        'finished': { type: 'finished', label: 'Finished', books: [] },
      };

      for (const event of events) {
        const d = event.tags.find(([t]) => t === 'd')?.[1] as ShelfType | undefined;
        if (d && d in shelves) {
          shelves[d] = parseShelf(event, d);
        }
      }

      return shelves;
    },
    enabled: !!pubkey,
    staleTime: 30000,
  });
}

export function useAddToShelf() {
  const { user } = useCurrentUser();
  const { mutateAsync: publish } = useNostrPublish();
  const { nostr } = useNostr();
  const queryClient = useQueryClient();

  const addToShelf = async (
    shelfType: ShelfType,
    book: { isbn: string; title: string; author?: string; cover?: string }
  ) => {
    if (!user) throw new Error('Not logged in');

    // Fetch existing shelf
    const existing = await nostr.query([{
      kinds: [30003],
      authors: [user.pubkey],
      '#d': [shelfType],
    }], { signal: AbortSignal.timeout(5000) });

    const existingEvent = existing[0];
    const existingTags = existingEvent?.tags ?? [];

    // Build updated tags preserving existing books
    const bookTag: string[] = ['b', book.isbn, '', book.title, book.author ?? '', book.cover ?? ''];

    // Remove any existing entry for this ISBN
    const filteredTags = existingTags.filter(
      ([t, val]) => !(t === 'b' && val === book.isbn)
    );

    await publish({
      kind: 30003,
      content: '',
      tags: [
        ['d', shelfType],
        ['title', SHELF_LABELS[shelfType]],
        ...filteredTags.filter(([t]) => t === 'b'),
        bookTag,
      ],
    });

    queryClient.invalidateQueries({ queryKey: ['artisans', 'library', user.pubkey] });
  };

  const removeFromShelf = async (shelfType: ShelfType, isbn: string) => {
    if (!user) throw new Error('Not logged in');

    const existing = await nostr.query([{
      kinds: [30003],
      authors: [user.pubkey],
      '#d': [shelfType],
    }], { signal: AbortSignal.timeout(5000) });

    const existingEvent = existing[0];
    if (!existingEvent) return;

    const filteredTags = existingEvent.tags.filter(
      ([t, val]) => !(t === 'b' && val === isbn)
    );

    await publish({
      kind: 30003,
      content: '',
      tags: filteredTags,
    });

    queryClient.invalidateQueries({ queryKey: ['artisans', 'library', user.pubkey] });
  };

  return { addToShelf, removeFromShelf };
}

export function useBookShelfStatus(pubkey: string | undefined, isbn: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'shelf-status', pubkey, isbn],
    queryFn: async (): Promise<ShelfType | null> => {
      if (!pubkey || !isbn) return null;

      const events = await nostr.query([{
        kinds: [30003],
        authors: [pubkey],
        '#d': ['want-to-read', 'reading', 'finished'],
      }], { signal: AbortSignal.timeout(5000) });

      for (const event of events) {
        const hasBook = event.tags.some(([t, val]) => t === 'b' && val === isbn);
        if (hasBook) {
          const d = event.tags.find(([t]) => t === 'd')?.[1] as ShelfType;
          return d ?? null;
        }
      }

      return null;
    },
    enabled: !!pubkey && !!isbn,
    staleTime: 30000,
  });
}
