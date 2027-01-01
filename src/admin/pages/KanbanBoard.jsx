"use client";

import { useState, useEffect } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  pointerWithin,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { moveBookYear } from '../api/books.js'
import { useBooks } from '../hooks/useBooks.js'
import './KanbanBoard.css'

const STATUS_EMOJIS = {
  'complete': '✅',
  'in progress': '📖',
  'to do': '📝',
  'queue': '📋',
  'backlog': '📚',
}

const statusSlug = (status) => status?.toLowerCase().replace(' ', '-') || 'default'

function CardBody({ book }) {
  const pages = book.pages || 0
  const estDays = Math.floor(pages / 20)
  return (
    <>
      <span className="status-pill">
        {STATUS_EMOJIS[book.status] || '📚'} {book.status?.toUpperCase() || 'UNKNOWN'}
      </span>
      <h4>{book.title}</h4>
      <p className="author">{book.author || 'Unknown'}</p>
      <p className="meta">
        {pages > 0 ? `📄 ${pages.toLocaleString()} pages (~${estDays} days)` : 'No page count'}
      </p>
    </>
  )
}

function cardStyle(book, extra = {}) {
  return {
    borderLeftColor: book.status ? `var(--status-${statusSlug(book.status)}-text)` : 'var(--border)',
    ...extra,
  }
}

function KanbanCard({ book }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: book.id })
  const style = cardStyle(book, {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  })
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="kanban-card"
      {...attributes}
      {...listeners}
    >
      <CardBody book={book} />
    </div>
  )
}

function KanbanColumn({ year, books }) {
  const { setNodeRef, isOver } = useDroppable({ id: `year-${year}` })
  return (
    <div ref={setNodeRef} className={`kanban-column${isOver ? ' drag-over' : ''}`}>
      <h3>📅 {year}</h3>
      <p className="book-count">{books.length} books</p>
      <div className="kanban-cards">
        {books.map(book => (
          <KanbanCard key={book.id} book={book} />
        ))}
      </div>
    </div>
  )
}

export default function KanbanBoard() {
  const { books, loading, refetch } = useBooks()
  const [localBooks, setLocalBooks] = useState([])
  const [activeId, setActiveId] = useState(null)

  // Local, optimistic copy so a dropped card moves columns instantly
  useEffect(() => {
    setLocalBooks(books)
  }, [books])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  )

  const handleDragStart = ({ active }) => setActiveId(active.id)

  const handleDragEnd = async ({ active, over }) => {
    setActiveId(null)
    if (!over) return

    const targetYear = parseInt(String(over.id).replace('year-', ''))
    const book = localBooks.find(b => b.id === active.id)
    if (!book || Number.isNaN(targetYear) || book.year === targetYear) return

    // optimistic update
    setLocalBooks(prev => prev.map(b => (b.id === book.id ? { ...b, year: targetYear } : b)))

    try {
      await moveBookYear(book.id, targetYear)
      refetch()
    } catch (error) {
      console.error('Failed to move book:', error)
      alert('Failed to move book')
      refetch() // revert from source of truth
    }
  }

  if (loading) return <div>Loading...</div>

  const activeBooks = localBooks.filter(b => b.status !== 'complete')
  const currentYear = new Date().getFullYear()

  // Get years from current year forward
  const years = Array.from(new Set(
    activeBooks
      .filter(b => b.year && b.year >= currentYear)
      .map(b => b.year)
  )).sort()

  // Ensure at least current year + 2 more
  const displayYears = []
  for (let y = currentYear; y < currentYear + 3; y++) {
    if (!displayYears.includes(y)) displayYears.push(y)
  }
  displayYears.push(...years.filter(y => !displayYears.includes(y)))
  displayYears.sort()
  const finalYears = displayYears.slice(0, 4)

  const booksForYear = (year) => activeBooks
    .filter(b => b.year === year)
    .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999))

  const activeBook = activeId != null ? localBooks.find(b => b.id === activeId) : null

  return (
    <div className="kanban">
      <h1>Kanban Board</h1>
      <p className="subtitle">Drag a book to another year • Non-completed books only</p>

      {activeBooks.length === 0 ? (
        <p>No active books. All books are complete! 🎉</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="kanban-columns">
            {finalYears.map(year => (
              <KanbanColumn key={year} year={year} books={booksForYear(year)} />
            ))}
          </div>
          <DragOverlay>
            {activeBook ? (
              <div className="kanban-card dragging" style={cardStyle(activeBook)}>
                <CardBody book={activeBook} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  )
}
