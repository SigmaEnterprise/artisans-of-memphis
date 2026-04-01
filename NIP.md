# Artisans of Memphis — Nostr Event Specification

This document defines the event schemas and conventions used by **Artisans of Memphis**, a book-tracking and review platform built on Nostr.

All custom schemas extend existing NIP standards rather than defining new event kinds.

---

## 1. Book Reviews (Kind 30023 — NIP-23)

Book reviews are published as Long-form Content events, extending NIP-23.

### Required Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `d` | unique slug | Unique identifier (e.g., `dune-review-1735000000`) |
| `title` | string | Title of the review |
| `subject` | string | Title of the book being reviewed |
| `summary` | string | One-line description of the review |
| `t` | `book-review` | **Required** — marks this as a book review for relay filtering |
| `published_at` | unix timestamp | Publication timestamp |

### Optional Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `author` | string | Author of the book |
| `isbn` | string | International Standard Book Number |
| `image` | URL | Book cover image URL |
| `rating` | `1`–`5` | Star rating (integer string) |
| `t` | genre string | Additional genre/topic tags (multiple allowed) |

### Content

Markdown text of the full review.

### Example

```json
{
  "kind": 30023,
  "content": "# My Review of Dune\n\nFrank Herbert's masterwork...",
  "tags": [
    ["d", "dune-review-1735000000"],
    ["title", "An Odyssey Through Desert Power"],
    ["subject", "Dune"],
    ["author", "Frank Herbert"],
    ["isbn", "978-0-441-01359-4"],
    ["image", "https://covers.openlibrary.org/b/isbn/9780441013593-M.jpg"],
    ["summary", "A masterwork of speculative fiction exploring power and ecology"],
    ["rating", "5"],
    ["t", "book-review"],
    ["t", "sci-fi"],
    ["t", "epic"],
    ["t", "ecology"],
    ["published_at", "1735000000"]
  ]
}
```

### Querying Reviews

```typescript
// Fetch all book reviews
nostr.query([{ kinds: [30023], '#t': ['book-review'], limit: 30 }]);

// Fetch reviews by a specific user
nostr.query([{ kinds: [30023], authors: [pubkey], '#t': ['book-review'], limit: 20 }]);
```

---

## 2. Book Shelves (Kind 30003 — NIP-51)

Personal reading shelves are stored as NIP-51 Categorization Sets.

### Shelf Identifiers

Three shelf types are used, identified by their `d` tag:

| `d` tag value | Purpose |
|--------------|---------|
| `want-to-read` | Books the user wants to read |
| `reading` | Books currently being read |
| `finished` | Books the user has finished |

### Required Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `d` | shelf identifier | One of the values above |
| `title` | string | Human-readable shelf name |

### Book Entry Tags

Each book in the shelf is represented as a `b` tag with positional values:

```
["b", <isbn-or-id>, "", <title>, <author>, <cover-url>]
```

| Position | Field | Description |
|----------|-------|-------------|
| 0 | `b` | Tag name |
| 1 | identifier | ISBN or generated ID |
| 2 | _(empty)_ | Reserved |
| 3 | title | Book title |
| 4 | author | Book author (optional) |
| 5 | cover | Cover image URL (optional) |

### Example

```json
{
  "kind": 30003,
  "content": "",
  "tags": [
    ["d", "reading"],
    ["title", "Reading"],
    ["b", "978-0-441-01359-4", "", "Dune", "Frank Herbert", "https://..."],
    ["b", "978-0-06-231609-7", "", "Sapiens", "Yuval Noah Harari", "https://..."]
  ]
}
```

### Querying Shelves

```typescript
// Fetch all shelves for a user (always filter by author)
nostr.query([{
  kinds: [30003],
  authors: [pubkey],
  '#d': ['want-to-read', 'reading', 'finished'],
}]);
```

---

## 3. Book Wiki (Kind 30818 — NIP-54)

Collaborative book metadata records use NIP-54 Wiki events.

### Required Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `d` | unique slug | Unique book identifier |
| `title` | string | Book title |
| `t` | `book` | **Required** — marks this as a book wiki entry |

