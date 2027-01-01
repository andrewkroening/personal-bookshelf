# Personal Bookshelf

A hosted reading shelf: a public catalog at `/` and a private admin at `/admin`.

The repository is public. Book records, reviews, notes, quotes, and photos live in the hosted database, not in git.

## What you get

- Public shelf: cover, title, author, status, rating, year, and a Bookshop.org buy link
- Reviews stay private unless a book has **Share review publicly** turned on
- Admin: finish a book, start a book, move shelves, edit any field, plus Kanban, queue, analytics, and table views
- Ratings use a 0-6 scale. `0` is a real score. An empty rating means unrated
- Existing non-zero page counts are treated as readable pages and are not replaced with publisher numbers

## Hosted setup

No local launcher is required.

1. Open the published app URL.
2. The public shelf is at `/`.
3. Open `/admin` and sign in with Grok Bot. Only the signed-in owner can read private fields or change books.

The app uses Grok Build hosting and a private Postgres database. Schema lives in `migrations/`. Book data is seeded with a one-off script that reads a catalog file from outside the repository:

```bash
CATALOG_PATH=/path/outside/the/repo/catalog.json npm run seed
```

Do not commit catalog files, SQLite databases, CSV exports, or `.env` files.

## Affiliate links

Buy links use the Bookshop.org affiliate ID in `lib/config.js`. If a book has an ISBN-13, the link is `https://bookshop.org/a/<affiliate-id>/<isbn13>`. Otherwise the link searches Bookshop.org with the same affiliate ID. The public footer includes the affiliate disclosure.

## Local development

```bash
npm install
npm run dev
```

Local development uses an on-disk Postgres-compatible database in `.pglite/`. Seed it from a catalog file that stays outside git.

## Privacy

- Public pages and `/api/public/books` return only shareable fields
- `/admin` and every write API require Grok Bot sign-in
- Private reviews, notes, quotes, and photos never go to the public API
