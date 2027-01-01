import { deleteBook, getAdminBook, updateBook } from "../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const { id } = await params;
  const book = await getAdminBook(Number(id));
  if (!book) return Response.json({ error: "Book not found" }, { status: 404, headers: privateHeaders() });
  return Response.json(book, { headers: privateHeaders() });
}

export async function PUT(request, { params }) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const { id } = await params;
  try {
    const body = await request.json();
    const ok = await updateBook(Number(id), body);
    if (!ok) return Response.json({ error: "Book not found" }, { status: 404, headers: privateHeaders() });
    return Response.json({ success: true }, { headers: privateHeaders() });
  } catch (error) {
    return Response.json({ error: error.message || "Failed to update book" }, { status: 400, headers: privateHeaders() });
  }
}

export async function DELETE(request, { params }) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const { id } = await params;
  const ok = await deleteBook(Number(id));
  if (!ok) return Response.json({ error: "Book not found" }, { status: 404, headers: privateHeaders() });
  return Response.json({ success: true }, { headers: privateHeaders() });
}
