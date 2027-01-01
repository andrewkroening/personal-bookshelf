"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { deleteBook, updateBook } from "../api/books.js";
import { useBooks } from "../hooks/useBooks.js";
import "./ManageBooks.css";

export default function Library() {
  const { books, loading, refetch } = useBooks();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return books
      .filter((book) => status === "all" || book.status === status)
      .filter((book) => !term || `${book.title} ${book.author || ""}`.toLowerCase().includes(term))
      .sort((a, b) => (a.year || 9999) - (b.year || 9999) || (a.readingOrder || 999) - (b.readingOrder || 999));
  }, [books, query, status]);

  const startEdit = (book) => {
    setEditingId(book.id);
    setForm({
      title: book.title || "",
      author: book.author || "",
      status: book.status,
      year: book.year ?? "",
      pages: book.pages ?? "",
      rating: book.rating ?? "",
      review: book.review || "",
      shareReview: Boolean(book.shareReview),
      dateStarted: book.dateStarted ? String(book.dateStarted).slice(0, 10) : "",
      dateFinished: book.dateFinished ? String(book.dateFinished).slice(0, 10) : "",
    });
  };

  const save = async (id) => {
    await updateBook(id, {
      title: form.title,
      author: form.author,
      status: form.status,
      year: form.year === "" ? null : Number(form.year),
      pages: form.pages === "" ? null : Number(form.pages),
      rating: form.rating === "" ? null : Number(form.rating),
      review: form.review || null,
      shareReview: form.shareReview,
      dateStarted: form.dateStarted || null,
      dateFinished: form.dateFinished || null,
    });
    setEditingId(null);
    await refetch();
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="manage-books">
      <h1>Library</h1>
      <div className="filters">
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title or author" />
        <select className="status-filter" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="all">All statuses</option>
          <option value="complete">Finished</option>
          <option value="in progress">Currently reading</option>
          <option value="to do">To do</option>
          <option value="queue">Queue</option>
          <option value="backlog">Backlog</option>
        </select>
      </div>
      {editingId != null && (
        <form className="library-edit" onSubmit={(event) => { event.preventDefault(); save(editingId); }}>
          <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label>Author<input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} /></label>
          <label>Status
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              <option value="complete">complete</option>
              <option value="in progress">in progress</option>
              <option value="to do">to do</option>
              {!form.year && <option value="queue">queue</option>}
              {!form.year && <option value="backlog">backlog</option>}
            </select>
          </label>
          <label>Year<input type="number" max={new Date().getFullYear() + 2} value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value, status: event.target.value ? (form.status === "complete" || form.status === "in progress" ? form.status : "to do") : (form.status === "backlog" ? "backlog" : "queue") })} /></label>
          <label>Pages<input type="number" value={form.pages} onChange={(event) => setForm({ ...form, pages: event.target.value })} /></label>
          <label>Rating<input type="number" min="0" max="6" value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} /></label>
          <label>Started<input type="date" value={form.dateStarted} onChange={(event) => setForm({ ...form, dateStarted: event.target.value })} /></label>
          <label>Finished<input type="date" value={form.dateFinished} onChange={(event) => setForm({ ...form, dateFinished: event.target.value })} /></label>
          <label className="library-review">Review<textarea value={form.review} onChange={(event) => setForm({ ...form, review: event.target.value })} /></label>
          <label className="library-share"><input type="checkbox" checked={form.shareReview} onChange={(event) => setForm({ ...form, shareReview: event.target.checked })} /> Share review publicly</label>
          <div className="library-edit-actions">
            <button type="submit" className="btn-primary">Save</button>
            <button type="button" className="btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="books-table-container">
        <table className="books-table">
          <thead>
            <tr>
              <th>Title</th><th>Author</th><th>Status</th><th>Year</th><th>Pages</th><th>Rating</th><th>Review</th><th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((book) => (
              <tr key={book.id}>
                <td>{book.title}</td>
                <td>{book.author || "—"}</td>
                <td>{book.status}</td>
                <td>{book.year || "—"}</td>
                <td>{book.pages ?? "—"}</td>
                <td>{book.rating == null ? "—" : `${book.rating} / 6`}</td>
                <td>{book.review || "—"}</td>
                <td className="library-row-actions">
                  <button type="button" className="btn-secondary" onClick={() => startEdit(book)}>Edit</button>
                  <button type="button" className="btn-secondary" onClick={async () => { if (confirm("Delete this book?")) { await deleteBook(book.id); await refetch(); } }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>{rows.length} {rows.length === 1 ? "book" : "books"}</p>
    </div>
  );
}
