# Personal Bookshelf

A hosted reading shelf: a public catalog at `/` and a private admin at `/admin`.

The repository is public. Book records, reviews, notes, quotes, and photos live in the hosted database, not in git.

## What you get

- Public shelf: only books that are read or currently reading, with cover, title, author, status, rating, year, and a Bookshop.org buy link
- Admin uses the same warm bookshop look, and upcoming books stay in admin
- At the start of a new year, unfinished books from the previous year can be moved to the top of the new year's list with one click
- Reading plan: a scheduled book is to do. Queue and backlog apply only when year is empty: backlog means not owned yet, queue means owned but unscheduled. Giving a book a year sets it to to do. Each horizon year is capped at 9,000 pages. Overflow moves to the next year. A book bumped past the horizon becomes unscheduled queue. The horizon is the current year plus two.
- Reviews stay private unless a book has **Share review publicly** turned on
- Admin: finish a book, start a book, move shelves, edit any field, plus Kanban, queue, analytics, and table views
- Ratings use a 0-6 scale. `0` is a real score. An empty rating means unrated
- Existing non-zero page counts are treated as readable pages and are not replaced with publisher numbers

## Hosted setup

No local launcher is required.

1. Open the published app URL.
2. The public shelf is at `/`.
3. Click **Manage** in the shelf header, or open `/admin`, and sign in with Grok Bot. Only the signed-in owner can read private fields or change books. Admin has four views: Home, Up Next, Library, and Stats. Adding or logging a book opens a drawer.

The app uses Grok Build hosting and a private Postgres database. Schema lives in `migrations/`. Book data is seeded with a one-off script that reads a catalog file from outside the repository:

```bash
CATALOG_PATH=/path/outside/the/repo/catalog.json npm run seed
```

Do not commit catalog files, SQLite databases, CSV exports, backup JSON, or `.env` files.

## Affiliate links

Buy links use the Bookshop.org affiliate ID in `lib/config.js`. If a book has an ISBN-13, the link is `https://bookshop.org/a/<affiliate-id>/<isbn13>`. Otherwise the link searches Bookshop.org with the same affiliate ID. The public footer includes the affiliate disclosure.

## Backup and restore

Grok Build's Apps documentation says it provisions a Postgres database automatically. It does not document automatic database backups or point-in-time restore. If the app is unpublished, the docs say its database and uploaded files are deleted after 7 days, and an unpublished app's database can't be recovered.

Keep your own backups:

1. In `/admin`, click **Download backup**. This saves a `catalog.json`-shaped file with every book field, including private reviews, notes, quotes, photo references, share flags, and timestamps.
2. The same dump is available at `GET /api/backup/export`.
3. A signed-in admin can download it from the browser.
4. A script can call it with `Authorization: Bearer $BOOKSHELF_BACKUP_TOKEN`. Copy that token from the app's Secrets card. It is not stored in this repository.

If the app is Private, Grok Build sign-in blocks plain `curl`. A scheduled job must also send the owner's Grok Build API key:

```bash
curl -H "x-cursor-app-token: $CURSOR_API_KEY" \
  -H "Authorization: Bearer $BOOKSHELF_BACKUP_TOKEN" \
  "https://<your-app-url>/api/backup/export" \
  -o bookshelf-backup.json
```

Restore from a backup file kept outside git:

```bash
npm run seed -- /path/outside/the/repo/bookshelf-backup.json
```

The import upserts by book id, so running it again updates the same records instead of duplicating them. It does not delete books that are missing from the file.

## Local development

```bash
npm install
npm run dev
```

Local development uses an on-disk Postgres-compatible database in `.pglite/`. Seed it from a catalog file that stays outside git. The published backup token is not available on this machine; locally, a signed-in admin session can still download a backup.

## Privacy

- Public pages and `/api/public/books` return only shareable fields
- `/admin` and every write API require Grok Bot sign-in
- Private reviews, notes, quotes, and photos never go to the public API
- Backup exports contain private fields and must stay off the public repo
