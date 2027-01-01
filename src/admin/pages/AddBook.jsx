"use client";

import { useState } from 'react'
import { useNavigate } from '../router.jsx'
import { createBook, getBooks, reorderBooks } from '../api/books.js'
import './AddBook.css'

// Statuses that live in the reading queue (eligible to be "queued next up")
const QUEUE_STATUSES = ['to do', 'queue', 'backlog']

export default function AddBook() {
  const navigate = useNavigate()
  const [queueNext, setQueueNext] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    status: 'to do',
    year: new Date().getFullYear(),
    pages: 0,
    rating: null,
    review: '',
    dateStarted: '',
    dateFinished: '',
  })

  // Place a freshly created book at the front of its year's queue: keep
  // completed + in-progress books up front, then the new book, then the rest.
  // Renumbers the whole year so reading orders stay unique and contiguous.
  const queueBookNextUp = async (year, newId) => {
    const byOrder = (a, b) => (a.readingOrder || 999) - (b.readingOrder || 999)
    const allBooks = await getBooks()
    const yearBooks = allBooks.filter(b => b.year === year)

    const completed = yearBooks.filter(b => b.status === 'complete').sort(byOrder)
    const inProgress = yearBooks.filter(b => b.status === 'in progress').sort(byOrder)
    const newBook = yearBooks.find(b => b.id === newId)
    const others = yearBooks
      .filter(b => b.status !== 'complete' && b.status !== 'in progress' && b.id !== newId)
      .sort(byOrder)

    const fullOrder = [...completed, ...inProgress, newBook, ...others]
      .filter(Boolean)
      .map(b => b.id)
    await reorderBooks(year, fullOrder)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.title) {
      alert('Title is required')
      return
    }

    // Prepare data - only include non-empty dates and review
    const submitData = {
      ...formData,
      dateStarted: formData.dateStarted || null,
      dateFinished: formData.dateFinished || null,
      review: formData.review || null,
    }

    try {
      const result = await createBook(submitData)
      if (queueNext && QUEUE_STATUSES.includes(submitData.status) && result?.id) {
        await queueBookNextUp(submitData.year, result.id)
      }
      navigate('/')
    } catch (error) {
      console.error('Failed to create book:', error)
      alert('Failed to add book')
    }
  }

  const showQueueNext = QUEUE_STATUSES.includes(formData.status)

  return (
    <div className="add-book">
      <h1>Add Book</h1>
      <form onSubmit={handleSubmit} className="book-form">
        <input
          type="text"
          placeholder="Title *"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />
        <input
          type="text"
          placeholder="Author"
          value={formData.author}
          onChange={(e) => setFormData({ ...formData, author: e.target.value })}
        />
        <select
          value={formData.status}
          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
        >
          <option value="in progress">In Progress</option>
          <option value="to do">To Do</option>
          <option value="queue">Queue</option>
          <option value="backlog">Backlog</option>
          <option value="complete">Complete</option>
        </select>
        {showQueueNext && (
          <label className="queue-next-toggle">
            <input
              type="checkbox"
              checked={queueNext}
              onChange={(e) => setQueueNext(e.target.checked)}
            />
            <span>⏫ Queue as next up (move to top of {formData.year} queue)</span>
          </label>
        )}
        <input
          type="number"
          placeholder="Year"
          value={formData.year}
          onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
        />
        <input
          type="number"
          placeholder="Pages"
          value={formData.pages || ''}
          onChange={(e) => setFormData({ ...formData, pages: parseInt(e.target.value) || 0 })}
        />
        <div className="form-row">
          <div className="form-group">
            <label>Rating (0-6)</label>
            <input
              type="number"
              min="0"
              max="6"
              placeholder="Rating"
              value={formData.rating ?? ''}
              onChange={(e) => setFormData({ ...formData, rating: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
            />
          </div>
        </div>
        <textarea
          placeholder="Review (optional)"
          value={formData.review}
          onChange={(e) => setFormData({ ...formData, review: e.target.value })}
          rows="4"
          className="review-textarea"
        />
        <div className="form-row">
          <div className="form-group">
            <label>Date Started</label>
            <input
              type="date"
              value={formData.dateStarted}
              onChange={(e) => setFormData({ ...formData, dateStarted: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Date Finished</label>
            <input
              type="date"
              value={formData.dateFinished}
              onChange={(e) => setFormData({ ...formData, dateFinished: e.target.value })}
            />
          </div>
        </div>
        <button type="submit">Add Book</button>
      </form>
    </div>
  )
}

