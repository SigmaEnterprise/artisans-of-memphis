# Artisans of Memphis 📜

> A decentralized, censorship-resistant book-tracking and social review platform built on the Nostr protocol.

[![Nostr](https://img.shields.io/badge/Nostr-Protocol-purple)](https://nostr.com)
[![React](https://img.shields.io/badge/React-19.x-blue)](https://react.dev)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-06B6D4)](https://tailwindcss.com)
[![License](https://img.shields.io/badge/License-MIT-green)](./LICENSE)

---

## Overview

**Artisans of Memphis** is a sovereign alternative to Goodreads, where every action is a **signed cryptographic event** stored permanently on the Nostr network. Your reading history, reviews, and social connections are owned entirely by you — no platform can delete them, no corporation can monetize them.

Named after the ancient Egyptian city of Memphis, home to the scribes who preserved knowledge for millennia, this platform aspires to do the same in the digital age.

---

## Features

### 🔐 Authentication (NIP-07)
- Browser extension login (Alby, nos2x, Nos2Step)
- Fetch Kind 0 profile metadata (avatar, bio, lightning address)
- Multi-account support via `NostrLoginProvider`
- NIP-05 identity verification display

### 📜 The Scriptorium — Review Engine
- Full **Markdown editor** with live preview (`react-markdown` + `remark-gfm`)
- Reviews published as **NIP Kind 30023** (Long-form Content)
- Mandatory tags: `title`, `image` (book cover), `summary`, `t` (genre/author hashtags)
- **Star ratings** (1–5) stored as a custom `rating` tag
- ISBN metadata tags for book identification
- Expandable review cards with truncated preview

### 📚 My Library — NIP-51 Shelves
- Three personal shelves using **Kind 30003** (NIP-51 Categorization Sets):
  - **Want to Read** — `d: "want-to-read"`
  - **Reading** — `d: "reading"`
  - **Finished** — `d: "finished"`
- Book entries stored as `b` tags with title, author, ISBN, and cover
- Optimistic UI updates — shelf status appears instantly
- Remove books from any shelf

### 🏛️ Book Wiki — NIP-54 Collaborative Catalogue
- Book metadata stored as **Kind 30818** (NIP-54 Wiki Events)
- Collaborative editing — multiple users can contribute records
- Searchable by title, author, ISBN, genre
- Fields: title, author, ISBN, publisher, publication year, language, genres, cover, description
- Version history preserved on-chain (each edit is a new Kind 30818 event)

### 📅 Book Clubs — NIP-52 Calendar Events
- Reading group events using **Kind 31922** (Date-based) and **Kind 31923** (Time-based)
- All events tagged with `t: "book-club"` for discoverability
- Fields: title, book reference, date/time, location, meeting URL, description
- Split view: Upcoming vs Past events
- Organizer identity with Nostr profile resolution

### ⚡ Zap Reviews — NIP-57 Lightning Payments
- **Zap button** on every review card
- Triggers Lightning Network payment to reviewer's LNURL/Lightning address
- Supports **WebLN** (browser extension) and **NWC** (Nostr Wallet Connect)
- Falls back to QR code display for manual payment
- Live zap count and total sats display

### 🔒 Sealed Scrolls — NIP-17 Encrypted DMs
- End-to-end encrypted direct messages using **NIP-17** (Gift-wrapped)
- **NIP-44** encryption (modern, authenticated)
- Sender identity hidden via ephemeral keys
- Timestamps randomized ±2 days for timing privacy
- "Message Reviewer" button on profile pages
- IndexedDB-encrypted local message cache

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React 19.x | UI framework |
| TypeScript | Type-safe development |
| TailwindCSS 3.x | Styling |
| Vite | Build tool |
| Nostrify | Nostr protocol framework |
| @nostrify/react | React hooks for Nostr |
| shadcn/ui | Accessible UI components |
| TanStack Query | Data fetching & caching |
| react-markdown | Markdown rendering |
| remark-gfm | GitHub Flavored Markdown |
| date-fns | Date formatting |
| lucide-react | Icons |
| nostr-tools | NIP-19 encoding/decoding |

---

## Design System — Industrial Egyptian

The visual language is **Industrial Egyptian**: a dark, monolithic aesthetic combining the austerity of ancient Memphis with modern brutalism.

### Palette
- **Obsidian** `#000000` — Primary background
- **Stone** `#1A1A1B` — Card surfaces, secondary backgrounds
- **Egyptian Gold** `hsl(43 74% 52%)` — Primary accent, headings, interactive elements
- **White** `hsl(0 0% 94%)` — Body text
- **Muted Stone** `hsl(0 0% 55%)` — Secondary text

### Typography
- **Cinzel** (Google Fonts) — Headings, brand identity (inspired by Roman lapidary inscriptions)
- **Libre Baskerville** — Body text for long-form reading
- **Inter Variable** — UI elements, metadata

---

## Nostr Protocol Mapping

| Feature | Event Kind | NIP |
|---|---|---|
| Book Reviews | 30023 | NIP-23 (Long-form Content) |
| Book Shelves | 30003 | NIP-51 (Categorization Sets) |
| Book Wiki | 30818 | NIP-54 (Wiki) |
| Book Club Events | 31922 / 31923 | NIP-52 (Calendar Events) |
| User Profiles | 0 | NIP-01 |
| Encrypted DMs | 14 (wrapped in 1059) | NIP-17 |
| Zap Receipts | 9735 | NIP-57 |
| Wallet Connect | — | NIP-47 |

---

## Getting Started

### Prerequisites
- Node.js 18+
- A Nostr browser extension (e.g., [Alby](https://getalby.com), [nos2x](https://github.com/fiatjaf/nos2x))

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd artisans-of-memphis

# Install dependencies
npm install

# Start development server
npm run dev
```

### Environment
No environment variables required. All Nostr relay connections are managed client-side.

### Default Relays
- `wss://relay.ditto.pub`
- `wss://relay.primal.net`
- `wss://relay.damus.io`

You can manage your relays from the account settings once logged in.

---

## Project Structure

```
src/
├── components/
│   ├── AppLayout.tsx          # Main layout with sidebar
│   ├── AppSidebar.tsx         # Persistent navigation sidebar
│   ├── ReviewCard.tsx         # Review display card
│   ├── WriteReviewDialog.tsx  # Markdown review editor
│   ├── auth/                  # Login/signup components
│   ├── dm/                    # Direct messaging UI
│   └── ui/                    # shadcn/ui components
├── hooks/
│   ├── useReviews.ts          # Query Kind 30023 reviews
│   ├── useLibrary.ts          # NIP-51 shelf management
│   ├── useWikiBooks.ts        # NIP-54 book wiki
│   ├── useBookClubEvents.ts   # NIP-52 calendar events
│   ├── useZaps.ts             # NIP-57 Lightning payments
│   └── ...                    # Other Nostr hooks
├── pages/
│   ├── Index.tsx              # The Scriptorium (feed)
│   ├── Library.tsx            # My Library (NIP-51 shelves)
│   ├── Wiki.tsx               # Book Wiki (NIP-54)
│   ├── Events.tsx             # Book Club Events (NIP-52)
│   ├── Messages.tsx           # Encrypted DMs (NIP-17)
│   └── NIP19Page.tsx          # Profile + review detail pages
├── contexts/
│   ├── AppContext.ts           # Theme & relay config
│   ├── DMContext.ts            # DM state management
│   └── NWCContext.tsx          # Nostr Wallet Connect
└── lib/
    ├── genUserName.ts          # Deterministic username generation
    └── utils.ts                # Shared utilities
```

---

## Custom NIP Specification

See [NIP.md](./NIP.md) for the full specification of custom event schemas used by this application.

---

## Contributing

This is an open-source project built on open protocols. Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Ensure all tests pass: `npm test`
5. Open a pull request

---

## Security Considerations

- **Private keys never leave your browser extension** — we use NIP-07 for all signing
- **NIP-17 messages** use ephemeral keys, randomized timestamps, and gift-wrapping for maximum privacy
- **Relay queries are filtered by authors** for all privileged operations to prevent spoofing
- **No server-side components** — fully client-side, no data collection

---

## Sovereignty Declaration

> *"The scrolls cannot be burned. The carvings cannot be erased. Your words are yours, your library is yours, your identity is yours — secured by mathematics, not by the permission of any corporation."*

This application demonstrates that social platforms do not require centralized servers. Every feature works across any Nostr relay, and users retain full ownership of their data by controlling their private key.

---

## Built With Shakespeare

[Vibed with Shakespeare](https://shakespeare.diy) — The AI-powered website builder for the sovereign web.

---

## License

MIT License — see [LICENSE](./LICENSE) for details.
