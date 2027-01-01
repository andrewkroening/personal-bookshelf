import { reorderBooksInYear } from "../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const url = new URL(request.url);
  const year = Number(url.searchParams.get("year"));
  const bookIds = String(url.searchParams.get("book_ids") || "")
    .split(",")
    .map((id) => Number(id.trim()))
    .filter((id) => Number.isInteger(id));
  if (!Number.isInteger(year) || bookIds.length === 0) {
    return Response.json({ error: "year and book_ids are required" }, { status: 400, headers: privateHeaders() });
  }
  await reorderBooksInYear(year, bookIds);
  return Response.json({ success: true }, { headers: privateHeaders() });
}
