const PRIVATE_FIELDS = [
  "review",
  "notes",
  "quotes",
  "photos",
  "photoUploads",
  "data_flags",
  "dataFlags",
  "duplicate_note",
  "duplicateNote",
  "enrichment_sources",
  "enrichmentSources",
  "source_pages_raw",
  "sourcePagesRaw",
  "pages_source",
  "pagesSource",
  "cover_url_original",
  "coverUrlOriginal",
  "share_review",
  "shareReview",
];

export function asJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return value;
}

export function toAdminBook(row, photoUploads = []) {
  return {
    id: Number(row.id),
    catalogId: row.catalog_id,
    sourceId: row.source_id,
    title: row.title,
    author: row.author,
    isbn: row.isbn,
    isbn13: row.isbn_13,
    isbn10: row.isbn_10,
    coverUrl: row.cover_url,
    coverUrlOriginal: row.cover_url_original,
    status: row.status,
    shelves: asJson(row.shelves, []),
    tags: asJson(row.tags, []),
    year: row.year,
    readingOrder: row.reading_order,
    rating: row.rating,
    pages: row.pages,
    sourcePagesRaw: row.source_pages_raw,
    pagesSource: row.pages_source,
    dateStarted: row.date_started,
    dateFinished: row.date_finished,
    review: row.review,
    notes: row.notes,
    quotes: asJson(row.quotes, []),
    photos: asJson(row.photos, []),
    photoUploads,
    affiliateLinks: asJson(row.affiliate_links, []),
    affiliateLink: row.source_affiliate_link,
    isPublic: row.is_public,
    shareReview: row.share_review,
    duplicateNote: row.duplicate_note,
    dataFlags: asJson(row.data_flags, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPublicBook(row, buyUrl) {
  const book = {
    id: Number(row.id),
    title: row.title,
    author: row.author,
    isbn: row.isbn_13 || row.isbn,
    coverUrl: row.cover_url,
    status: row.status,
    rating: row.rating,
    year: row.year,
    buyUrl,
  };
  if (row.share_review && row.review) {
    book.review = row.review;
  }
  for (const field of PRIVATE_FIELDS) {
    if (field === "review") continue;
    if (field in book) delete book[field];
  }
  return book;
}

export function publicPayloadHasPrivateFields(payload) {
  const text = JSON.stringify(payload);
  const banned = ["\"notes\"", "\"quotes\"", "\"photos\"", "\"photoUploads\"", "\"dataFlags\"", "\"shareReview\""];
  return banned.some((key) => text.includes(key));
}
