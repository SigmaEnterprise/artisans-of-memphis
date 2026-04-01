import { useNostr } from '@nostrify/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NostrEvent } from '@nostrify/nostrify';

export interface WikiBook {
  event: NostrEvent;
  slug: string;
  title: string;
  author: string;
  isbn: string;
  genre: string[];
  cover: string;
  description: string;
  publishYear?: string;
  publisher?: string;
  language?: string;
}

function parseWikiBook(event: NostrEvent): WikiBook | null {
  try {
    const slug = event.tags.find(([t]) => t === 'd')?.[1];
    const title = event.tags.find(([t]) => t === 'title')?.[1] ?? '';

    if (!slug || !title) return null;

    return {
      event,
      slug,
      title,
      author: event.tags.find(([t]) => t === 'author')?.[1] ?? '',
      isbn: event.tags.find(([t]) => t === 'isbn')?.[1] ?? '',
      genre: event.tags.filter(([t]) => t === 't').map(([, v]) => v),
      cover: event.tags.find(([t]) => t === 'image')?.[1] ?? '',
      description: event.content,
      publishYear: event.tags.find(([t]) => t === 'published')?.[1],
      publisher: event.tags.find(([t]) => t === 'publisher')?.[1],
      language: event.tags.find(([t]) => t === 'language')?.[1],
    };
  } catch {
    return null;
  }
}

export function useWikiBooks(search?: string, limit = 30) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'wiki', search, limit],
    queryFn: async () => {
      const filter: Record<string, unknown> = {
        kinds: [30818],
        limit,
      };

      if (search) {
        filter['search'] = search;
      }

      // Query wiki events tagged as books
      const events = await nostr.query([{
        kinds: [30818],
        '#t': ['book'],
        limit,
      }], { signal: AbortSignal.timeout(10000) });

      const books = events
        .map(parseWikiBook)
        .filter((b): b is WikiBook => b !== null);

      // Client-side search if relay doesn't support NIP-50 search
      if (search) {
        const q = search.toLowerCase();
        return books.filter(b =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.includes(q) ||
          b.genre.some(g => g.toLowerCase().includes(q))
        );
      }

      return books;
    },
    staleTime: 60000,
  });
}

export function useWikiBook(pubkey: string | undefined, slug: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'wiki-book', pubkey, slug],
    queryFn: async () => {
      if (!pubkey || !slug) return null;

      const events = await nostr.query([{
        kinds: [30818],
        authors: [pubkey],
        '#d': [slug],
      }], { signal: AbortSignal.timeout(8000) });

      if (!events.length) return null;
      return parseWikiBook(events[0]);
    },
    enabled: !!pubkey && !!slug,
    staleTime: 60000,
  });
}

export function useInvalidateWiki() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['artisans', 'wiki'] });
}
