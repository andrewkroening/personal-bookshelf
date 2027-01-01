import { listPublicBooks } from "../../../../lib/books.js";
import { publicHeaders } from "../../../../lib/auth.js";
import { publicPayloadHasPrivateFields } from "../../../../lib/serialize.js";

export const dynamic = "force-dynamic";

export async function GET() {
  const books = await listPublicBooks();
  const payload = { books };
  if (publicPayloadHasPrivateFields(payload)) {
    return Response.json({ error: "public payload failed privacy check" }, { status: 500 });
  }
  return Response.json(payload, { headers: publicHeaders() });
}
