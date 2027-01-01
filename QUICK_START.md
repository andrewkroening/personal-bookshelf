# Quick Start

This bookshelf is a hosted web app. You do not need a local launcher.

## Open the shelf

1. Go to the published app URL.
2. Browse the public shelf at `/`.
3. Click **Manage** in the shelf header, or open `/admin`, and sign in with Grok Bot to manage books.

## Everyday admin

- **Home:** currently reading, plus drawers to log a finished book, add a book, or start a book.
- **Up Next:** one board for to do, queue, and backlog, in reading order, with drag to reorder.
- **Library:** one searchable table of every book, with inline edit.
- **Stats:** analytics and backup download.

Ratings run from 0 to 6. A rating of 0 means the book was disliked. Leave the rating empty if it is unrated.

## Data

Book data lives in the hosted database. It is not stored in this repository.

To load a catalog during development, keep the file outside git and run:

```bash
CATALOG_PATH=/path/outside/the/repo/catalog.json npm run seed
```

Download a full backup from **Download backup** in `/admin`. Restore it later with:

```bash
npm run seed -- /path/outside/the/repo/bookshelf-backup.json
```