### Optional Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `author` | string | Book author(s) |
| `isbn` | string | ISBN identifier |
| `image` | URL | Cover image |
| `publisher` | string | Publisher name |
| `published` | year string | Publication year |
| `language` | string | Primary language |
| `t` | genre string | Genre/topic tags (multiple allowed) |

### Content

Markdown description of the book.

### Version History

Each edit creates a new Kind 30818 event. The latest event per `pubkey+d` combination is authoritative, but older events remain on relays, providing an immutable history.

### Example

```json
{
  "kind": 30818,
  "content": "**Dune** is a 1965 science fiction novel...",
  "tags": [
    ["d", "dune-frank-herbert"],
    ["title", "Dune"],
    ["author", "Frank Herbert"],
    ["isbn", "978-0-441-01359-4"],
    ["publisher", "Chilton Books"],
    ["published", "1965"],
    ["language", "English"],
    ["image", "https://covers.openlibrary.org/b/isbn/9780441013593-M.jpg"],
    ["t", "book"],
    ["t", "sci-fi"],
    ["t", "epic"],
    ["t", "ecology"]
  ]
}
```

### Querying Wiki

```typescript
// Fetch all book wiki entries
nostr.query([{ kinds: [30818], '#t': ['book'], limit: 30 }]);

// Fetch specific book (always include author for security)
nostr.query([{ kinds: [30818], authors: [pubkey], '#d': [slug] }]);
```

---

## 4. Book Club Events (Kind 31922 / 31923 — NIP-52)

Book club events use NIP-52 Calendar Events.

### Kind Selection

| Kind | Type | `start` format |
|------|------|---------------|
| 31922 | Date-based | `YYYY-MM-DD` |
| 31923 | Time-based | Unix timestamp (seconds) |

### Required Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `d` | unique slug | Event identifier |
| `title` | string | Event title |
| `start` | date or timestamp | Start date/time |
| `t` | `book-club` | **Required** — marks this as a book club event |

### Optional Tags

| Tag | Value | Description |
|-----|-------|-------------|
| `end` | date or timestamp | End date/time |
| `subject` | string | Book being discussed |
| `isbn` | string | Book ISBN |
| `location` | string | Physical or virtual location |
| `url` | URL | Meeting URL (e.g., Jitsi, Zoom) |
| `image` | URL | Event image |

### Content

Markdown description of the event.

### Example

```json
{
  "kind": 31923,
  "content": "We'll discuss the first 300 pages of Dune, focusing on the ecology of Arrakis.",
  "tags": [
    ["d", "book-club-dune-jan-2025-1735000000"],
    ["title", "Dune Reading Circle — Part One"],
    ["start", "1735000000"],
    ["end", "1735007200"],
    ["subject", "Dune"],
    ["isbn", "978-0-441-01359-4"],
    ["location", "Online"],
    ["url", "https://meet.jit.si/DuneReadingCircle"],
    ["t", "book-club"],
    ["t", "sci-fi"]
  ]
}
```

### Querying Events

```typescript
// Fetch all book club events
nostr.query([{ kinds: [31922, 31923], '#t': ['book-club'], limit: 20 }]);
```

---

## Summary of Used Kinds

| Kind | NIP | Purpose |
|------|-----|---------|
| 0 | NIP-01 | User profile metadata |
| 4 | NIP-04 | Legacy encrypted DMs (fallback) |
| 9735 | NIP-57 | Zap receipts |
| 14 | NIP-17 | Direct message (inside gift wrap) |
| 1059 | NIP-59 | Gift wrap for NIP-17 DMs |
| 30003 | NIP-51 | Personal book shelves |
| 30023 | NIP-23 | Long-form book reviews |
| 30818 | NIP-54 | Collaborative book wiki |
| 31922 | NIP-52 | Date-based book club events |
| 31923 | NIP-52 | Time-based book club events |

---

## Relay Recommendations

Content tagged with `#t: book-review`, `#t: book`, or `#t: book-club` can be discovered on any Nostr relay. We recommend:

- `wss://relay.ditto.pub` — General purpose relay
- `wss://relay.primal.net` — High-availability relay
- `wss://relay.damus.io` — Popular social relay
