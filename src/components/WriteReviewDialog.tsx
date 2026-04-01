import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PenLine, Eye, BookOpen, Star, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/utils';

const reviewSchema = z.object({
  reviewTitle: z.string().min(3, 'Title must be at least 3 characters'),
  bookTitle: z.string().min(1, 'Book title is required'),
  bookAuthor: z.string().optional(),
  isbn: z.string().optional(),
  coverUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  summary: z.string().min(10, 'Summary must be at least 10 characters'),
  content: z.string().min(50, 'Review must be at least 50 characters'),
  genres: z.string().optional(),
  rating: z.number().min(0).max(5),
});

type ReviewFormData = z.infer<typeof reviewSchema>;

interface WriteReviewDialogProps {
  children?: React.ReactNode;
  onSuccess?: () => void;
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star === value ? 0 : star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          className="transition-transform hover:scale-110"
        >
          <Star
            className={cn(
              'w-5 h-5 transition-colors',
              star <= (hover || value)
                ? 'text-gold fill-gold'
                : 'text-muted-foreground/40'
            )}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="text-xs text-muted-foreground ml-1">{value}/5</span>
      )}
    </div>
  );
}

export function WriteReviewDialog({ children, onSuccess }: WriteReviewDialogProps) {
  const [open, setOpen] = useState(false);
  const [genreInput, setGenreInput] = useState('');
  const [genres, setGenres] = useState<string[]>(['book-review']);
  const [rating, setRating] = useState(0);
  const { user } = useCurrentUser();
  const { mutateAsync: publish, isPending } = useNostrPublish();
  const { toast } = useToast();

  const form = useForm<ReviewFormData>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      reviewTitle: '',
      bookTitle: '',
      bookAuthor: '',
      isbn: '',
      coverUrl: '',
      summary: '',
      content: '',
      genres: '',
      rating: 0,
    },
  });

  const contentValue = form.watch('content');

  const addGenre = (g: string) => {
    const clean = g.trim().toLowerCase().replace(/\s+/g, '-');
    if (clean && !genres.includes(clean)) {
      setGenres(prev => [...prev, clean]);
    }
    setGenreInput('');
  };

  const removeGenre = (g: string) => {
    if (g === 'book-review') return; // keep required tag
    setGenres(prev => prev.filter(x => x !== g));
  };

  const onSubmit = async (data: ReviewFormData) => {
    if (!user) return;

    const slug = `${data.bookTitle.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

    try {
      const tags: string[][] = [
        ['d', slug],
        ['title', data.reviewTitle],
        ['subject', data.bookTitle],
        ['summary', data.summary],
        ['published_at', String(Math.floor(Date.now() / 1000))],
        ...genres.map(g => ['t', g]),
      ];

      if (data.bookAuthor) tags.push(['author', data.bookAuthor]);
      if (data.isbn) tags.push(['isbn', data.isbn]);
      if (data.coverUrl) tags.push(['image', data.coverUrl]);
      if (rating > 0) tags.push(['rating', String(rating)]);

      await publish({
        kind: 30023,
        content: data.content,
        tags,
      });

      toast({
        title: 'Review published',
        description: `"${data.reviewTitle}" has been inscribed on the blockchain.`,
      });

      form.reset();
      setGenres(['book-review']);
      setRating(0);
      setOpen(false);
      onSuccess?.();
    } catch (err) {
      toast({
        title: 'Failed to publish',
        description: (err as Error).message,
        variant: 'destructive',
      });
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ?? (
          <Button className="bg-gold hover:bg-gold/90 text-obsidian font-semibold">
            <PenLine className="w-4 h-4 mr-2" />
            Write a Review
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-serif text-gold flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            The Scriptorium — New Review
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Review Title *</Label>
              <Input
                {...form.register('reviewTitle')}
                placeholder="e.g. An Odyssey Through Consciousness"
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
              {form.formState.errors.reviewTitle && (
                <p className="text-xs text-destructive">{form.formState.errors.reviewTitle.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Book Title *</Label>
              <Input
                {...form.register('bookTitle')}
                placeholder="e.g. Dune"
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
              {form.formState.errors.bookTitle && (
                <p className="text-xs text-destructive">{form.formState.errors.bookTitle.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Author</Label>
              <Input
                {...form.register('bookAuthor')}
                placeholder="Frank Herbert"
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">ISBN</Label>
              <Input
                {...form.register('isbn')}
                placeholder="978-0-441-01359-4"
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Cover Image URL</Label>
              <Input
                {...form.register('coverUrl')}
                placeholder="https://..."
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Rating</Label>
            <StarPicker value={rating} onChange={setRating} />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Summary (one-liner) *</Label>
            <Input
              {...form.register('summary')}
              placeholder="A masterwork of speculative fiction exploring power, religion, and ecology…"
              className="bg-background border-border focus:border-gold/50 text-sm"
            />
            {form.formState.errors.summary && (
              <p className="text-xs text-destructive">{form.formState.errors.summary.message}</p>
            )}
          </div>

          {/* Markdown Editor */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Review Content * (Markdown supported)</Label>
            <Tabs defaultValue="write">
              <TabsList className="bg-background border border-border h-7 mb-2">
                <TabsTrigger value="write" className="text-xs h-5 data-[state=active]:bg-gold/10 data-[state=active]:text-gold">
                  <PenLine className="w-3 h-3 mr-1" />Write
                </TabsTrigger>
                <TabsTrigger value="preview" className="text-xs h-5 data-[state=active]:bg-gold/10 data-[state=active]:text-gold">
                  <Eye className="w-3 h-3 mr-1" />Preview
                </TabsTrigger>
              </TabsList>
              <TabsContent value="write">
                <Textarea
                  {...form.register('content')}
                  placeholder="# My Thoughts&#10;&#10;Begin your review here... Markdown is supported."
                  className="bg-background border-border focus:border-gold/50 text-sm font-mono min-h-48 resize-y"
                />
              </TabsContent>
              <TabsContent value="preview">
                <div className="min-h-48 p-3 bg-background border border-border rounded-sm review-prose text-sm">
                  {contentValue ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {contentValue}
                    </ReactMarkdown>
                  ) : (
                    <p className="text-muted-foreground/50 italic text-xs">
                      Nothing to preview yet…
                    </p>
                  )}
                </div>
              </TabsContent>
            </Tabs>
            {form.formState.errors.content && (
              <p className="text-xs text-destructive">{form.formState.errors.content.message}</p>
            )}
          </div>

          {/* Genre Tags */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Genre Tags</Label>
            <div className="flex gap-2">
              <Input
                value={genreInput}
                onChange={(e) => setGenreInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addGenre(genreInput);
                  }
                }}
                placeholder="Add genre (press Enter)…"
                className="bg-background border-border focus:border-gold/50 text-sm"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addGenre(genreInput)}
                className="border-border hover:border-gold/30 flex-shrink-0"
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {genres.map((g) => (
                <Badge
                  key={g}
                  variant="outline"
                  className="text-xs border-gold/30 text-gold/80 flex items-center gap-1 pr-1"
                >
                  {g}
                  {g !== 'book-review' && (
                    <button
                      type="button"
                      onClick={() => removeGenre(g)}
                      className="ml-0.5 hover:text-gold"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="text-muted-foreground"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-gold hover:bg-gold/90 text-obsidian font-semibold"
            >
              {isPending ? (
                <>Publishing…</>
              ) : (
                <>
                  <PenLine className="w-4 h-4 mr-2" />
                  Publish to Nostr
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
