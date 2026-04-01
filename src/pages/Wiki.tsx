import { useSeoMeta } from '@unhead/react';
import { ScrollText, Search, Plus, BookOpen, Edit, Globe, Loader2 } from 'lucide-react';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AppLayout } from '@/components/AppLayout';
import { useWikiBooks, useInvalidateWiki } from '@/hooks/useWikiBooks';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useToast } from '@/hooks/useToast';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { LoginArea } from '@/components/auth/LoginArea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

function AddWikiDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [cover, setCover] = useState('');
  const [genres, setGenres] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState('');
  const [language, setLanguage] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const { mutateAsync: publish } = useNostrPublish();
  const { toast } = useToast();
  const invalidate = useInvalidateWiki();

  const handleSubmit = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      const slug = `${title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}-${Date.now()}`;
      const genreList = genres.split(',').map(g => g.trim()).filter(Boolean);

      const tags: string[][] = [
        ['d', slug],
        ['title', title.trim()],
        ['t', 'book'],
        ...genreList.map(g => ['t', g.toLowerCase().replace(/\s+/g, '-')]),
      ];

      if (author.trim()) tags.push(['author', author.trim()]);
      if (isbn.trim()) tags.push(['isbn', isbn.trim()]);
      if (cover.trim()) tags.push(['image', cover.trim()]);
      if (publisher.trim()) tags.push(['publisher', publisher.trim()]);
      if (publishYear.trim()) tags.push(['published', publishYear.trim()]);
      if (language.trim()) tags.push(['language', language.trim()]);

      await publish({
        kind: 30818,
        content: description,
        tags,
      });

      toast({ title: 'Book inscribed', description: `"${title}" added to the Wiki.` });
      setTitle(''); setAuthor(''); setIsbn(''); setCover('');
      setGenres(''); setPublisher(''); setPublishYear('');
      setLanguage(''); setDescription('');
      setOpen(false);
      onSuccess?.();
      invalidate();
    } catch (err) {
      toast({ title: 'Failed', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-gold hover:bg-gold/90 text-obsidian font-semibold h-8 text-xs gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Add Book
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-gold flex items-center gap-2">
            <Edit className="w-4 h-4" />
            Inscribe a Book Record
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <p className="text-xs text-muted-foreground/70 italic">
            NIP-54 Wiki event — this entry becomes part of a collaborative, version-tracked book catalogue.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs text-muted-foreground">Title *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)}
                placeholder="Dune" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Author</Label>
              <Input value={author} onChange={e => setAuthor(e.target.value)}
                placeholder="Frank Herbert" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">ISBN</Label>
              <Input value={isbn} onChange={e => setIsbn(e.target.value)}
                placeholder="978-0-441-01359-4" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Publisher</Label>
              <Input value={publisher} onChange={e => setPublisher(e.target.value)}
                placeholder="Chilton Books" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Year Published</Label>
              <Input value={publishYear} onChange={e => setPublishYear(e.target.value)}
                placeholder="1965" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Language</Label>
              <Input value={language} onChange={e => setLanguage(e.target.value)}
                placeholder="English" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Genres (comma separated)</Label>
              <Input value={genres} onChange={e => setGenres(e.target.value)}
                placeholder="sci-fi, epic, ecology" className="bg-background border-border text-sm" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Cover Image URL</Label>
            <Input value={cover} onChange={e => setCover(e.target.value)}
              placeholder="https://..." className="bg-background border-border text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Description (Markdown)</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Brief description of the book…"
              className="bg-background border-border text-sm min-h-24 resize-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleSubmit} disabled={!title.trim() || loading}
              className="bg-gold hover:bg-gold/90 text-obsidian">
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Inscribe to Wiki'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WikiBookCard({ book }: { book: ReturnType<typeof useWikiBooks>['data'] extends (infer T)[] | undefined ? T : never }) {
  const [showDesc, setShowDesc] = useState(false);

  return (
    <Card className="bg-card border-border hover:border-gold/20 transition-all duration-200 group">
      <CardContent className="p-0">
        <div className="flex gap-0">
          {/* Cover */}
          <div className="w-16 flex-shrink-0">
            {book.cover ? (
              <img src={book.cover} alt={book.title}
                className="w-full h-full min-h-[88px] object-cover rounded-l-sm"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            ) : (
              <div className="w-full min-h-[88px] bg-stone flex items-center justify-center rounded-l-sm">
                <BookOpen className="w-5 h-5 text-muted-foreground/20" />
              </div>
            )}
          </div>
          {/* Info */}
          <div className="flex-1 p-3 min-w-0">
            <h3 className="font-serif text-sm font-semibold text-gold leading-tight line-clamp-1">
              {book.title}
            </h3>
            {book.author && (
              <p className="text-xs text-muted-foreground mt-0.5">{book.author}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1.5 text-[10px] text-muted-foreground/60">
              {book.isbn && <span className="font-mono">ISBN: {book.isbn}</span>}
              {book.publishYear && <span>{book.publishYear}</span>}
              {book.publisher && <span>{book.publisher}</span>}
              {book.language && (
                <span className="flex items-center gap-0.5">
                  <Globe className="w-2.5 h-2.5" /> {book.language}
                </span>
              )}
            </div>
            {book.genre.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {book.genre.filter(g => g !== 'book').slice(0, 4).map(g => (
                  <Badge key={g} variant="outline"
                    className="text-[9px] px-1.5 py-0 border-gold/20 text-gold/60">
                    {g}
                  </Badge>
                ))}
              </div>
            )}
            {book.description && (
              <div>
                <button
                  onClick={() => setShowDesc(!showDesc)}
                  className="text-[10px] text-gold/50 hover:text-gold mt-1 transition-colors"
                >
                  {showDesc ? 'Hide description ↑' : 'Show description ↓'}
                </button>
                {showDesc && (
                  <div className="mt-1.5 text-[11px] review-prose max-h-32 overflow-y-auto">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{book.description}</ReactMarkdown>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const WikiPage = () => {
  useSeoMeta({
    title: 'Book Wiki — Artisans of Memphis',
    description: 'Collaborative book catalogue using NIP-54 Wiki events.',
  });

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const { user } = useCurrentUser();
  const { data: books, isLoading } = useWikiBooks(debouncedSearch || undefined);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    clearTimeout((window as unknown as { _wikiSearchTimer?: number })._wikiSearchTimer);
    (window as unknown as { _wikiSearchTimer?: number })._wikiSearchTimer = window.setTimeout(
      () => setDebouncedSearch(value),
      400
    );
  };

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h2 className="font-serif text-2xl text-gold tracking-wide flex items-center gap-2">
                <ScrollText className="w-6 h-6" />
                Book Wiki
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Collaborative book metadata (NIP-54) — version history preserved on-chain
              </p>
            </div>
            {user && <AddWikiDialog />}
          </div>
          <div className="gold-divider mt-4" />
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50" />
          <Input
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder="Search by title, author, ISBN, genre…"
            className="pl-9 bg-card border-border focus:border-gold/50 text-sm"
          />
        </div>

        {/* Results */}
        {!user && (
          <div className="bg-card border border-gold/10 rounded-sm p-4 mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground/70">
              Log in to contribute book records to the wiki
            </p>
            <LoginArea className="max-w-40" />
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="border-border overflow-hidden">
                <div className="flex gap-0">
                  <div className="w-16 min-h-[88px] shimmer" />
                  <div className="flex-1 p-3 space-y-2">
                    <div className="shimmer h-3.5 w-2/3 rounded" />
                    <div className="shimmer h-2.5 w-1/2 rounded" />
                    <div className="shimmer h-2.5 w-1/3 rounded" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : books && books.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground/60">
              {books.length} record{books.length !== 1 ? 's' : ''} found
              {search && ` matching "${search}"`}
            </p>
            {books.map((book) => (
              <WikiBookCard key={book.event.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <ScrollText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/20" />
            <h3 className="font-serif text-lg text-muted-foreground mb-2">
              {search ? 'No results found' : 'The library walls are bare'}
            </h3>
            <p className="text-sm text-muted-foreground/60 max-w-sm mx-auto mb-6">
              {search
                ? `No books match "${search}". Try different terms or add a new entry.`
                : 'Start building the collaborative book catalogue by adding the first entry.'}
            </p>
            {user && <AddWikiDialog />}
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default WikiPage;
