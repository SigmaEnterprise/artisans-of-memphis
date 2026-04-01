import { useState } from 'react';
import { Link } from 'react-router-dom';
import { nip19 } from 'nostr-tools';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Star, BookOpen, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ZapButton } from '@/components/ZapButton';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';
import { cn } from '@/lib/utils';
import type { BookReview } from '@/hooks/useReviews';
import { formatDistanceToNow } from 'date-fns';
import type { Event } from 'nostr-tools';

interface ReviewCardProps {
  review: BookReview;
  className?: string;
}

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            'w-3 h-3',
            i < rating ? 'text-gold fill-gold' : 'text-muted-foreground/30'
          )}
        />
      ))}
    </div>
  );
}

export function ReviewCard({ review, className }: ReviewCardProps) {
  const [expanded, setExpanded] = useState(false);
  const author = useAuthor(review.event.pubkey);
  const metadata = author.data?.metadata;

  const displayName = metadata?.name ?? genUserName(review.event.pubkey);
  const npub = nip19.npubEncode(review.event.pubkey);
  const reviewSlug = review.event.tags.find(([t]) => t === 'd')?.[1] ?? review.event.id;
  const naddr = nip19.naddrEncode({
    kind: 30023,
    pubkey: review.event.pubkey,
    identifier: reviewSlug,
  });

  const timeAgo = formatDistanceToNow(new Date(review.publishedAt * 1000), { addSuffix: true });

  const previewContent = review.event.content.slice(0, 400);
  const hasMore = review.event.content.length > 400;

  return (
    <Card className={cn(
      'group bg-card border-border hover:border-gold/20 transition-all duration-300 overflow-hidden fade-in-up',
      className
    )}>
      <div className="flex gap-0">
        {/* Book Cover - Fixed aspect ratio column */}
        <div className="w-28 flex-shrink-0 relative overflow-hidden">
          {review.image ? (
            <img
              src={review.image}
              alt={review.bookTitle}
              className="w-full h-full object-cover"
              style={{ minHeight: '160px' }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="w-full h-full min-h-[160px] bg-stone flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-muted-foreground/30" />
            </div>
          )}
          {/* Gold overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        </div>

        {/* Content */}
        <div className="flex-1 p-4 min-w-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <h3 className="font-serif text-sm font-semibold text-gold leading-tight line-clamp-2">
                {review.title}
              </h3>
              {review.bookTitle && review.bookTitle !== review.title && (
                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                  Re: {review.bookTitle}
                  {review.author && ` by ${review.author}`}
                </p>
              )}
            </div>
            {review.rating > 0 && (
              <div className="flex-shrink-0">
                <StarRating rating={review.rating} />
              </div>
            )}
          </div>

          {/* Author info */}
          <Link to={`/${npub}`} className="flex items-center gap-2 mb-3 group/author">
            <Avatar className="w-5 h-5 border border-border">
              <AvatarImage src={metadata?.picture} alt={displayName} />
              <AvatarFallback className="bg-stone text-[9px] text-muted-foreground">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs text-muted-foreground group-hover/author:text-gold transition-colors truncate">
              {displayName}
            </span>
            <span className="text-[10px] text-muted-foreground/50 flex-shrink-0">
              · {timeAgo}
            </span>
          </Link>

          {/* Summary */}
          {review.summary && !expanded && (
            <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
              {review.summary}
            </p>
          )}

          {/* Content */}
          <div className={cn(
            'text-xs review-prose overflow-hidden transition-all duration-300',
            expanded ? 'max-h-none' : 'max-h-16 line-clamp-3'
          )}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {expanded ? review.event.content : previewContent}
            </ReactMarkdown>
          </div>

          {/* Genres */}
          {review.genres.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {review.genres.slice(0, 4).map((genre) => (
                <Badge
                  key={genre}
                  variant="outline"
                  className="text-[9px] px-1.5 py-0 border-gold/20 text-gold/70 hover:border-gold/40 hover:text-gold transition-colors cursor-pointer"
                >
                  {genre}
                </Badge>
              ))}
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-border/50">
            <div className="flex items-center gap-1">
              {hasMore && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[10px] px-2 text-muted-foreground hover:text-gold transition-colors"
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? (
                    <><ChevronUp className="w-3 h-3 mr-1" />Collapse</>
                  ) : (
                    <><ChevronDown className="w-3 h-3 mr-1" />Read more</>
                  )}
                </Button>
              )}
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] px-2 text-muted-foreground hover:text-gold transition-colors"
              >
                <Link to={`/${naddr}`}>
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Full review
                </Link>
              </Button>
            </div>

            <ZapButton
              target={review.event as Event}
              className="text-muted-foreground hover:text-gold transition-colors text-[10px]"
              showCount={true}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}

export function ReviewCardSkeleton() {
  return (
    <Card className="overflow-hidden border-border">
      <div className="flex gap-0">
        <div className="w-28 min-h-[160px] shimmer flex-shrink-0" />
        <div className="flex-1 p-4 space-y-3">
          <div className="shimmer h-4 w-3/4 rounded" />
          <div className="shimmer h-3 w-1/2 rounded" />
          <div className="flex items-center gap-2">
            <div className="shimmer w-5 h-5 rounded-full" />
            <div className="shimmer h-3 w-24 rounded" />
          </div>
          <div className="space-y-1.5">
            <div className="shimmer h-3 w-full rounded" />
            <div className="shimmer h-3 w-4/5 rounded" />
            <div className="shimmer h-3 w-2/3 rounded" />
          </div>
        </div>
      </div>
    </Card>
  );
}
