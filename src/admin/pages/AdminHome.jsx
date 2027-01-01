"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getRolloverStatus, rolloverYear, updateBook } from "../api/books.js";
import { useBooks } from "../hooks/useBooks.js";
import BookDrawer from "../components/BookDrawer.jsx";
import EditBookModal from "../components/EditBookModal.jsx";
import "./Home.css";
import "./Dashboard.css";

export default function AdminHome() {
  const { books, loading, refetch } = useBooks();
  const searchParams = useSearchParams();
  const [drawer, setDrawer] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const currentYear = new Date().getFullYear();
  const [rolloverPending, setRolloverPending] = useState(0);
  const [rolloverMessage, setRolloverMessage] = useState("");

  useEffect(() => {
    const log = searchParams.get("log");
    const add = searchParams.get("add");
    const start = searchParams.get("start");
    if (log) setDrawer("finish");
    else if (add) setDrawer("add");
    else if (start) setDrawer("start");
  }, [searchParams]);

  useEffect(() => {
    getRolloverStatus(currentYear - 1)
      .then((data) => setRolloverPending(data.pending || 0))
      .catch(() => setRolloverPending(0));
  }, [currentYear]);

  const current = books.find((book) => book.status === "in progress");

  const runRollover = async () => {
    const result = await rolloverYear(currentYear - 1, currentYear);
    setRolloverPending(0);
    setRolloverMessage(result.moved ? `Moved ${result.moved} unfinished books to the top of ${currentYear}.` : "Nothing to move.");
    await refetch();
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="home">
      <div className="home-actions">
        <h1>Home</h1>
        <div>
          <button type="button" className="mark-complete-btn" onClick={() => setDrawer("finish")}>Log a finished book</button>
          <button type="button" className="edit-details-btn" onClick={() => setDrawer("add")}>Add a book</button>
          <button type="button" className="edit-details-btn" onClick={() => setDrawer("start")}>Start a book</button>
        </div>
      </div>

      {rolloverPending > 0 && (
        <section className="dashboard-now">
          <h2>New year rollover</h2>
          <p>{rolloverPending} unfinished {currentYear - 1} books can move to the top of {currentYear}.</p>
          <button type="button" className="dashboard-backup" onClick={runRollover}>Move them to {currentYear}</button>
        </section>
      )}
      {rolloverMessage ? <p>{rolloverMessage}</p> : null}

      {!current ? (
        <p>No book is currently reading.</p>
      ) : (
        <div className="current-book">
          {current.coverUrl ? <img src={current.coverUrl} alt={current.title} className="book-cover" /> : <div className="book-cover-placeholder"> </div>}
          <div className="book-info">
            <h2>{current.title}</h2>
            <p className="author">by {current.author || "Unknown"}</p>
            <div className="book-actions">
              <button type="button" className="edit-details-btn" onClick={() => setShowEdit(true)}>Edit details</button>
              <button type="button" className="mark-complete-btn" onClick={() => setDrawer("finish")}>Log as finished</button>
            </div>
          </div>
        </div>
      )}

      {showEdit && current && (
        <EditBookModal
          book={current}
          onClose={() => setShowEdit(false)}
          onSave={async (updates) => {
            await updateBook(current.id, updates);
            await refetch();
            setShowEdit(false);
          }}
          onMarkComplete={() => {
            setShowEdit(false);
            setDrawer("finish");
          }}
        />
      )}

      {drawer && (
        <BookDrawer
          mode={drawer}
          books={books}
          onClose={() => setDrawer(null)}
          onSaved={refetch}
        />
      )}
    </div>
  );
}
