import { useNostr } from '@nostrify/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { NostrEvent } from '@nostrify/nostrify';

export interface BookReview {
  event: NostrEvent;
  title: string;
  summary: string;
  image: string;
  bookTitle: string;
  author: string;
  isbn: string;
  genres: string[];
  rating: number;
  publishedAt: number;
}

function parseReview(event: NostrEvent): BookReview | null {
  try {
    const title = event.tags.find(([t]) => t === 'title')?.[1] ?? '';
    const summary = event.tags.find(([t]) => t === 'summary')?.[1] ?? '';
    const image = event.tags.find(([t]) => t === 'image')?.[1] ?? '';
    const bookTitle = event.tags.find(([t]) => t === 'subject')?.[1] ?? title;
    const bookAuthor = event.tags.find(([t]) => t === 'author')?.[1] ?? '';
    const isbn = event.tags.find(([t]) => t === 'isbn')?.[1] ?? '';
    const genres = event.tags.filter(([t]) => t === 't').map(([, v]) => v);
    const ratingTag = event.tags.find(([t]) => t === 'rating')?.[1];
    const rating = ratingTag ? parseInt(ratingTag, 10) : 0;

    if (!title) return null;

    return {
      event,
      title,
      summary,
      image,
      bookTitle,
      author: bookAuthor,
      isbn,
      genres,
      rating,
      publishedAt: event.created_at,
    };
  } catch {
    return null;
  }
}

export function useReviews(limit = 30) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'reviews', limit],
    queryFn: async () => {
      const events = await nostr.query([{
        kinds: [30023],
        '#t': ['book-review'],
        limit,
      }], { signal: AbortSignal.timeout(10000) });

      return events
        .map(parseReview)
        .filter((r): r is BookReview => r !== null)
        .sort((a, b) => b.publishedAt - a.publishedAt);
    },
    staleTime: 60000,
  });
}

export function useUserReviews(pubkey: string | undefined, limit = 20) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'user-reviews', pubkey, limit],
    queryFn: async () => {
      if (!pubkey) return [];
      const events = await nostr.query([{
        kinds: [30023],
        authors: [pubkey],
        '#t': ['book-review'],
        limit,
      }], { signal: AbortSignal.timeout(10000) });

      return events
        .map(parseReview)
        .filter((r): r is BookReview => r !== null)
        .sort((a, b) => b.publishedAt - a.publishedAt);
    },
    enabled: !!pubkey,
    staleTime: 60000,
  });
}

export function useReviewBySlug(pubkey: string | undefined, slug: string | undefined) {
  const { nostr } = useNostr();

  return useQuery({
    queryKey: ['artisans', 'review', pubkey, slug],
    queryFn: async () => {
      if (!pubkey || !slug) return null;
      const events = await nostr.query([{
        kinds: [30023],
        authors: [pubkey],
        '#d': [slug],
      }], { signal: AbortSignal.timeout(8000) });

      if (!events.length) return null;
      return parseReview(events[0]);
    },
    enabled: !!pubkey && !!slug,
    staleTime: 60000,
  });
}

export function useInvalidateReviews() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['artisans', 'reviews'] });
}
