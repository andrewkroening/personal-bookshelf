"use client";

import { useMemo, useState } from "react";
import { createBook, updateBook } from "../api/books.js";
import { useBooks } from "../hooks/useBooks.js";
import "./FinishBook.css";

const today = () => new Date().toISOString().slice(0, 10);

export default function StartBook() {
  const { books, loading, refetch } = useBooks();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: "",
    author: "",
    dateStarted: today(),
    pages: "",
    status: "in progress",
  });
  const [message, setMessage] = useState("");

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    const pool = term
      ? books.filter((book) => `${book.title} ${book.author || ""}`.toLowerCase().includes(term))
      : books.filter((book) => book.status !== "complete");
    return pool.slice(0, 20);
  }, [books, query]);

  const choose = (book) => {
    setCreating(false);
    setSelectedId(book.id);
    setForm({
      title: book.title || "",
      author: book.author || "",
      dateStarted: book.dateStarted ? String(book.dateStarted).slice(0, 10) : today(),
      pages: book.pages == null ? "" : String(book.pages),
      status: "in progress",
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setMessage("");
    try {
      const payload = {
        title: form.title,
        author: form.author,
        status: "in progress",
        dateStarted: form.dateStarted || null,
        pages: form.pages === "" ? null : Number(form.pages),
      };
      if (creating || !selectedId) {
        await createBook(payload);
      } else {
        await updateBook(selectedId, payload);
      }
      await refetch();
      setMessage("Started. This book is now in progress.");
    } catch (error) {
      setMessage(error.message || "Could not save");
    }
  };

  if (loading) return <div className="finish-page">Loading...</div>;

  return (
    <div className="finish-page">
      <h1>Start a book</h1>
      <p className="finish-lede">Pick a title already on your lists, set the start date and page count, and mark it in progress.</p>
      <label className="finish-label">
        Search your shelves
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or author" />
      </label>
      <div className="finish-matches">
        {matches.map((book) => (
          <button type="button" key={book.id} className={selectedId === book.id ? "match selected" : "match"} onClick={() => choose(book)}>
            <strong>{book.title}</strong>
            <span>{book.author || "Unknown"} · {book.status}</span>
          </button>
        ))}
        <button type="button" className="match add" onClick={() => { setCreating(true); setSelectedId(null); setForm((prev) => ({ ...prev, title: query })); }}>
          Add a new book
        </button>
      </div>
      {(selectedId || creating) && (
        <form className="finish-form" onSubmit={save}>
          <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></label>
          <label>Author<input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></label>
          <label>Date started<input type="date" value={form.dateStarted} onChange={(e) => setForm({ ...form, dateStarted: e.target.value })} /></label>
          <label>Page count<input type="number" value={form.pages} onChange={(e) => setForm({ ...form, pages: e.target.value })} /></label>
          <button type="submit">Save start</button>
        </form>
      )}
      {message ? <p className="finish-message">{message}</p> : null}
    </div>
  );
}
