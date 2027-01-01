import { requireIdentity } from "../cursor/identity.js";

export async function requireAdmin(request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return Response.json({ error: "forbidden" }, { status: 403, headers: privateHeaders() });
  }
  return identity;
}

export function privateHeaders() {
  return { "cache-control": "private, no-store" };
}

export function publicHeaders() {
  return { "cache-control": "public, max-age=30" };
}
