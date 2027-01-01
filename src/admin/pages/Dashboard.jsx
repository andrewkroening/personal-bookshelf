"use client";

import { useBooks } from "../hooks/useBooks.js";
import { Link } from "../router.jsx";
import "./Dashboard.css";

function ratingLabel(rating) {
  if (rating == null) return "Unrated";
  return `${rating} / 6`;
}

export default function Dashboard() {
  const { books, loading } = useBooks();

  const downloadBackup = async () => {
    const response = await fetch("/api/backup/export");
    if (!response.ok) {
      alert("Could not download backup");
      return;
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bookshelf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  if (loading) return <div>Loading...</div>;

  const current = books.find((book) => book.status === "in progress");
  const upNext = books.filter((book) => ["to do", "queue", "backlog"].includes(book.status));
  const finished = books.filter((book) => book.status === "complete");
  const recentFinished = [...finished]
    .sort((a, b) => String(b.dateFinished || "").localeCompare(String(a.dateFinished || "")))
    .slice(0, 5);

  return (
    <div className="dashboard">
      <h1>Manage your shelves</h1>
      <p className="dashboard-lede">Upcoming reading, the book you are in now, and finished books with ratings and reviews.</p>

      <section className="dashboard-now">
        <h2>Currently Reading</h2>
        {current ? (
          <p>
            <strong>{current.title}</strong>
            {current.author ? ` by ${current.author}` : ""}
          </p>
        ) : (
          <p>No book is marked in progress.</p>
        )}
        <Link to="/reading" className="dashboard-link">Open currently reading</Link>
      </section>

      <section className="dashboard-grid">
        <Link to="/up-next" className="dashboard-card">
          <h2>Up Next</h2>
          <p>{upNext.length} books in to do, queue, and backlog</p>
          <span>Kanban and reading queue</span>
        </Link>
        <Link to="/reading" className="dashboard-card">
          <h2>Currently Reading</h2>
          <p>{current ? current.title : "Nothing in progress"}</p>
          <span>Edit or mark complete</span>
        </Link>
        <Link to="/finished" className="dashboard-card">
          <h2>Finished</h2>
          <p>{finished.length} books with ratings and reviews</p>
          <span>Manage and table views</span>
        </Link>
        <Link to="/finish" className="dashboard-card">
          <h2>Log a finished book</h2>
          <p>Find a title or add a new one, then save the finish details.</p>
          <span>Rating, review, quotes, photos</span>
        </Link>
        <Link to="/add" className="dashboard-card">
          <h2>Add book</h2>
          <p>Put a new title on a shelf.</p>
          <span>To do, queue, backlog, or in progress</span>
        </Link>
        <Link to="/analytics" className="dashboard-card">
          <h2>Analytics</h2>
          <p>Pages, ratings, and books by year.</p>
          <span>Reading totals</span>
        </Link>
      </section>

      <button type="button" className="dashboard-backup" onClick={downloadBackup}>
        Download backup
      </button>

      <section className="dashboard-recent">
        <h2>Recently finished</h2>
        {recentFinished.length === 0 ? (
          <p>No finished books yet.</p>
        ) : (
          <ul>
            {recentFinished.map((book) => (
              <li key={book.id}>
                <strong>{book.title}</strong>
                <span>{ratingLabel(book.rating)}</span>
                <span>{book.review ? "Review saved" : "No review"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
