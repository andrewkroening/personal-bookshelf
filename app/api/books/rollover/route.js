import { countRolloverCandidates, rolloverUnfinishedYear } from "../../../../lib/books.js";
import { privateHeaders, requireAdmin } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const url = new URL(request.url);
  const fromYear = Number(url.searchParams.get("from_year") || new Date().getFullYear() - 1);
  if (!Number.isInteger(fromYear)) {
    return Response.json({ error: "from_year is required" }, { status: 400, headers: privateHeaders() });
  }
  const pending = await countRolloverCandidates(fromYear);
  return Response.json({ fromYear, toYear: fromYear + 1, pending }, { headers: privateHeaders() });
}

export async function POST(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const url = new URL(request.url);
  const currentYear = new Date().getFullYear();
  const fromYear = Number(url.searchParams.get("from_year") || currentYear - 1);
  const toYear = Number(url.searchParams.get("to_year") || fromYear + 1);
  if (!Number.isInteger(fromYear) || !Number.isInteger(toYear)) {
    return Response.json({ error: "from_year and to_year must be years" }, { status: 400, headers: privateHeaders() });
  }
  const result = await rolloverUnfinishedYear(fromYear, toYear);
  return Response.json(result, { headers: privateHeaders() });
}
