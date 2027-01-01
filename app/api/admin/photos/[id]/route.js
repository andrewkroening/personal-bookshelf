import { getPhotoUpload } from "../../../../../lib/books.js";
import { requireAdmin } from "../../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const { id } = await params;
  const photo = await getPhotoUpload(Number(id));
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.bytes, {
    headers: {
      "content-type": photo.content_type,
      "cache-control": "private, no-store",
    },
  });
}
