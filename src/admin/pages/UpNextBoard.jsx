"use client";

import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { moveBookYear, reorderBooks, updateBook } from "../api/books.js";
import { useBooks } from "../hooks/useBooks.js";
import "./ReadingQueue.css";

const UPCOMING = ["to do", "queue", "backlog"];

function Row({ book, index, years, onMoveYear, onStatus }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: book.id });
  return (
    <div ref={setNodeRef} className="queue-item" style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}>
      <button type="button" className="drag-handle" {...attributes} {...listeners}>⠿</button>
      <div className="queue-number">{book.readingOrder || index + 1}</div>
      <div className="queue-content">
        <h3>{book.title}</h3>
        <p className="author">{book.author || "Unknown"}</p>
        <div className="queue-meta">
          <span className={`status-badge status-${book.status.replace(" ", "-")}`}>{book.status}</span>
        </div>
      </div>
      <div className="queue-actions">
        <select value={book.status} onChange={(event) => onStatus(book.id, event.target.value)}>
          <option value="to do">to do</option>
          <option value="queue">queue</option>
          <option value="backlog">backlog</option>
        </select>
        <select value={book.year || ""} onChange={(event) => onMoveYear(book.id, Number(event.target.value))}>
          {years.map((year) => <option key={year} value={year}>{year}</option>)}
        </select>
      </div>
    </div>
  );
}

export default function UpNextBoard() {
  const { books, loading, refetch } = useBooks();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [rows, setRows] = useState([]);

  useEffect(() => {
    setRows(
      books
        .filter((book) => book.year === year && UPCOMING.includes(book.status))
        .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999)),
    );
  }, [books, year]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const persist = async (nextRows) => {
    const others = books
      .filter((book) => book.year === year && !UPCOMING.includes(book.status))
      .sort((a, b) => (a.readingOrder || 0) - (b.readingOrder || 0));
    await reorderBooks(year, [...nextRows, ...others].map((book) => book.id));
    await refetch();
  };

  const years = Array.from(new Set([currentYear, ...books.map((book) => book.year).filter(Boolean)])).sort();

  if (loading) return <div>Loading...</div>;

  return (
    <div className="reading-queue">
      <h1>Up Next</h1>
      <p className="subtitle">To do, queue, and backlog in reading order. Drag to reorder.</p>
      <div className="year-selector">
        <label>Year </label>
        <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
          {years.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      {rows.length === 0 ? <p>No upcoming books for {year}.</p> : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={async ({ active, over }) => {
            if (!over || active.id === over.id) return;
            const oldIndex = rows.findIndex((book) => book.id === active.id);
            const newIndex = rows.findIndex((book) => book.id === over.id);
            const next = arrayMove(rows, oldIndex, newIndex);
            setRows(next);
            await persist(next);
          }}
        >
          <SortableContext items={rows.map((book) => book.id)} strategy={verticalListSortingStrategy}>
            <div className="queue-list">
              {rows.map((book, index) => (
                <Row
                  key={book.id}
                  book={book}
                  index={index}
                  years={years}
                  onMoveYear={async (id, nextYear) => { await moveBookYear(id, nextYear); await refetch(); }}
                  onStatus={async (id, status) => { await updateBook(id, { status }); await refetch(); }}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
