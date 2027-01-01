import PublicShelf from "../src/public/PublicShelf.jsx";
import { listPublicBooks } from "../lib/books.js";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const books = await listPublicBooks();
  return <PublicShelf initialBooks={books} />;
}
