"use client";

import { useMemo, useState } from "react";
import { createBook, updateBook, uploadPhoto } from "../api/books.js";
import { useBooks } from "../hooks/useBooks.js";
import "./FinishBook.css";

const today = () => new Date().toISOString().slice(0, 10);

export default function FinishBook() {
  const { books, loading, refetch } = useBooks();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    author: "",
    status: "complete",
    dateFinished: today(),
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

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return books.slice(0, 12);
    return books
      .filter((book) => `${book.title} ${book.author || ""}`.toLowerCase().includes(term))
      .slice(0, 20);
  }, [books, query]);

  const selected = books.find((book) => book.id === selectedId) || null;

  const choose = (book) => {
    setCreating(false);
    setSelectedId(book.id);
    setForm({
      title: book.title || "",
      author: book.author || "",
      status: "complete",
      dateFinished: book.dateFinished ? String(book.dateFinished).slice(0, 10) : today(),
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
      let bookId = selectedId;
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
        dateFinished: form.dateFinished || null,
        rating: form.rating === "" ? null : Number(form.rating),
        review: form.review || null,
        shareReview: form.shareReview,
        quotes,
      };
      if (creating || !bookId) {
        const created = await createBook(payload);
        bookId = created.id;
      } else {
        await updateBook(bookId, payload);
      }
      if (photo && bookId) {
        await uploadPhoto(bookId, photo, photoPage, photo.name);
      }
      await refetch();
      setMessage("Saved. This book is marked finished.");
      setSelectedId(bookId);
      setCreating(false);
      setPhoto(null);
    } catch (error) {
      setMessage(error.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="finish-page">Loading...</div>;

  return (
    <div className="finish-page">
      <h1>Finished a book</h1>
      <p className="finish-lede">Find it on your lists, or add a new title, then save the finish details.</p>

      <label className="finish-label">
        Search your shelves
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or author" />
      </label>

      <div className="finish-matches">
        {matches.map((book) => (
          <button
            type="button"
            key={book.id}
            className={selectedId === book.id ? "match selected" : "match"}
            onClick={() => choose(book)}
          >
            <strong>{book.title}</strong>
            <span>{book.author || "Unknown"} · {book.status}</span>
          </button>
        ))}
        <button
          type="button"
          className="match add"
          onClick={() => {
            setCreating(true);
            setSelectedId(null);
            setForm((prev) => ({ ...prev, title: query, author: "", review: "", rating: "", quoteText: "", quotePage: "" }));
          }}
        >
          Add a new book
        </button>
      </div>

      {(selected || creating) && (
        <form className="finish-form" onSubmit={save}>
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Author<input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></label>
          <label>Status
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="complete">complete</option>
              <option value="in progress">in progress</option>
              <option value="to do">to do</option>
              <option value="queue">queue</option>
              <option value="backlog">backlog</option>
            </select>
          </label>
          <label>Date finished<input type="date" value={form.dateFinished} onChange={(e) => setForm({ ...form, dateFinished: e.target.value })} /></label>
          <fieldset>
            <legend>Rating (0-6, 0 is a real score)</legend>
            <div className="rating-row">
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={form.rating === String(n) ? "rating selected" : "rating"}
                  onClick={() => setForm({ ...form, rating: String(n) })}
                >
                  {n}
                </button>
              ))}
              <button type="button" className="rating" onClick={() => setForm({ ...form, rating: "" })}>Unrated</button>
            </div>
          </fieldset>
          <label>Review<textarea rows="5" value={form.review} onChange={(e) => setForm({ ...form, review: e.target.value })} /></label>
          <label className="toggle">
            <input type="checkbox" checked={form.shareReview} onChange={(e) => setForm({ ...form, shareReview: e.target.checked })} />
            Share review publicly
          </label>
          <label>Quote<textarea rows="3" value={form.quoteText} onChange={(e) => setForm({ ...form, quoteText: e.target.value })} /></label>
          <label>Quote page (optional)<input type="number" value={form.quotePage} onChange={(e) => setForm({ ...form, quotePage: e.target.value })} /></label>
          <label>Photo<input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></label>
          <label>Photo page (optional)<input type="number" value={photoPage} onChange={(e) => setPhotoPage(e.target.value)} /></label>
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save finish"}</button>
        </form>
      )}
      {message ? <p className="finish-message">{message}</p> : null}
    </div>
  );
}
