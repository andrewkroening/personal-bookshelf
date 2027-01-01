"use client";

import { useBooks } from "../hooks/useBooks.js";
import { Link } from "../router.jsx";
import "./Dashboard.css";

const GROUPS = [
  { status: "to do", label: "To do" },
  { status: "queue", label: "Queue" },
  { status: "backlog", label: "Backlog" },
];

export default function UpNext() {
  const { books, loading } = useBooks();
  if (loading) return <div>Loading...</div>;

  return (
    <div className="dashboard">
      <h1>Up Next</h1>
      <p className="dashboard-lede">Upcoming reading across to do, queue, and backlog.</p>
      <div className="dashboard-grid">
        <Link to="/queue" className="dashboard-card">
          <h2>Reading Queue</h2>
          <p>Reorder what comes next.</p>
          <span>Open queue</span>
        </Link>
        <Link to="/kanban" className="dashboard-card">
          <h2>Kanban Board</h2>
          <p>Move upcoming books between years.</p>
          <span>Open kanban</span>
        </Link>
      </div>
      {GROUPS.map((group) => {
        const items = books
          .filter((book) => book.status === group.status)
          .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999));
        return (
          <section key={group.status} className="dashboard-recent">
            <h2>{group.label} · {items.length}</h2>
            {items.length === 0 ? <p>No books here.</p> : (
              <ul>
                {items.map((book) => (
                  <li key={book.id}>
                    <strong>{book.title}</strong>
                    <span>{book.author || "Unknown"}</span>
                    <span>{book.year || "—"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
