import { PAGE_CAP, planHorizon, yearPageTotals } from "../../../lib/plan.js";
import { privateHeaders, requireAdmin } from "../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const identity = await requireAdmin(request);
  if (identity instanceof Response) return identity;
  const years = await yearPageTotals();
  return Response.json(
    { cap: PAGE_CAP, horizon: planHorizon(), years },
    { headers: privateHeaders() },
  );
}
