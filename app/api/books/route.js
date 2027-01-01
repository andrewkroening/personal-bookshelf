import { createBook, listAdminBooks } from "../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const books = await listAdminBooks();
  return Response.json({ books }, { headers: privateHeaders() });
}

export async function POST(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  try {
    const body = await request.json();
    const id = await createBook(body);
    return Response.json({ success: true, id }, { headers: privateHeaders() });
  } catch (error) {
    return Response.json({ error: error.message || "Failed to create book" }, { status: 400, headers: privateHeaders() });
  }
}
