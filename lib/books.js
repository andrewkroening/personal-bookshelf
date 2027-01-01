import { sql } from "./db.js";
import { bookshopBuyUrl } from "./affiliate.js";
import { toAdminBook, toPublicBook } from "./serialize.js";
import { assertPlanYear, normalizePlanStatus, rebalanceReadingPlan } from "./plan.js";

const ADMIN_SELECT = `
  select
    id, catalog_id, source_id, title, author, isbn, isbn_13, isbn_10,
    cover_url, cover_url_original, status, shelves, tags, year, reading_order,
    rating, pages, source_pages_raw, pages_source, date_started, date_finished,
    review, notes, quotes, photos, affiliate_links, source_affiliate_link,
    is_public, share_review, duplicate_note, data_flags, created_at, updated_at
  from books
`;

function asInt(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function asRating(value) {
  if (value === "" || value == null) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 6) {
    throw new Error("rating must be an integer from 0 to 6, or empty");
  }
  return n;
}

function asText(value) {
  if (value == null) return null;
  const text = String(value);
  return text.trim() === "" ? null : text;
}

export async function listAdminBooks() {
  const rows = await sql(`${ADMIN_SELECT} order by date_finished desc nulls last, created_at desc nulls last, id`);
  const uploads = await sql(
    `select id, book_id, filename, content_type, page, caption, created_at
     from book_photo_uploads order by id`,
  );
  const byBook = new Map();
  for (const upload of uploads) {
    const list = byBook.get(Number(upload.book_id)) ?? [];
    list.push({
      id: Number(upload.id),
      filename: upload.filename,
      contentType: upload.content_type,
      page: upload.page,
      caption: upload.caption,
      url: `/api/admin/photos/${upload.id}`,
    });
    byBook.set(Number(upload.book_id), list);
  }
  return rows.map((row) => toAdminBook(row, byBook.get(Number(row.id)) ?? []));
}

export async function getAdminBook(id) {
  const rows = await sql(`${ADMIN_SELECT} where id = $1`, [id]);
  if (!rows[0]) return null;
  const uploads = await sql(
    `select id, book_id, filename, content_type, page, caption, created_at
     from book_photo_uploads where book_id = $1 order by id`,
    [id],
  );
  return toAdminBook(
    rows[0],
    uploads.map((upload) => ({
      id: Number(upload.id),
      filename: upload.filename,
      contentType: upload.content_type,
      page: upload.page,
      caption: upload.caption,
      url: `/api/admin/photos/${upload.id}`,
    })),
  );
}

export async function listPublicBooks() {
  const rows = await sql(
    `select id, title, author, isbn, isbn_13, cover_url, status, rating, year, review, share_review
     from books
     where is_public = true
       and status in ('complete', 'in progress')
     order by
       case status
         when 'in progress' then 0
         when 'complete' then 1
         when 'to do' then 2
         when 'queue' then 3
         else 4
       end,
       year desc nulls last,
       reading_order nulls last,
       title`,
  );
  return rows.map((row) => toPublicBook(row, bookshopBuyUrl(row)));
}

async function nextReadingOrder(year) {
  if (year == null) return null;
  const rows = await sql("select coalesce(max(reading_order), 0) as max_order from books where year = $1", [year]);
  return Number(rows[0].max_order) + 1;
}

export async function createBook(input) {
  const title = asText(input.title);
  if (!title) throw new Error("title is required");
  const year = asInt(input.year);
  assertPlanYear(year);
  const status = normalizePlanStatus(input.status || (year == null ? "backlog" : "to do"), year);
  const readingOrder = input.readingOrder != null ? asInt(input.readingOrder) : await nextReadingOrder(year);
  const now = new Date().toISOString();
  const rows = await sql(
    `insert into books (
      title, author, isbn, isbn_13, isbn_10, cover_url, status, year, reading_order,
      rating, pages, date_started, date_finished, review, notes, quotes, photos,
      tags, is_public, share_review, created_at, updated_at
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,
      $10,$11,$12,$13,$14,$15,$16::jsonb,$17::jsonb,
      $18::jsonb,$19,$20,$21,$22
    ) returning id`,
    [
      title,
      asText(input.author),
      asText(input.isbn13 || input.isbn),
      asText(input.isbn13 || input.isbn),
      asText(input.isbn10),
      asText(input.coverUrl),
      status,
      year,
      readingOrder,
      asRating(input.rating),
      asInt(input.pages),
      asText(input.dateStarted),
      asText(input.dateFinished),
      asText(input.review),
      asText(input.notes),
      JSON.stringify(input.quotes ?? []),
      JSON.stringify(input.photos ?? []),
      JSON.stringify(input.tags ?? []),
      input.isPublic !== false && input.isPublic !== 0,
      Boolean(input.shareReview),
      now,
      now,
    ],
  );
  const id = Number(rows[0].id);
  await rebalanceReadingPlan();
  return id;
}

const FIELD_MAP = {
  title: "title",
  author: "author",
  isbn: "isbn",
  isbn13: "isbn_13",
  isbn10: "isbn_10",
  coverUrl: "cover_url",
  status: "status",
  year: "year",
  readingOrder: "reading_order",
  rating: "rating",
  pages: "pages",
  dateStarted: "date_started",
  dateFinished: "date_finished",
  review: "review",
  notes: "notes",
  quotes: "quotes",
  photos: "photos",
  tags: "tags",
  isPublic: "is_public",
  shareReview: "share_review",
  affiliateLink: "source_affiliate_link",
};

