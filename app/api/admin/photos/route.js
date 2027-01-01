import { addPhotoUpload, getAdminBook } from "../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const form = await request.formData();
  const bookId = Number(form.get("bookId"));
  const file = form.get("file");
  const pageRaw = form.get("page");
  const caption = form.get("caption");
  if (!Number.isInteger(bookId) || !file || typeof file === "string") {
    return Response.json({ error: "bookId and file are required" }, { status: 400, headers: privateHeaders() });
  }
  const book = await getAdminBook(bookId);
  if (!book) return Response.json({ error: "Book not found" }, { status: 404, headers: privateHeaders() });
  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED.has(contentType)) {
    return Response.json({ error: "unsupported image type" }, { status: 400, headers: privateHeaders() });
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_BYTES) {
    return Response.json({ error: "image too large" }, { status: 400, headers: privateHeaders() });
  }
  const page = pageRaw ? Number(pageRaw) : null;
  const id = await addPhotoUpload({
    bookId,
    filename: file.name || "photo",
    contentType,
    bytes: buffer,
    page: Number.isInteger(page) ? page : null,
    caption: caption ? String(caption) : null,
  });
  return Response.json({ success: true, id, url: `/api/admin/photos/${id}` }, { headers: privateHeaders() });
}
