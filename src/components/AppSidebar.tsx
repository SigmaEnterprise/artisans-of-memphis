import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  BookOpen,
  Library,
  ScrollText,
  Calendar,
  MessageSquare,
  Globe,
  Zap,
  Scroll,
} from 'lucide-react';
import { LoginArea } from '@/components/auth/LoginArea';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useAuthor } from '@/hooks/useAuthor';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { genUserName } from '@/lib/genUserName';
import { nip19 } from 'nostr-tools';

const navItems = [
  { href: '/', icon: BookOpen, label: 'The Scriptorium', sublabel: 'Review Feed' },
  { href: '/library', icon: Library, label: 'My Library', sublabel: 'NIP-51 Shelves' },
  { href: '/wiki', icon: ScrollText, label: 'Book Wiki', sublabel: 'NIP-54 Catalogue' },
  { href: '/events', icon: Calendar, label: 'Book Clubs', sublabel: 'Events & Reading Groups' },
  { href: '/messages', icon: MessageSquare, label: 'Sealed Scrolls', sublabel: 'Encrypted DMs' },
];

export function AppSidebar() {
  const location = useLocation();
  const { user } = useCurrentUser();
  const author = useAuthor(user?.pubkey);
  const metadata = author.data?.metadata;

  const displayName = metadata?.name ?? (user ? genUserName(user.pubkey) : null);
  const npub = user ? nip19.npubEncode(user.pubkey) : null;
  const shortNpub = npub ? `${npub.slice(0, 12)}…${npub.slice(-6)}` : null;

  return (
    <aside className="w-64 flex-shrink-0 h-screen sticky top-0 flex flex-col bg-[#080808] border-r border-border overflow-hidden">
      {/* Logo / Brand */}
      <div className="px-5 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-sm bg-gold/10 border border-gold/30 flex items-center justify-center flex-shrink-0">
            <Scroll className="w-5 h-5 text-gold" />
          </div>
          <div>
            <h1 className="font-serif text-sm font-semibold text-gold leading-tight tracking-wider">
              ARTISANS OF
            </h1>
            <h1 className="font-serif text-xs font-semibold text-gold/70 tracking-[0.2em] leading-tight">
              MEMPHIS
            </h1>
          </div>
        </div>
        <div className="gold-divider mt-4" />
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href ||
            (item.href !== '/' && location.pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-sm transition-all duration-200 group',
                isActive
                  ? 'nav-active text-gold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
              )}
            >
              <Icon className={cn(
                'w-4 h-4 flex-shrink-0 transition-colors',
                isActive ? 'text-gold' : 'group-hover:text-foreground'
              )} />
              <div className="min-w-0">
                <div className={cn(
                  'text-sm font-medium leading-tight truncate',
                  isActive ? 'text-gold' : ''
                )}>
                  {item.label}
                </div>
                <div className="text-[10px] text-muted-foreground/60 truncate leading-tight">
                  {item.sublabel}
                </div>
              </div>
            </Link>
          );
        })}

        <div className="gold-divider my-3" />

        {/* External link */}
        <a
          href="https://nostr.com"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-3 py-2.5 rounded-sm text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all duration-200 group"
        >
          <Globe className="w-4 h-4 flex-shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-medium leading-tight">Nostr Network</div>
            <div className="text-[10px] text-muted-foreground/60 leading-tight">Decentralized Protocol</div>
          </div>
        </a>
      </nav>

      {/* User Profile Area */}
      <div className="p-3 border-t border-border">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 px-1">
              <Avatar className="w-8 h-8 border border-gold/20">
                <AvatarImage src={metadata?.picture} alt={displayName ?? ''} />
                <AvatarFallback className="bg-gold/10 text-gold text-xs font-serif">
                  {displayName?.charAt(0)?.toUpperCase() ?? '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">
                  {displayName}
                </div>
                <div className="text-[10px] text-muted-foreground font-mono truncate">
                  {shortNpub}
                </div>
              </div>
              <div className="flex-shrink-0">
                <Zap className="w-3.5 h-3.5 text-gold/50" />
              </div>
            </div>
            <LoginArea className="w-full" />
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-[10px] text-muted-foreground/70 text-center px-2 leading-relaxed">
              Connect your Nostr key to access all features
            </p>
            <LoginArea className="w-full" />
          </div>
        )}

        <div className="mt-3 text-center">
          <a
            href="https://shakespeare.diy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[9px] text-muted-foreground/40 hover:text-muted-foreground/60 transition-colors"
          >
            Vibed with Shakespeare
          </a>
        </div>
      </div>
    </aside>
  );
}
