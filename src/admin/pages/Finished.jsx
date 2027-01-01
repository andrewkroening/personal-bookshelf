"use client";

import { useBooks } from "../hooks/useBooks.js";
import { Link } from "../router.jsx";
import "./Dashboard.css";

function ratingLabel(rating) {
  if (rating == null) return "Unrated";
  return `${rating} / 6`;
}

export default function Finished() {
  const { books, loading } = useBooks();
  if (loading) return <div>Loading...</div>;

  const finished = books
    .filter((book) => book.status === "complete")
    .sort((a, b) => String(b.dateFinished || "").localeCompare(String(a.dateFinished || "")));

  return (
    <div className="dashboard">
      <h1>Finished</h1>
      <p className="dashboard-lede">Finished books, with ratings and reviews.</p>
      <div className="dashboard-grid">
        <Link to="/manage" className="dashboard-card">
          <h2>Manage Books</h2>
          <p>Edit ratings, reviews, and share flags.</p>
          <span>Open manage</span>
        </Link>
        <Link to="/table" className="dashboard-card">
          <h2>Book Table</h2>
          <p>Scan dates, pages, and order.</p>
          <span>Open table</span>
        </Link>
        <Link to="/finish" className="dashboard-card">
          <h2>Log a finished book</h2>
          <p>Record a finish from your lists.</p>
          <span>Open finish flow</span>
        </Link>
      </div>
      <section className="dashboard-recent">
        <h2>{finished.length} finished books</h2>
        <ul>
          {finished.map((book) => (
            <li key={book.id}>
              <strong>{book.title}</strong>
              <span>{ratingLabel(book.rating)}</span>
              <span>{book.review || "No review"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
