# Quick Start

This bookshelf is a hosted web app. You do not need a local launcher.

## Open the shelf

1. Go to the published app URL.
2. Browse the public shelf at `/`.
3. Click **Manage** in the shelf header, or open `/admin`, and sign in with Grok Bot to manage books.

## Everyday admin

- **Finished a book:** `/admin/finish` — find a title already on your lists, or add a new one, then set status, date finished, rating, review, quotes, and photos.
- **Start a book:** `/admin/start` — set the start date and page count, then mark it in progress.
- **Other views:** Kanban, reading queue, analytics, manage books, and the book table stay in the admin sidebar.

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
