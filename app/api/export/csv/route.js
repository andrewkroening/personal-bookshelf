import { exportBooksCsv } from "../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const csv = await exportBooksCsv();
  return Response.json({ csv }, { headers: privateHeaders() });
}
