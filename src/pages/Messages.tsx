import { useSeoMeta } from '@unhead/react';
import { MessageSquare, Lock } from 'lucide-react';
import { AppLayout } from '@/components/AppLayout';
import { DMMessagingInterface } from '@/components/dm/DMMessagingInterface';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { LoginArea } from '@/components/auth/LoginArea';

const MessagesPage = () => {
  useSeoMeta({
    title: 'Sealed Scrolls — Artisans of Memphis',
    description: 'End-to-end encrypted direct messages on Nostr (NIP-17).',
  });

  const { user } = useCurrentUser();

  if (!user) {
    return (
      <AppLayout>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-stone border border-border rounded-sm flex items-center justify-center">
            <Lock className="w-8 h-8 text-muted-foreground/30" />
          </div>
          <h2 className="font-serif text-2xl text-gold mb-3">Sealed Scrolls</h2>
          <p className="text-muted-foreground mb-2">
            End-to-end encrypted messages using NIP-17 gift-wrapped protocol.
          </p>
          <p className="text-sm text-muted-foreground/60 mb-6">
            Your identity is hidden, timestamps randomized, and ephemeral keys ensure sender anonymity.
          </p>
          <LoginArea className="max-w-64 mx-auto" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="h-screen flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="font-serif text-lg text-gold flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              Sealed Scrolls
            </h2>
            <p className="text-xs text-muted-foreground">
              NIP-17 — Encrypted Direct Messages
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/50 bg-stone px-2 py-1 rounded-sm">
            <Lock className="w-3 h-3 text-gold/50" />
            End-to-end encrypted
          </div>
        </div>

        {/* DM Interface */}
        <div className="flex-1 overflow-hidden">
          <DMMessagingInterface />
        </div>
      </div>
    </AppLayout>
  );
};

export default MessagesPage;
