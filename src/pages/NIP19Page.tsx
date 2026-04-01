import { nip19 } from 'nostr-tools';
import { useParams, Link } from 'react-router-dom';
import NotFound from './NotFound';
import { AppLayout } from '@/components/AppLayout';
import { useAuthor } from '@/hooks/useAuthor';
import { useUserReviews, useReviewBySlug } from '@/hooks/useReviews';
import { ReviewCard, ReviewCardSkeleton } from '@/components/ReviewCard';
import { WriteReviewDialog } from '@/components/WriteReviewDialog';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { genUserName } from '@/lib/genUserName';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, Globe, Zap, MessageSquare, ArrowLeft } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useSeoMeta } from '@unhead/react';
import { useDMContext } from '@/hooks/useDMContext';
import { MESSAGE_PROTOCOL } from '@/lib/dmConstants';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

function ProfilePage({ pubkey }: { pubkey: string }) {
  const author = useAuthor(pubkey);
  const { data: reviews, isLoading } = useUserReviews(pubkey);
  const { user } = useCurrentUser();
  const { sendMessage } = useDMContext();
  const [msgSent, setMsgSent] = useState(false);
  const metadata = author.data?.metadata;
  const displayName = metadata?.name ?? genUserName(pubkey);
  const npub = nip19.npubEncode(pubkey);
  const shortNpub = `${npub.slice(0, 12)}…${npub.slice(-6)}`;

  useSeoMeta({
    title: `${displayName} — Artisans of Memphis`,
    description: metadata?.about ?? 'Nostr reader profile',
  });

  const handleMessageReviewer = async () => {
    if (!user) return;
    try {
      await sendMessage({
        recipientPubkey: pubkey,
        content: "Hello, I'd love to discuss your book reviews!",
        protocol: MESSAGE_PROTOCOL.NIP17,
      });
      setMsgSent(true);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Banner */}
        {metadata?.banner ? (
          <div className="h-32 rounded-sm overflow-hidden mb-0 -mx-4">
            <img src={metadata.banner} alt="Banner" className="w-full h-full object-cover opacity-50" />
          </div>
        ) : (
          <div className="h-16 rounded-sm bg-gradient-to-r from-gold/5 via-gold/10 to-gold/5 mb-0" />
        )}

        {/* Profile card */}
        <Card className="bg-card border-border mb-8">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <Avatar className="w-16 h-16 border-2 border-gold/30">
                <AvatarImage src={metadata?.picture} alt={displayName} />
                <AvatarFallback className="bg-stone text-gold text-xl font-serif">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h2 className="font-serif text-xl text-gold">{displayName}</h2>
                {metadata?.display_name && metadata.display_name !== metadata.name && (
                  <p className="text-sm text-muted-foreground">{metadata.display_name}</p>
                )}
                <p className="text-xs font-mono text-muted-foreground/60 mt-1 truncate">{shortNpub}</p>
                {metadata?.nip05 && (
                  <p className="text-xs text-gold/60 mt-0.5">{metadata.nip05}</p>
                )}
                {metadata?.about && (
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed line-clamp-4">
                    {metadata.about}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  {metadata?.website && (
                    <a href={metadata.website} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 text-xs text-gold/70 hover:text-gold transition-colors">
                      <Globe className="w-3 h-3" />
                      {metadata.website.replace(/^https?:\/\//, '')}
                    </a>
                  )}
                  {metadata?.lud16 && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground/60">
                      <Zap className="w-3 h-3 text-gold/40" />
                      {metadata.lud16}
                    </span>
                  )}
                  <Badge variant="outline" className="text-[10px] border-border">
                    <BookOpen className="w-2.5 h-2.5 mr-1" />
                    {reviews?.length ?? 0} reviews
                  </Badge>
                </div>
                {user && user.pubkey !== pubkey && (
                  <div className="flex items-center gap-2 mt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs border-border hover:border-gold/30 hover:text-gold gap-1.5"
                      onClick={handleMessageReviewer}
                      disabled={msgSent}
                    >
                      <MessageSquare className="w-3 h-3" />
                      {msgSent ? 'Message sent!' : 'Message Reviewer'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reviews */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif text-lg text-gold">Reviews by {displayName}</h3>
            {user?.pubkey === pubkey && (
              <WriteReviewDialog />
            )}
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <ReviewCardSkeleton key={i} />)}
            </div>
          ) : reviews && reviews.length > 0 ? (
            <div className="space-y-4">
              {reviews.map(r => <ReviewCard key={r.event.id} review={r} />)}
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-10 h-10 mx-auto mb-3 text-muted-foreground/20" />
              <p className="text-muted-foreground">No reviews yet</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

function ReviewDetailPage({ pubkey, slug }: { pubkey: string; slug: string }) {
  const { data: review, isLoading } = useReviewBySlug(pubkey, slug);
  const author = useAuthor(pubkey);
  const metadata = author.data?.metadata;
  const displayName = metadata?.name ?? genUserName(pubkey);
  const npub = nip19.npubEncode(pubkey);

  useSeoMeta({
    title: review?.title ?? 'Review — Artisans of Memphis',
    description: review?.summary,
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          <div className="shimmer h-8 w-2/3 rounded" />
          <div className="shimmer h-4 w-1/2 rounded" />
          <div className="space-y-2 mt-6">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="shimmer h-4 rounded" />)}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!review) return <NotFound />;

  const naddr = nip19.naddrEncode({ kind: 30023, pubkey, identifier: slug });

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Back */}
        <Button asChild variant="ghost" size="sm" className="mb-6 text-muted-foreground hover:text-gold h-7 px-2">
          <Link to="/">
            <ArrowLeft className="w-3.5 h-3.5 mr-1" />
            Back to Scriptorium
          </Link>
        </Button>

        {/* Cover + Title */}
        <div className="flex gap-6 mb-8">
          {review.image && (
            <div className="flex-shrink-0">
              <img
                src={review.image}
                alt={review.bookTitle}
                className="w-32 h-48 object-cover rounded-sm border border-border gold-glow-sm"
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-2xl text-gold leading-tight mb-2">{review.title}</h1>
            {review.bookTitle && (
              <p className="text-muted-foreground text-sm mb-1">
                <span className="text-muted-foreground/60">Book: </span>
                {review.bookTitle}
                {review.author && <span> by <em>{review.author}</em></span>}
              </p>
            )}
            {review.isbn && (
              <p className="text-[11px] font-mono text-muted-foreground/50 mb-2">ISBN: {review.isbn}</p>
            )}
            {review.rating > 0 && (
              <div className="flex items-center gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={cn('w-4 h-4', i < review.rating ? 'text-gold fill-gold' : 'text-border')} />
                ))}
                <span className="text-xs text-muted-foreground ml-1">{review.rating}/5</span>
              </div>
            )}
            <Link to={`/${npub}`} className="flex items-center gap-2 group">
              <Avatar className="w-6 h-6 border border-border">
                <AvatarImage src={metadata?.picture} />
                <AvatarFallback className="bg-stone text-[10px]">{displayName.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground group-hover:text-gold transition-colors">{displayName}</span>
              <span className="text-[10px] text-muted-foreground/50">
                · {format(new Date(review.publishedAt * 1000), 'MMMM d, yyyy')}
              </span>
            </Link>

            {review.genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {review.genres.map(g => (
                  <Badge key={g} variant="outline" className="text-[10px] border-gold/20 text-gold/60 px-1.5 py-0">
                    {g}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        {review.summary && (
          <div className="border border-gold/10 bg-gold/5 rounded-sm px-4 py-3 mb-6">
            <p className="text-sm text-muted-foreground/80 italic">"{review.summary}"</p>
          </div>
        )}

        <div className="gold-divider mb-6" />

        {/* Full content */}
        <article className="review-prose">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {review.event.content}
          </ReactMarkdown>
        </article>

        <div className="gold-divider mt-8 mb-4" />

        {/* Footer */}
        <div className="flex items-center justify-between text-[10px] text-muted-foreground/50">
          <span className="font-mono">nostr:{naddr.slice(0, 20)}…</span>
          <a
            href={`https://njump.me/${naddr}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 hover:text-gold transition-colors"
          >
            View on njump.me
          </a>
        </div>
      </div>
    </AppLayout>
  );
}

export function NIP19Page() {
  const { nip19: identifier } = useParams<{ nip19: string }>();

  if (!identifier) return <NotFound />;

  let decoded;
  try {
    decoded = nip19.decode(identifier);
  } catch {
    return <NotFound />;
  }

  const { type } = decoded;

  switch (type) {
    case 'npub':
      return <ProfilePage pubkey={decoded.data as string} />;

    case 'nprofile':
      return <ProfilePage pubkey={(decoded.data as { pubkey: string }).pubkey} />;

    case 'naddr': {
      const data = decoded.data as { kind: number; pubkey: string; identifier: string };
      if (data.kind === 30023) {
        return <ReviewDetailPage pubkey={data.pubkey} slug={data.identifier} />;
      }
      return <NotFound />;
    }

    case 'note':
    case 'nevent':
      return <NotFound />;

    default:
      return <NotFound />;
  }
}
