import { timingSafeEqual } from "node:crypto";
import { getIdentity } from "../cursor/identity.js";
import { sql } from "./db.js";
import { asJson } from "./serialize.js";
import { privateHeaders } from "./auth.js";

function tokensMatch(provided, expected) {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function authorizeBackup(request) {
  const expected = process.env.BOOKSHELF_BACKUP_TOKEN?.trim() ?? "";
  const header = request.headers.get("authorization") || "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (expected !== "" && bearer !== "" && tokensMatch(bearer, expected)) {
    return { ok: true };
  }

  const identity = await getIdentity(request);
  if (identity.verified && identity.kind === "person") {
    return { ok: true };
  }

  return {
    ok: false,
    response: Response.json(
      { error: "unauthorized" },
      { status: 401, headers: privateHeaders() },
    ),
  };
}

function iso(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export async function buildCatalogExport() {
  const rows = await sql(
    `select
      id, catalog_id, source_id, title, author, isbn, isbn_13, isbn_10,
      cover_url, cover_url_original, status, shelves, tags, year, reading_order,
      rating, pages, source_pages_raw, pages_source, date_started, date_finished,
      review, notes, quotes, photos, affiliate_links, source_affiliate_link,
      is_public, share_review, duplicate_note, data_flags, enrichment_sources,
      created_at, updated_at
     from books
     order by id`,
  );
  const uploads = await sql(
    `select id, book_id, filename, content_type, bytes, page, caption, created_at
     from book_photo_uploads
     order by id`,
  );
  const uploadsByBook = new Map();
  for (const upload of uploads) {
    const list = uploadsByBook.get(Number(upload.book_id)) ?? [];
    const bytes = upload.bytes;
    list.push({
      id: Number(upload.id),
      filename: upload.filename,
      content_type: upload.content_type,
      page: upload.page,
      caption: upload.caption,
      created_at: iso(upload.created_at),
      bytes_base64: bytes ? Buffer.from(bytes).toString("base64") : null,
    });
    uploadsByBook.set(Number(upload.book_id), list);
  }

  const books = rows.map((row) => ({
    id: row.catalog_id || `db-${row.id}`,
    db_id: Number(row.id),
    source_id: row.source_id,
    title: row.title,
    author: row.author,
    isbn: row.isbn,
    cover_url: row.cover_url,
    status: row.status,
    shelves: asJson(row.shelves, []),
    tags: asJson(row.tags, []),
    year: row.year,
    reading_order: row.reading_order,
    rating: row.rating,
    pages: row.pages,
    source_pages_raw: row.source_pages_raw,
    date_started: row.date_started,
    date_finished: row.date_finished,
    review: row.review,
    notes: row.notes,
    quotes: asJson(row.quotes, []),
    photos: asJson(row.photos, []),
    photo_uploads: uploadsByBook.get(Number(row.id)) ?? [],
    affiliate_links: asJson(row.affiliate_links, []),
    source_affiliate_link: row.source_affiliate_link,
    is_public: row.is_public,
    share_review: row.share_review,
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
    duplicate_note: row.duplicate_note,
    data_flags: asJson(row.data_flags, []),
    isbn_13: row.isbn_13,
    isbn_10: row.isbn_10,
    pages_source: row.pages_source,
    cover_url_original: row.cover_url_original,
    enrichment_sources: asJson(row.enrichment_sources, null),
  }));

  return {
    schema_version: 2,
    updated_at: new Date().toISOString(),
    owner: "Andrew Kroening",
    books,
  };
}
