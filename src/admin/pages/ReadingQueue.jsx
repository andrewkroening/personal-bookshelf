"use client";

import { useState, useEffect } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { reorderBooks, moveBookYear } from '../api/books.js'
import { useBooks } from '../hooks/useBooks.js'
import './ReadingQueue.css'

function SortableQueueItem({ book, index, availableYears, selectedYear, onMoveToTop, onMoveToYear }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: book.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1 : 'auto',
  }

  return (
    <div ref={setNodeRef} style={style} className="queue-item">
      <button
        className="drag-handle"
        title="Drag to reorder"
        {...attributes}
        {...listeners}
      >
        ⠿
      </button>
      <div className="queue-number">{index + 1}</div>
      <div className="queue-content">
        <h3>{book.title}</h3>
        <p className="author">{book.author || 'Unknown'}</p>
        <div className="queue-meta">
          {book.pages && <span>📄 {book.pages.toLocaleString()} pages</span>}
          {book.status && <span className={`status-badge status-${book.status.replace(' ', '-')}`}>
            {book.status}
          </span>}
        </div>
      </div>
      <div className="queue-actions">
        <button
          onClick={() => onMoveToTop(book.id)}
          disabled={index === 0}
          title="Move to top"
        >
          ⏫
        </button>
        <select
          value={selectedYear}
          onChange={(e) => onMoveToYear(book.id, parseInt(e.target.value))}
          title="Move to year"
        >
          {availableYears.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

export default function ReadingQueue() {
  const { books, loading, refetch } = useBooks()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [queue, setQueue] = useState([])

  // Keep a local, optimistic copy of the queue (non-complete books for the year)
  useEffect(() => {
    setQueue(
      books
        .filter(b => b.year === selectedYear && b.status !== 'complete')
        .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999))
    )
  }, [books, selectedYear])

  const sensors = useSensors(
    // small drag distance so button clicks aren't swallowed
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Persist a new queue order. Completed books keep their slots up front so
  // reading orders stay unique and contiguous (1..N) across the whole year.
  const persistOrder = async (newQueue) => {
    const completed = books
      .filter(b => b.year === selectedYear && b.status === 'complete')
      .sort((a, b) => (a.readingOrder || 0) - (b.readingOrder || 0))

    const fullOrderIds = [...completed, ...newQueue].map(b => b.id)

    try {
      await reorderBooks(selectedYear, fullOrderIds)
      refetch()
    } catch (error) {
      console.error('Failed to reorder:', error)
      alert('Failed to reorder books')
      refetch() // revert optimistic state from source of truth
    }
  }

  const handleDragEnd = (event) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = queue.findIndex(b => b.id === active.id)
    const newIndex = queue.findIndex(b => b.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return

    const newQueue = arrayMove(queue, oldIndex, newIndex)
    setQueue(newQueue) // optimistic update
    persistOrder(newQueue)
  }

  const handleMoveToTop = (bookId) => {
    const index = queue.findIndex(b => b.id === bookId)
    if (index <= 0) return
    const newQueue = arrayMove(queue, index, 0)
    setQueue(newQueue) // optimistic update
    persistOrder(newQueue)
  }

  const handleMoveToYear = async (bookId, newYear) => {
    if (newYear === selectedYear) return
    try {
      await moveBookYear(bookId, newYear)
      refetch()
    } catch (error) {
      console.error('Failed to move book:', error)
      alert('Failed to move book')
    }
  }

  if (loading) return <div>Loading...</div>

  const availableYears = Array.from(new Set(
    books
      .filter(b => b.year && b.status !== 'complete')
      .map(b => b.year)
  )).sort()

  if (availableYears.length === 0) {
    return (
      <div className="reading-queue">
        <h1>Reading Queue</h1>
        <p>No active books to organize. All books are complete! 🎉</p>
      </div>
    )
  }

  return (
    <div className="reading-queue">
      <h1>Reading Queue</h1>
      <p className="subtitle">Drag to reorder, or use ⏫ to send a book to the top</p>

      <div className="year-selector">
        <label>Year: </label>
        <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
          {availableYears.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      {queue.length === 0 ? (
        <p>No books for {selectedYear}</p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={queue.map(b => b.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="queue-list">
              {queue.map((book, index) => (
                <SortableQueueItem
                  key={book.id}
                  book={book}
                  index={index}
                  availableYears={availableYears}
                  selectedYear={selectedYear}
                  onMoveToTop={handleMoveToTop}
                  onMoveToYear={handleMoveToYear}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  )
}
