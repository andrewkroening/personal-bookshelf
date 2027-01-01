"use client";

import { useMemo, useState } from "react";
import "./shelf.css";

const STATUS_LABEL = {
  complete: "Read",
  "in progress": "Reading now",
  "to do": "Up next",
  queue: "Queued",
  backlog: "On the shelf",
};

function ratingLabel(rating) {
  if (rating == null) return "Unrated";
  return `${rating} / 6`;
}

export default function PublicShelf({ initialBooks }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const books = initialBooks || [];

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return books.filter((book) => {
      if (status !== "all" && book.status !== status) return false;
      if (!term) return true;
      return `${book.title} ${book.author || ""}`.toLowerCase().includes(term);
    });
  }, [books, query, status]);

  const readingNow = books.find((book) => book.status === "in progress");

  return (
    <div className="shelf-page">
      <div className="shelf-topbar">
        <span>Andrew's Bookshelf</span>
        <a className="manage-link" href="/admin">Manage</a>
      </div>
      <header className="shelf-hero">
        <p className="eyebrow">Personal reading shelf</p>
        <h1>Andrew's Bookshelf</h1>
        <p className="lede">
          A warm, public look at what has been read, what is open on the nightstand,
          and what is waiting on the shelf.
        </p>
        {readingNow ? (
          <p className="now-reading">
            Currently reading <strong>{readingNow.title}</strong>
            {readingNow.author ? ` by ${readingNow.author}` : ""}
          </p>
        ) : null}
      </header>

      <div className="shelf-toolbar">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search title or author"
          aria-label="Search books"
        />
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
          <option value="all">All shelves</option>
          <option value="in progress">Reading now</option>
          <option value="complete">Read</option>
          <option value="to do">Up next</option>
          <option value="queue">Queued</option>
          <option value="backlog">On the shelf</option>
        </select>
      </div>

      <p className="shelf-count">{filtered.length} {filtered.length === 1 ? "book" : "books"}</p>

      <section className="shelf-grid">
        {filtered.map((book) => (
          <article key={book.id} className="shelf-card">
            <div className="cover-wrap">
              {book.coverUrl ? (
                <img src={book.coverUrl} alt="" />
              ) : (
                <div className="cover-fallback">{book.title.slice(0, 1)}</div>
              )}
            </div>
            <div className="shelf-card-body">
              <p className={`status-chip status-${(book.status || "").replace(" ", "-")}`}>
                {STATUS_LABEL[book.status] || book.status}
              </p>
              <h2>{book.title}</h2>
              <p className="author">{book.author || "Unknown author"}</p>
              <p className="meta">
                <span>{ratingLabel(book.rating)}</span>
                <span>{book.year || "—"}</span>
              </p>
              {book.review ? <p className="shared-review">{book.review}</p> : null}
              <a className="buy-link" href={book.buyUrl} target="_blank" rel="noreferrer">
                Buy on Bookshop.org
              </a>
            </div>
          </article>
        ))}
      </section>

      <footer className="shelf-footer">
        <p>
          Buy links go to Bookshop.org and support independent bookstores.
          Andrew earns a commission if you purchase through them.
        </p>
        <p>
          <a href="https://bookshop.org/shop/andrewkroening">Visit the Bookshop.org shop</a>
        </p>
      </footer>
    </div>
  );
}
