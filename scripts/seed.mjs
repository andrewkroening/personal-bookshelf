import { readFile } from "node:fs/promises";
import { sql } from "../lib/db.js";

const catalogPath =
  process.argv[2] ||
  process.env.CATALOG_PATH ||
  "/home/ubuntu/.cursor/projects/workspace/uploads/catalog_c934.json";

function json(value, fallback) {
  return JSON.stringify(value ?? fallback);
}

function ts(value) {
  if (value == null || value === "") return null;
  return value;
}

const raw = JSON.parse(await readFile(catalogPath, "utf8"));
const books = raw.books;
if (!Array.isArray(books) || books.length === 0) {
  throw new Error("catalog has no books");
}

await sql("delete from book_photo_uploads");
await sql("delete from books");

for (const book of books) {
  await sql(
    `insert into books (
      catalog_id, source_id, title, author, isbn, isbn_13, isbn_10, cover_url, cover_url_original,
      status, shelves, tags, year, reading_order, rating, pages, source_pages_raw, pages_source,
      date_started, date_finished, review, notes, quotes, photos, affiliate_links, source_affiliate_link,
      is_public, share_review, duplicate_note, data_flags, enrichment_sources, created_at, updated_at
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,
      $10,$11::jsonb,$12::jsonb,$13,$14,$15,$16,$17,$18,
      $19,$20,$21,$22,$23::jsonb,$24::jsonb,$25::jsonb,$26,
      $27,$28,$29,$30::jsonb,$31::jsonb,$32,$33
    )`,
    [
      book.id ?? null,
      book.source_id ?? null,
      book.title,
      book.author ?? null,
      book.isbn ?? null,
      book.isbn_13 ?? null,
      book.isbn_10 ?? null,
      book.cover_url ?? null,
      book.cover_url_original ?? null,
      book.status,
      json(book.shelves, []),
      json(book.tags, []),
      book.year ?? null,
      book.reading_order ?? null,
      book.rating ?? null,
      book.pages ?? null,
      book.source_pages_raw ?? null,
      book.pages_source ?? null,
      book.date_started ?? null,
      book.date_finished ?? null,
      book.review ?? null,
      book.notes ?? null,
      json(book.quotes, []),
      json(book.photos, []),
      json(book.affiliate_links, []),
      book.source_affiliate_link ?? null,
      book.is_public !== false,
      false,
      book.duplicate_note ?? null,
      json(book.data_flags, []),
      book.enrichment_sources == null ? null : JSON.stringify(book.enrichment_sources),
      ts(book.created_at),
      ts(book.updated_at),
    ],
  );
}

const count = await sql("select count(*)::int as n from books");
const zeros = await sql("select count(*)::int as n from books where rating = 0");
const pagesKept = await sql("select count(*)::int as n from books where pages_source = 'books.db' and pages is not null");
console.log(JSON.stringify({
  seeded: count[0].n,
  ratingZero: zeros[0].n,
  pagesFromSourceDb: pagesKept[0].n,
}));
