import { useSeoMeta } from '@unhead/react';
import { Calendar, MapPin, Users, Clock, ExternalLink, Plus, Loader2, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { AppLayout } from '@/components/AppLayout';
import { useBookClubEvents } from '@/hooks/useBookClubEvents';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useNostrPublish } from '@/hooks/useNostrPublish';
import { useToast } from '@/hooks/useToast';
import { useAuthor } from '@/hooks/useAuthor';
import { genUserName } from '@/lib/genUserName';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { LoginArea } from '@/components/auth/LoginArea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { format, formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import type { BookClubEvent } from '@/hooks/useBookClubEvents';
import { useQueryClient } from '@tanstack/react-query';

function CreateEventDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [bookIsbn, setBookIsbn] = useState('');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [location, setLocation] = useState('');
  const [url, setUrl] = useState('');
  const [about, setAbout] = useState('');
  const [loading, setLoading] = useState(false);
  const { mutateAsync: publish } = useNostrPublish();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleCreate = async () => {
    if (!title.trim() || !startDate) return;
    setLoading(true);
    try {
      const startTimestamp = startTime
        ? Math.floor(new Date(`${startDate}T${startTime}`).getTime() / 1000)
        : null;
      const isTimeBased = !!startTime;
      const kind = isTimeBased ? 31923 : 31922;
      const slug = `book-club-${title.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;

      const tags: string[][] = [
        ['d', slug],
        ['title', title.trim()],
        ['start', isTimeBased ? String(startTimestamp) : startDate],
        ['t', 'book-club'],
      ];

      if (bookTitle.trim()) tags.push(['subject', bookTitle.trim()]);
      if (bookIsbn.trim()) tags.push(['isbn', bookIsbn.trim()]);
      if (location.trim()) tags.push(['location', location.trim()]);
      if (url.trim()) tags.push(['url', url.trim()]);

      await publish({ kind, content: about, tags });

      toast({ title: 'Event created', description: `"${title}" has been published.` });
      setTitle(''); setBookTitle(''); setBookIsbn('');
      setStartDate(''); setStartTime(''); setLocation('');
      setUrl(''); setAbout('');
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ['artisans', 'book-club-events'] });
      onSuccess?.();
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
          Create Event
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-card border-border max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-gold">New Book Club Event</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <p className="text-xs text-muted-foreground/70 italic">
            Publishes as NIP-52 Kind 31922/31923 calendar event tagged with #book-club
          </p>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Event Title *</Label>
            <Input value={title} onChange={e => setTitle(e.target.value)}
              placeholder="Dune Reading Circle — Chapter 1-10" className="bg-background border-border text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Book Title</Label>
              <Input value={bookTitle} onChange={e => setBookTitle(e.target.value)}
                placeholder="Dune" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">ISBN</Label>
              <Input value={bookIsbn} onChange={e => setBookIsbn(e.target.value)}
                placeholder="978-0-441-01359-4" className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Date *</Label>
              <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                className="bg-background border-border text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Time (optional)</Label>
              <Input type="time" value={startTime} onChange={e => setStartTime(e.target.value)}
                className="bg-background border-border text-sm" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Location</Label>
            <Input value={location} onChange={e => setLocation(e.target.value)}
              placeholder="Online / City / Address" className="bg-background border-border text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Meeting URL</Label>
            <Input value={url} onChange={e => setUrl(e.target.value)}
              placeholder="https://meet.jit.si/..." className="bg-background border-border text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">About</Label>
            <Textarea value={about} onChange={e => setAbout(e.target.value)}
              placeholder="What we'll discuss, reading assignments, rules…"
              className="bg-background border-border text-sm min-h-20 resize-none" />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleCreate}
              disabled={!title.trim() || !startDate || loading}
              className="bg-gold hover:bg-gold/90 text-obsidian">
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Publish Event'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function OrganizerBadge({ pubkey }: { pubkey: string }) {
  const author = useAuthor(pubkey);
  const name = author.data?.metadata?.name ?? genUserName(pubkey);
  const picture = author.data?.metadata?.picture;

  return (
    <div className="flex items-center gap-1.5">
      <Avatar className="w-4 h-4">
        <AvatarImage src={picture} />
        <AvatarFallback className="bg-stone text-[8px]">{name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="text-[10px] text-muted-foreground">{name}</span>
    </div>
  );
}

function EventCard({ event, isPast = false }: { event: BookClubEvent; isPast?: boolean }) {
  const startDate = new Date(event.start * 1000);

  return (
    <Card className={cn(
      'bg-card border-border transition-all duration-200 hover:border-gold/20',
      isPast && 'opacity-60'
    )}>
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Date column */}
          <div className="flex-shrink-0 w-12 text-center">
            <div className="text-[10px] text-gold uppercase font-semibold tracking-wider">
              {format(startDate, 'MMM')}
            </div>
            <div className="text-2xl font-bold text-foreground leading-tight">
              {format(startDate, 'd')}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {format(startDate, 'yyyy')}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <h3 className="font-serif text-sm font-semibold text-foreground line-clamp-2 leading-tight">
                {event.title}
              </h3>
              {!isPast && (
                <Badge className="bg-gold/10 text-gold border-gold/20 text-[9px] flex-shrink-0">
                  {formatDistanceToNow(startDate, { addSuffix: true })}
                </Badge>
              )}
            </div>

            {event.bookTitle && (
              <div className="flex items-center gap-1.5 mb-2">
                <BookOpen className="w-3 h-3 text-muted-foreground/50 flex-shrink-0" />
                <span className="text-xs text-muted-foreground/80 truncate">{event.bookTitle}</span>
                {event.bookIsbn && (
                  <span className="text-[10px] text-muted-foreground/50 font-mono">({event.bookIsbn})</span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground/60 mb-2">
              {event.isTimeBased && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {format(startDate, 'h:mm a')}
                </span>
              )}
              {event.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {event.location}
                </span>
              )}
              <OrganizerBadge pubkey={event.organizer} />
            </div>

            {event.about && (
              <p className="text-xs text-muted-foreground/70 line-clamp-2 mb-2">{event.about}</p>
            )}

            {event.url && (
              <a
                href={event.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-gold hover:text-gold/80 transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                Join Meeting
              </a>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const EventsPage = () => {
  useSeoMeta({
    title: 'Book Clubs — Artisans of Memphis',
    description: 'Book club events and reading groups powered by NIP-52 calendar events.',
  });

  const { user } = useCurrentUser();
  const { data, isLoading } = useBookClubEvents(30);

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h2 className="font-serif text-2xl text-gold tracking-wide flex items-center gap-2">
                <Calendar className="w-6 h-6" />
                Book Clubs
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Reading groups and events (NIP-52 Calendar Events)
              </p>
            </div>
            {user && <CreateEventDialog />}
          </div>
          <div className="gold-divider mt-4" />
        </div>

        {!user && (
          <div className="bg-card border border-gold/10 rounded-sm p-4 mb-6 flex items-center justify-between">
            <p className="text-sm text-muted-foreground/70">
              Log in to create and RSVP to reading group events
            </p>
            <LoginArea className="max-w-40" />
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border-border">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="shimmer w-12 h-16 rounded" />
                    <div className="flex-1 space-y-2">
                      <div className="shimmer h-4 w-2/3 rounded" />
                      <div className="shimmer h-3 w-1/2 rounded" />
                      <div className="shimmer h-3 w-1/3 rounded" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Tabs defaultValue="upcoming">
            <TabsList className="bg-card border border-border h-8 mb-6">
              <TabsTrigger value="upcoming" className="text-xs h-6 data-[state=active]:bg-gold/10 data-[state=active]:text-gold gap-1.5">
                <Calendar className="w-3 h-3" />
                Upcoming ({data?.upcoming.length ?? 0})
              </TabsTrigger>
              <TabsTrigger value="past" className="text-xs h-6 data-[state=active]:bg-gold/10 data-[state=active]:text-gold gap-1.5">
                <Clock className="w-3 h-3" />
                Past ({data?.past.length ?? 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming">
              {!data?.upcoming.length ? (
                <div className="text-center py-16">
                  <Calendar className="w-12 h-12 mx-auto mb-4 text-muted-foreground/20" />
                  <h3 className="font-serif text-lg text-muted-foreground mb-2">No upcoming events</h3>
                  <p className="text-sm text-muted-foreground/60 max-w-sm mx-auto mb-6">
                    Be the first to organise a book club meeting on Nostr.
                  </p>
                  {user && <CreateEventDialog />}
                </div>
              ) : (
                <div className="space-y-3">
                  {data.upcoming.map((event) => (
                    <EventCard key={event.event.id} event={event} />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="past">
              {!data?.past.length ? (
                <div className="text-center py-16">
                  <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground/20" />
                  <h3 className="font-serif text-lg text-muted-foreground">No past events yet</h3>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.past.map((event) => (
                    <EventCard key={event.event.id} event={event} isPast />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
};

export default EventsPage;
