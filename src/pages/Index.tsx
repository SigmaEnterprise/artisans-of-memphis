import { useSeoMeta } from '@unhead/react';
import { BookOpen, Flame, Clock, Search } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { ReviewCard, ReviewCardSkeleton } from '@/components/ReviewCard';
import { WriteReviewDialog } from '@/components/WriteReviewDialog';
import { useReviews } from '@/hooks/useReviews';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useState, useMemo } from 'react';

const Index = () => {
  useSeoMeta({
    title: 'Artisans of Memphis — The Scriptorium',
    description: 'A decentralized, censorship-resistant book-tracking and social review platform built on Nostr.',
  });

  const [search, setSearch] = useState('');
  const { user } = useCurrentUser();
  const { data: reviews, isLoading, refetch } = useReviews(50);

  const filtered = useMemo(() => {
    if (!reviews || !search.trim()) return reviews ?? [];
    const q = search.toLowerCase();
    return reviews.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.bookTitle.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q) ||
      r.genres.some(g => g.toLowerCase().includes(q))
    );
  }, [reviews, search]);

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h2 className="font-serif text-2xl text-gold tracking-wide">The Scriptorium</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Immutable book reviews inscribed on the Nostr network
              </p>
            </div>
            {user && (
              <WriteReviewDialog onSuccess={() => refetch()} />
            )}
          </div>
          <div className="gold-divider mt-4" />
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reviews, books, authors, genres…"
              className="pl-9 bg-card border-border focus:border-gold/50 text-sm"
            />
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground hover:text-gold gap-1.5"
            >
              <Flame className="w-3.5 h-3.5" />
              Hot
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground hover:text-gold gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              Latest
            </Button>
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <ReviewCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="space-y-4">
            {filtered.map((review) => (
              <ReviewCard key={review.event.id} review={review} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-sm bg-stone border border-border flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-muted-foreground/30" />
            </div>
            <h3 className="font-serif text-lg text-muted-foreground mb-2">
              {search ? 'No matching reviews found' : 'The scrolls are empty'}
            </h3>
            <p className="text-sm text-muted-foreground/60 max-w-sm mx-auto mb-6">
              {search
                ? 'Try different search terms or browse all reviews.'
                : 'Be the first scribe to inscribe a review on the blockchain.'}
            </p>
            {user && !search && (
              <WriteReviewDialog onSuccess={() => refetch()}>
                <Button className="bg-gold hover:bg-gold/90 text-obsidian font-semibold">
                  Write the First Review
                </Button>
              </WriteReviewDialog>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Index;
