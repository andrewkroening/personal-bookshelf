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

function catalogId(book) {
  if (book.id != null && String(book.id).trim() !== "") return String(book.id);
  if (book.catalog_id) return String(book.catalog_id);
  if (book.db_id != null) return `db-${book.db_id}`;
  return null;
}

async function findExisting(book) {
  const id = catalogId(book);
  if (id) {
    const byCatalog = await sql("select id from books where catalog_id = $1", [id]);
    if (byCatalog[0]) return Number(byCatalog[0].id);
  }
  if (book.db_id != null) {
    const byDb = await sql("select id from books where id = $1", [Number(book.db_id)]);
    if (byDb[0]) return Number(byDb[0].id);
  }
  if (book.source_id != null) {
    const bySource = await sql("select id from books where source_id = $1", [Number(book.source_id)]);
    if (bySource[0]) return Number(bySource[0].id);
  }
  return null;
}

async function upsertBook(book) {
  const values = [
    catalogId(book),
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
    Boolean(book.share_review),
    book.duplicate_note ?? null,
    json(book.data_flags, []),
    book.enrichment_sources == null ? null : JSON.stringify(book.enrichment_sources),
    ts(book.created_at),
    ts(book.updated_at),
  ];

  const existingId = await findExisting(book);
  if (existingId != null) {
    await sql(
      `update books set
        catalog_id = $1, source_id = $2, title = $3, author = $4, isbn = $5, isbn_13 = $6, isbn_10 = $7,
        cover_url = $8, cover_url_original = $9, status = $10, shelves = $11::jsonb, tags = $12::jsonb,
        year = $13, reading_order = $14, rating = $15, pages = $16, source_pages_raw = $17, pages_source = $18,
        date_started = $19, date_finished = $20, review = $21, notes = $22, quotes = $23::jsonb, photos = $24::jsonb,
        affiliate_links = $25::jsonb, source_affiliate_link = $26, is_public = $27, share_review = $28,
        duplicate_note = $29, data_flags = $30::jsonb, enrichment_sources = $31::jsonb,
        created_at = $32, updated_at = $33
       where id = $34`,
      [...values, existingId],
    );
    return existingId;
  }

  const inserted = await sql(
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
    ) returning id`,
    values,
  );
  return Number(inserted[0].id);
}

async function restorePhotoUploads(bookId, uploads) {
  if (!Array.isArray(uploads)) return;
  await sql("delete from book_photo_uploads where book_id = $1", [bookId]);
  for (const upload of uploads) {
    if (!upload?.bytes_base64) continue;
    await sql(
      `insert into book_photo_uploads (book_id, filename, content_type, bytes, page, caption, created_at)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [
        bookId,
        upload.filename ?? null,
        upload.content_type || "application/octet-stream",
        Buffer.from(upload.bytes_base64, "base64"),
        upload.page ?? null,
        upload.caption ?? null,
        ts(upload.created_at) || new Date().toISOString(),
      ],
    );
  }
}

const raw = JSON.parse(await readFile(catalogPath, "utf8"));
const books = raw.books;
if (!Array.isArray(books) || books.length === 0) {
  throw new Error("catalog has no books");
}

let upserted = 0;
for (const book of books) {
  if (!book?.title) throw new Error("every book needs a title");
  const bookId = await upsertBook(book);
  await restorePhotoUploads(bookId, book.photo_uploads);
  upserted += 1;
}

const count = await sql("select count(*)::int as n from books");
const zeros = await sql("select count(*)::int as n from books where rating = 0");
const pagesKept = await sql("select count(*)::int as n from books where pages_source = 'books.db' and pages is not null");
console.log(JSON.stringify({
  upserted,
  total: count[0].n,
  ratingZero: zeros[0].n,
  pagesFromSourceDb: pagesKept[0].n,
}));