export async function updateBook(id, input) {
  const current = await getAdminBook(id);
  if (!current) return false;
  if ("year" in input || "status" in input) {
    const nextYear = "year" in input ? asInt(input.year) : current.year;
    const nextStatus = "status" in input ? input.status : current.status;
    input = { ...input, year: nextYear, status: normalizePlanStatus(nextStatus, nextYear) };
  }
  const sets = [];
  const params = [];
  for (const [key, column] of Object.entries(FIELD_MAP)) {
    if (!(key in input)) continue;
    let value = input[key];
    if (key === "rating") value = asRating(value);
    else if (["year", "readingOrder", "pages"].includes(key)) value = asInt(value);
    if (key === "year") assertPlanYear(value);
    else if (key === "isPublic") value = !(value === false || value === 0 || value === "0");
    else if (key === "shareReview") value = Boolean(value);
    else if (key === "quotes" || key === "photos" || key === "tags") value = JSON.stringify(value ?? []);
    else if (typeof value === "string" && value.trim() === "" && key !== "title") value = null;
    params.push(value);
    const cast = key === "quotes" || key === "photos" || key === "tags" ? "::jsonb" : "";
    sets.push(`${column} = $${params.length}${cast}`);
  }
  if (sets.length === 0) return true;
  params.push(new Date().toISOString());
  sets.push(`updated_at = $${params.length}`);
  params.push(id);
  const rows = await sql(
    `update books set ${sets.join(", ")} where id = $${params.length} returning id`,
    params,
  );
  if (rows.length > 0 && ["pages", "year", "status", "readingOrder"].some((key) => key in input)) {
    await rebalanceReadingPlan();
  }
  return rows.length > 0;
}

export async function deleteBook(id) {
  const rows = await sql("delete from books where id = $1 returning id", [id]);
  return rows.length > 0;
}

export async function changeBookYear(id, newYear) {
  assertPlanYear(newYear);
  const order = await nextReadingOrder(newYear);
  const rows = await sql(
    "update books set year = $1, reading_order = $2, updated_at = $3 where id = $4 returning id",
    [newYear, order, new Date().toISOString(), id],
  );
  if (rows.length > 0) await rebalanceReadingPlan();
  return rows.length > 0;
}

export async function rolloverUnfinishedYear(fromYear, toYear) {
  const movers = await sql(
    `select id, title
     from books
     where year = $1
       and status not in ('complete', 'in progress')
     order by reading_order nulls last, id`,
    [fromYear],
  );
  if (movers.length === 0) {
    await rebalanceReadingPlan();
    return { moved: 0, fromYear, toYear, titles: [] };
  }
  const now = new Date().toISOString();
  await sql(
    `update books
     set reading_order = coalesce(reading_order, 0) + $1,
         updated_at = $2
     where year = $3`,
    [movers.length, now, toYear],
  );
  for (let i = 0; i < movers.length; i += 1) {
    await sql(
      `update books
       set year = $1, reading_order = $2, updated_at = $3
       where id = $4`,
      [toYear, i + 1, now, movers[i].id],
    );
  }
  await rebalanceReadingPlan();
  return {
    moved: movers.length,
    fromYear,
    toYear,
    titles: movers.map((book) => book.title),
  };
}

export async function countRolloverCandidates(fromYear) {
  const rows = await sql(
    `select count(*)::int as n
     from books
     where year = $1
       and status not in ('complete', 'in progress')`,
    [fromYear],
  );
  return Number(rows[0].n);
}

export async function reorderBooksInYear(year, bookIds) {
  const now = new Date().toISOString();
  for (let i = 0; i < bookIds.length; i += 1) {
    await sql(
      "update books set reading_order = $1, updated_at = $2 where id = $3 and year = $4",
      [i + 1, now, bookIds[i], year],
    );
  }
  await rebalanceReadingPlan();
  return true;
}

export async function exportBooksCsv() {
  const books = await listAdminBooks();
  const headers = [
    "id", "title", "author", "isbn", "coverUrl", "status", "rating", "pages", "year",
    "dateStarted", "dateFinished", "review", "notes", "shareReview", "isPublic", "readingOrder",
  ];
  const escape = (value) => {
    if (value == null) return "";
    const text = String(value);
    if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const lines = [headers.join(",")];
  for (const book of books) {
    lines.push(headers.map((key) => escape(book[key])).join(","));
  }
  return lines.join("\n");
}

export async function addPhotoUpload({ bookId, filename, contentType, bytes, page, caption }) {
  const rows = await sql(
    `insert into book_photo_uploads (book_id, filename, content_type, bytes, page, caption)
     values ($1,$2,$3,$4,$5,$6) returning id`,
    [bookId, filename, contentType, bytes, page, caption],
  );
  return Number(rows[0].id);
}

export async function getPhotoUpload(id) {
  const rows = await sql(
    "select id, book_id, filename, content_type, bytes, page, caption from book_photo_uploads where id = $1",
    [id],
  );
  return rows[0] ?? null;
}
