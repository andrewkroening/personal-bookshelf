"use client";

import { useEffect, useMemo, useState } from "react";
import { createBook, updateBook, uploadPhoto } from "../api/books.js";
import "./BookDrawer.css";

const today = () => new Date().toISOString().slice(0, 10);

export default function BookDrawer({ mode, books, onClose, onSaved }) {
  const finishing = mode === "finish";
  const starting = mode === "start";
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(mode === "add");
  const [form, setForm] = useState({
    title: "",
    author: "",
    status: finishing ? "complete" : starting ? "in progress" : "to do",
    year: new Date().getFullYear(),
    pages: "",
    dateStarted: starting ? today() : "",
    dateFinished: finishing ? today() : "",
    rating: "",
    review: "",
    shareReview: false,
    quoteText: "",
    quotePage: "",
  });
  const [photo, setPhoto] = useState(null);
  const [photoPage, setPhotoPage] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setCreating(mode === "add");
    setSelectedId(null);
    setQuery("");
    setMessage("");
  }, [mode]);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    const pool = term
      ? books.filter((book) => `${book.title} ${book.author || ""}`.toLowerCase().includes(term))
      : books.filter((book) => (finishing || starting ? book.status !== "complete" : true));
    const year = new Date().getFullYear();
    return pool
      .sort((a, b) => {
        const aCurrent = a.year === year ? 0 : 1;
        const bCurrent = b.year === year ? 0 : 1;
        if (aCurrent !== bCurrent) return aCurrent - bCurrent;
        return (a.readingOrder || 999) - (b.readingOrder || 999);
      })
      .slice(0, 12);
  }, [books, query, finishing, starting]);

  const choose = (book) => {
    setCreating(false);
    setSelectedId(book.id);
    setForm({
      title: book.title || "",
      author: book.author || "",
      status: finishing ? "complete" : starting ? "in progress" : book.status,
      year: book.year || new Date().getFullYear(),
      pages: book.pages == null ? "" : String(book.pages),
      dateStarted: book.dateStarted ? String(book.dateStarted).slice(0, 10) : starting ? today() : "",
      dateFinished: book.dateFinished ? String(book.dateFinished).slice(0, 10) : finishing ? today() : "",
      rating: book.rating == null ? "" : String(book.rating),
      review: book.review || "",
      shareReview: Boolean(book.shareReview),
      quoteText: "",
      quotePage: "",
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const selected = books.find((book) => book.id === selectedId);
      const quotes = selected?.quotes ? [...selected.quotes] : [];
      if (form.quoteText.trim()) {
        quotes.push({
          text: form.quoteText.trim(),
          page: form.quotePage === "" ? null : Number(form.quotePage),
        });
      }
      const payload = {
        title: form.title,
        author: form.author,
        status: form.status,
        year: form.year === "" ? null : Number(form.year),
        pages: form.pages === "" ? null : Number(form.pages),
        dateStarted: form.dateStarted || null,
        dateFinished: form.dateFinished || null,
        rating: form.rating === "" ? null : Number(form.rating),
        review: form.review || null,
        shareReview: form.shareReview,
        quotes,
      };
      let bookId = selectedId;
      if (creating || !bookId) {
        const created = await createBook(payload);
        bookId = created.id;
      } else {
        await updateBook(bookId, payload);
      }
      if (photo && bookId) await uploadPhoto(bookId, photo, photoPage, photo.name);
      await onSaved?.();
      onClose();
    } catch (error) {
      setMessage(error.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const title = finishing ? "Log a finished book" : starting ? "Start a book" : "Add a book";

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="book-drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-header">
          <h2>{title}</h2>
          <button type="button" className="drawer-close" onClick={onClose} aria-label="Close">×</button>
        </div>
        {mode !== "add" && (
          <>
            <label>
              Find a book
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title or author" />
            </label>
            <div className="drawer-matches">
              {matches.map((book) => (
                <button type="button" key={book.id} className={selectedId === book.id ? "selected" : ""} onClick={() => choose(book)}>
                  <strong>{book.title}</strong>
                  <span>{book.author || "Unknown"} · {book.status}</span>
                </button>
              ))}
              <button type="button" onClick={() => { setCreating(true); setSelectedId(null); setForm((prev) => ({ ...prev, title: query })); }}>
                Add a new book
              </button>
            </div>
          </>
        )}
        {(creating || selectedId || mode === "add") && (
          <form onSubmit={save}>
            <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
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
            <label>Date started<input type="date" value={form.dateStarted} onChange={(event) => setForm({ ...form, dateStarted: event.target.value })} /></label>
            {finishing && <label>Date finished<input type="date" value={form.dateFinished} onChange={(event) => setForm({ ...form, dateFinished: event.target.value })} /></label>}
            {finishing && (
              <fieldset>
                <legend>Rating (0-6, 0 is a real score)</legend>
                <div className="rating-row">
                  {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                    <button type="button" key={n} className={form.rating === String(n) ? "selected" : ""} onClick={() => setForm({ ...form, rating: String(n) })}>{n}</button>
                  ))}
                  <button type="button" onClick={() => setForm({ ...form, rating: "" })}>Unrated</button>
                </div>
              </fieldset>
            )}
            {finishing && <label>Review<textarea rows="4" value={form.review} onChange={(event) => setForm({ ...form, review: event.target.value })} /></label>}
            {finishing && (
              <label className="toggle">
                <input type="checkbox" checked={form.shareReview} onChange={(event) => setForm({ ...form, shareReview: event.target.checked })} />
                Share review publicly
              </label>
            )}
            {finishing && <label>Quote<textarea rows="3" value={form.quoteText} onChange={(event) => setForm({ ...form, quoteText: event.target.value })} /></label>}
            {finishing && <label>Quote page<input type="number" value={form.quotePage} onChange={(event) => setForm({ ...form, quotePage: event.target.value })} /></label>}
            {finishing && <label>Photo<input type="file" accept="image/*" onChange={(event) => setPhoto(event.target.files?.[0] || null)} /></label>}
            {finishing && <label>Photo page<input type="number" value={photoPage} onChange={(event) => setPhotoPage(event.target.value)} /></label>}
            <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          </form>
        )}
        {message ? <p>{message}</p> : null}
      </aside>
    </div>
  );
}
