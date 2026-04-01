import { useNostr } from '@nostrify/react';
import { useQuery } from '@tanstack/react-query';
import type { NostrEvent } from '@nostrify/nostrify';

export interface BookClubEvent {
  event: NostrEvent;
  id: string;
  title: string;
  start: number;
  end?: number;
  location?: string;
  about?: string;
  image?: string;
  bookTitle?: string;
  bookIsbn?: string;
  organizer: string;
  isTimeBased: boolean;
  url?: string;
}

function parseBookClubEvent(event: NostrEvent): BookClubEvent | null {
  try {
    const d = event.tags.find(([t]) => t === 'd')?.[1];
    const title = event.tags.find(([t]) => t === 'title')?.[1];
    const startTag = event.tags.find(([t]) => t === 'start')?.[1];

    if (!d || !title || !startTag) return null;

    const isTimeBased = event.kind === 31923;
    const start = isTimeBased
      ? parseInt(startTag, 10)
      : Math.floor(new Date(startTag).getTime() / 1000);

    const endTag = event.tags.find(([t]) => t === 'end')?.[1];
    let end: number | undefined;
    if (endTag) {
      end = isTimeBased
        ? parseInt(endTag, 10)
        : Math.floor(new Date(endTag).getTime() / 1000);
    }

    return {
      event,
      id: d,
      title,
      start,
      end,
      location: event.tags.find(([t]) => t === 'location')?.[1],
      about: event.content || event.tags.find(([t]) => t === 'summary')?.[1],
      image: event.tags.find(([t]) => t === 'image')?.[1],
      bookTitle: event.tags.find(([t]) => t === 'subject')?.[1],
      bookIsbn: event.tags.find(([t]) => t === 'isbn')?.[1],
      organizer: event.pubkey,
      isTimeBased,
      url: event.tags.find(([t]) => t === 'url')?.[1],
    };
  } catch {
    return null;
  }
}

export function useBookClubEvents(limit = 20) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'book-club-events', limit],
    queryFn: async () => {
      const now = Math.floor(Date.now() / 1000);

      const events = await nostr.query([{
        kinds: [31922, 31923],
        '#t': ['book-club'],
        limit,
      }], { signal: AbortSignal.timeout(10000) });

      const parsed = events
        .map(parseBookClubEvent)
        .filter((e): e is BookClubEvent => e !== null)
        .sort((a, b) => a.start - b.start);

      // Split into upcoming and past
      const upcoming = parsed.filter(e => e.start >= now || (e.end && e.end >= now));
      const past = parsed.filter(e => e.start < now && (!e.end || e.end < now));

      return { upcoming, past, all: parsed };
    },
    staleTime: 120000,
  });
}
