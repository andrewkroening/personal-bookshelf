import { headers } from "next/headers";
import { requireIdentity } from "../../cursor/identity.js";
import AdminShell from "../../src/admin/AdminShell.jsx";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const identity = await requireIdentity(await headers());
  if (identity instanceof Response || identity.kind !== "person") {
    return (
      <main className="admin-locked">
        <h1>Private shelves</h1>
        <p>This admin area is only for Andrew, signed in with Grok Bot.</p>
      </main>
    );
  }
  return <AdminShell viewerName={identity.name || "Andrew"}>{children}</AdminShell>;
}
