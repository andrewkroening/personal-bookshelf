import { sql } from "./db.js";

export const PAGE_CAP = 9000;

export function planHorizon(now = new Date()) {
  const year = now.getFullYear();
  return [year, year + 1, year + 2];
}

export function normalizePlanStatus(status, year) {
  if (status === "complete" || status === "in progress") return status;
  if (year != null && year !== "") return "to do";
  if (status === "backlog" || status === "queue") return status;
  return "queue";
}

export function assertPlanYear(year) {
  if (year == null || year === "") return;
  const value = Number(year);
  const horizon = planHorizon();
  if (!Number.isInteger(value)) throw new Error("year must be a whole number");
  if (value > horizon[horizon.length - 1]) {
    throw new Error(`year cannot be after ${horizon[horizon.length - 1]}`);
  }
}

function pagesOf(book) {
  const pages = Number(book.pages);
  return Number.isFinite(pages) && pages > 0 ? pages : 0;
}

function byOrder(a, b) {
  const orderA = a.reading_order == null ? 9999 : Number(a.reading_order);
  const orderB = b.reading_order == null ? 9999 : Number(b.reading_order);
  if (orderA !== orderB) return orderA - orderB;
  return Number(a.id) - Number(b.id);
}

export async function yearPageTotals() {
  const horizon = planHorizon();
  const books = await sql(
    "select id, year, status, pages, reading_order from books",
  );
  return horizon.map((year) => {
    const unfinished = books.filter((book) => book.year === year && book.status !== "complete");
    let pages = unfinished.reduce((sum, book) => sum + pagesOf(book), 0);
    if (year === horizon[0]) {
      const counted = new Set(unfinished.map((book) => Number(book.id)));
      for (const book of books) {
        if (book.status === "in progress" && !counted.has(Number(book.id))) {
          pages += pagesOf(book);
        }
      }
    }
    return { year, pages, cap: PAGE_CAP, books: unfinished.length };
  });
}

export async function rebalanceReadingPlan() {
  const horizon = planHorizon();
  const lastYear = horizon[horizon.length - 1];
  const now = new Date().toISOString();
  const books = await sql(
    "select id, year, status, pages, reading_order from books",
  );

  for (const book of books) {
    if (book.year != null && Number(book.year) > lastYear) {
      const status = book.status === "to do" ? "queue" : book.status;
      await sql(
        "update books set year = null, reading_order = null, status = $1, updated_at = $2 where id = $3",
        [status, now, book.id],
      );
      book.year = null;
      book.reading_order = null;
      book.status = status;
    }
  }

  let carry = [];
  for (const year of horizon) {
    const existing = books
      .filter((book) => Number(book.year) === year && book.status !== "complete")
      .sort(byOrder);
    const carryIds = new Set(carry.map((book) => Number(book.id)));
    const list = [...carry, ...existing.filter((book) => !carryIds.has(Number(book.id)))];

    let running = 0;
    if (year === horizon[0]) {
      const listed = new Set(list.map((book) => Number(book.id)));
      for (const book of books) {
        if (book.status === "in progress" && !listed.has(Number(book.id))) {
          running += pagesOf(book);
        }
      }
    }

    const kept = [];
    const overflow = [];
    let full = false;
    for (const book of list) {
      if (full || running + pagesOf(book) > PAGE_CAP) {
        full = true;
        overflow.push(book);
      } else {
        running += pagesOf(book);
        kept.push(book);
      }
    }

    for (const book of kept) {
      book.year = year;
      if (book.status !== "complete" && book.status !== "in progress") book.status = "to do";
    }
    carry = overflow;
  }

  for (const book of carry) {
    const status = book.status === "complete" || book.status === "in progress" ? book.status : "queue";
    await sql(
      "update books set year = null, reading_order = null, status = $1, updated_at = $2 where id = $3",
      [status, now, book.id],
    );
    book.year = null;
    book.reading_order = null;
    book.status = status;
  }

  const scheduled = await sql("select id, year, status from books where year is not null");
  for (const book of scheduled) {
    const status = normalizePlanStatus(book.status, book.year);
    if (status !== book.status) {
      await sql("update books set status = $1, updated_at = $2 where id = $3", [status, now, book.id]);
    }
  }

  for (const year of horizon) {
    const unfinished = books
      .filter((book) => Number(book.year) === year && book.status !== "complete")
      .sort(byOrder);
    const finished = books
      .filter((book) => Number(book.year) === year && book.status === "complete")
      .sort(byOrder);
    const ordered = [...unfinished, ...finished];
    for (let i = 0; i < ordered.length; i += 1) {
      await sql(
        "update books set year = $1, reading_order = $2, status = $3, updated_at = $4 where id = $5",
        [year, i + 1, ordered[i].status, now, ordered[i].id],
      );
    }
  }
}
