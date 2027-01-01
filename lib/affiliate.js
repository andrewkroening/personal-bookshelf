import { BOOKSHOP_AFFILIATE_ID } from "./config.js";

export function isbn13From(book) {
  const raw = book?.isbn_13 || book?.isbn13 || book?.isbn || "";
  const digits = String(raw).replace(/[^0-9Xx]/g, "");
  if (digits.length === 13) return digits;
  return "";
}

export function bookshopBuyUrl(book) {
  const isbn13 = isbn13From(book);
  if (isbn13) {
    return `https://bookshop.org/a/${BOOKSHOP_AFFILIATE_ID}/${isbn13}`;
  }
  const query = [book?.title, book?.author].filter(Boolean).join(" ");
  const params = new URLSearchParams({ keywords: query || "books" });
  return `https://bookshop.org/a/${BOOKSHOP_AFFILIATE_ID}/search?${params.toString()}`;
}
