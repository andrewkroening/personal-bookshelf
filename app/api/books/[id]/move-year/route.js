import { changeBookYear } from "../../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const { id } = await params;
  const url = new URL(request.url);
  const newYear = Number(url.searchParams.get("new_year"));
  if (!Number.isInteger(newYear)) {
    return Response.json({ error: "new_year is required" }, { status: 400, headers: privateHeaders() });
  }
  const ok = await changeBookYear(Number(id), newYear);
  if (!ok) return Response.json({ error: "Book not found" }, { status: 404, headers: privateHeaders() });
  return Response.json({ success: true }, { headers: privateHeaders() });
}
