import { useSeoMeta } from '@unhead/react';
import { Library as LibraryIcon, BookOpen, Clock, CheckCircle, Plus, Trash2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { useLibrary, useAddToShelf, type ShelfType } from '@/hooks/useLibrary';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/hooks/useToast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { LoginArea } from '@/components/auth/LoginArea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const SHELF_CONFIG: Record<ShelfType, { icon: React.FC<{ className?: string }>; color: string; desc: string }> = {
  'want-to-read': {
    icon: BookOpen,
    color: 'text-blue-400',
    desc: 'Books queued for your future study',
  },
  'reading': {
    icon: Clock,
    color: 'text-gold',
    desc: 'Currently inscribed in memory',
  },
  'finished': {
    icon: CheckCircle,
    color: 'text-emerald-400',
    desc: 'Scrolls fully unrolled and absorbed',
  },
};

function AddBookDialog({ defaultShelf }: { defaultShelf?: ShelfType }) {
  const [open, setOpen] = useState(false);
  const [shelf, setShelf] = useState<ShelfType>(defaultShelf ?? 'want-to-read');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [cover, setCover] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToShelf } = useAddToShelf();
  const { toast } = useToast();

  const handleAdd = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      await addToShelf(shelf, {
        isbn: isbn.trim() || `custom-${Date.now()}`,
        title: title.trim(),
        author: author.trim(),
        cover: cover.trim(),
      });
      toast({ title: 'Book added', description: `"${title}" added to ${shelf.replace(/-/g, ' ')}.` });
      setTitle(''); setAuthor(''); setIsbn(''); setCover('');
      setOpen(false);
    } catch (err) {
      toast({ title: 'Failed', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-gold hover:bg-gold/90 text-obsidian font-semibold h-7 text-xs gap-1.5">
          <Plus className="w-3.5 h-3.5" />
          Add Book
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="font-serif text-gold">Add to Library</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Shelf</Label>
            <Select value={shelf} onValueChange={(v) => setShelf(v as ShelfType)}>
              <SelectTrigger className="bg-background border-border text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="want-to-read">Want to Read</SelectItem>
                <SelectItem value="reading">Reading</SelectItem>
                <SelectItem value="finished">Finished</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Book Title *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Dune" className="bg-background border-border text-sm" />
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
            <Label className="text-xs text-muted-foreground">Cover Image URL</Label>
            <Input value={cover} onChange={e => setCover(e.target.value)}
              placeholder="https://..." className="bg-background border-border text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={!title.trim() || loading}
              className="bg-gold hover:bg-gold/90 text-obsidian"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Add to Shelf'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function BookCover({ src, title }: { src?: string; title: string }) {
  if (src) {
    return (
      <img
        src={src}
        alt={title}
        className="w-10 h-14 object-cover rounded-sm border border-border flex-shrink-0"
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
      />
    );
  }
  return (
    <div className="w-10 h-14 bg-stone border border-border rounded-sm flex items-center justify-center flex-shrink-0">
      <BookOpen className="w-4 h-4 text-muted-foreground/30" />
    </div>
  );
}

const LibraryPage = () => {
  useSeoMeta({
    title: 'My Library — Artisans of Memphis',
    description: 'Your personal book library on Nostr using NIP-51 lists.',
  });

  const { user } = useCurrentUser();
  const { data: shelves, isLoading } = useLibrary(user?.pubkey);
  const { removeFromShelf } = useAddToShelf();
  const { toast } = useToast();
  const [removingIsbn, setRemovingIsbn] = useState<string | null>(null);

  const handleRemove = async (shelf: ShelfType, isbn: string, title: string) => {
    setRemovingIsbn(isbn);
    try {
      await removeFromShelf(shelf, isbn);
      toast({ title: 'Removed', description: `"${title}" removed from shelf.` });
    } catch (err) {
      toast({ title: 'Failed', description: (err as Error).message, variant: 'destructive' });
    } finally {
      setRemovingIsbn(null);
    }
  };

  if (!user) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <LibraryIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="font-serif text-2xl text-gold mb-3">My Library</h2>
          <p className="text-muted-foreground mb-6">
            Connect your Nostr key to manage your personal book shelves on-chain.
          </p>
          <LoginArea className="max-w-64 mx-auto" />
        </div>
      </AppLayout>
    );
  }

  const shelfTypes: ShelfType[] = ['reading', 'want-to-read', 'finished'];

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h2 className="font-serif text-2xl text-gold tracking-wide flex items-center gap-2">
                <LibraryIcon className="w-6 h-6" />
                My Library
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Your reading journey stored permanently on Nostr (NIP-51)
              </p>
            </div>
            <AddBookDialog />
          </div>
          <div className="gold-divider mt-4" />
        </div>

        {/* Stats bar */}
        {!isLoading && shelves && (
          <div className="grid grid-cols-3 gap-3 mb-8">
            {shelfTypes.map((type) => {
              const { icon: Icon, color } = SHELF_CONFIG[type];
              const count = shelves[type].books.length;
              return (
                <div key={type} className="bg-card border border-border rounded-sm p-3 text-center">
                  <Icon className={cn('w-5 h-5 mx-auto mb-1', color)} />
                  <div className="text-2xl font-bold text-foreground">{count}</div>
                  <div className="text-[10px] text-muted-foreground capitalize">
                    {type.replace(/-/g, ' ')}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Shelves */}
        <div className="space-y-6">
          {shelfTypes.map((type) => {
            const { icon: Icon, color, desc } = SHELF_CONFIG[type];
            const shelf = shelves?.[type];
            const books = shelf?.books ?? [];

            return (
              <Card key={type} className="bg-card border-border">
                <CardHeader className="py-3 px-4">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={cn('w-4 h-4', color)} />
                      <span className="font-serif text-sm text-foreground">
                        {type === 'want-to-read' ? 'Want to Read' : type === 'reading' ? 'Reading' : 'Finished'}
                      </span>
                      <Badge variant="outline" className="text-[10px] border-border px-1.5 py-0">
                        {isLoading ? '…' : books.length}
                      </Badge>
                    </div>
                    <AddBookDialog defaultShelf={type} />
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground/60">{desc}</p>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {isLoading ? (
                    <div className="space-y-2">
                      {[1, 2].map(i => (
                        <div key={i} className="flex gap-3 p-2">
                          <div className="shimmer w-10 h-14 rounded-sm" />
                          <div className="flex-1 space-y-2 py-1">
                            <div className="shimmer h-3 w-3/4 rounded" />
                            <div className="shimmer h-2.5 w-1/2 rounded" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : books.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-xs text-muted-foreground/50">
                        No scrolls on this shelf yet
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {books.map((book) => (
                        <div
                          key={book.isbn}
                          className="flex items-center gap-3 p-2 rounded-sm hover:bg-stone/50 transition-colors group"
                        >
                          <BookCover src={book.cover} title={book.title} />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground truncate">
                              {book.title}
                            </div>
                            {book.author && (
                              <div className="text-xs text-muted-foreground truncate">
                                {book.author}
                              </div>
                            )}
                            {book.isbn && (
                              <div className="text-[10px] text-muted-foreground/50 font-mono truncate">
                                ISBN: {book.isbn}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => handleRemove(type, book.isbn ?? '', book.title)}
                            disabled={removingIsbn === book.isbn}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/20 text-muted-foreground hover:text-destructive"
                          >
                            {removingIsbn === book.isbn ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
};

export default LibraryPage;
