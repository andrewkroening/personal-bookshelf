import { authorizeBackup, buildCatalogExport } from "../../../../lib/backup.js";
import { privateHeaders } from "../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const auth = await authorizeBackup(request);
  if (!auth.ok) return auth.response;
  const catalog = await buildCatalogExport();
  return new Response(JSON.stringify(catalog, null, 2), {
    headers: {
      ...privateHeaders(),
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="bookshelf-backup.json"',
    },
  });
}
