"use client";

import { useState, useCallback, useMemo } from 'react'
import { updateBook } from '../api/books.js'
import { useBooks } from '../hooks/useBooks.js'
import './BookTable.css'

// Default sort: by year, then reading order. Books without a year sort to the bottom.
const sortByYearAndOrder = (a, b) => {
  const yearA = a.year || Infinity
  const yearB = b.year || Infinity
  if (yearA !== yearB) return yearA - yearB
  return (a.readingOrder || 999) - (b.readingOrder || 999)
}

// Columns with the field + value type used for clickable header sorting.
const COLUMNS = [
  { id: 'title', label: 'Title', key: 'title', type: 'string' },
  { id: 'readingOrder', label: 'Reading Order', key: 'readingOrder', type: 'number' },
  { id: 'year', label: 'Year', key: 'year', type: 'number' },
  { id: 'status', label: 'Status', key: 'status', type: 'string' },
  { id: 'dateStarted', label: 'Start Date', key: 'dateStarted', type: 'date' },
  { id: 'dateFinished', label: 'End Date', key: 'dateFinished', type: 'date' },
  { id: 'pages', label: 'Pages', key: 'pages', type: 'number' },
  { id: 'estTime', label: 'Est. Time', key: 'pages', type: 'number' },
]

// Normalize a cell value for comparison; returns null for empty/missing.
const sortValue = (book, key, type) => {
  const raw = book[key]
  if (raw == null || raw === '') return null
  if (type === 'number') {
    const n = Number(raw)
    return Number.isNaN(n) ? null : n
  }
  if (type === 'date') {
    const t = new Date(raw).getTime()
    return Number.isNaN(t) ? null : t
  }
  return String(raw).toLowerCase()
}

export default function BookTable() {
  const { books, loading, refetch } = useBooks()
  const [editingCell, setEditingCell] = useState(null) // { bookId, field }
  const [editValue, setEditValue] = useState('')
  const [sortConfig, setSortConfig] = useState(null) // { id, key, type, direction } | null = default

  // Click a header: asc → desc → back to default. Missing values always sort last.
  const handleSort = (col) => {
    setSortConfig(prev => {
      if (prev?.id !== col.id) return { ...col, direction: 'asc' }
      if (prev.direction === 'asc') return { ...col, direction: 'desc' }
      return null
    })
  }

  const sortedBooks = useMemo(() => {
    if (!sortConfig) return [...books].sort(sortByYearAndOrder)
    const { key, type, direction } = sortConfig
    const dir = direction === 'asc' ? 1 : -1
    return [...books].sort((a, b) => {
      const av = sortValue(a, key, type)
      const bv = sortValue(b, key, type)
      if (av === null && bv === null) return 0
      if (av === null) return 1 // missing values always at the bottom
      if (bv === null) return -1
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })
  }, [books, sortConfig])

  const formatDate = (dateString) => {
    if (!dateString || dateString === 'null' || dateString === 'undefined') return '—'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return '—'
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    } catch (e) {
      console.warn('Failed to format date:', dateString, e)
      return '—'
    }
  }

  const formatDateInput = (dateString) => {
    if (!dateString) return ''
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return ''
      return date.toISOString().split('T')[0] // YYYY-MM-DD format
    } catch (e) {
      return ''
    }
  }

  const calculateEstTime = (pages) => {
    if (!pages) return ''
    const readingPace = 20 // pages per day
    const days = Math.ceil(pages / readingPace)
    if (days === 1) return '1 day'
    if (days < 7) return `${days} days`
    const weeks = Math.floor(days / 7)
    const remainingDays = days % 7
    if (remainingDays === 0) return `${weeks} week${weeks > 1 ? 's' : ''}`
    return `${weeks} week${weeks > 1 ? 's' : ''} ${remainingDays} day${remainingDays > 1 ? 's' : ''}`
  }

  const startEdit = (bookId, field, currentValue) => {
    setEditingCell({ bookId, field })
    if (field === 'dateStarted' || field === 'dateFinished') {
      setEditValue(formatDateInput(currentValue))
    } else {
      setEditValue(currentValue || '')
    }
  }

  const cancelEdit = () => {
    setEditingCell(null)
    setEditValue('')
  }

  const saveEdit = async (bookId, field) => {
    const book = books.find(b => b.id === bookId)
    if (!book) return

    let value = editValue
    // Handle different field types
    if (field === 'year' || field === 'pages' || field === 'readingOrder') {
      value = value === '' || value === null ? null : parseInt(value)
      if (isNaN(value)) value = null
    } else if (field === 'dateStarted' || field === 'dateFinished') {
      value = value === '' ? null : value
    } else if (field === 'title') {
      // Title should not be empty
      if (!value || value.trim() === '') {
        alert('Title cannot be empty')
        return
      }
      value = value.trim()
    } else {
      value = value === '' ? null : value
    }

    try {
      console.log('Updating book:', bookId, field, value)
      const result = await updateBook(bookId, { [field]: value })
      console.log('Update result:', result)
      
      // Clear editing state immediately for better UX
      setEditingCell(null)
      setEditValue('')
      
      // Small delay to ensure backend has committed, then reload
      setTimeout(async () => {
        await refetch()
      }, 300)
    } catch (error) {
      console.error('Failed to update book:', error)
      console.error('Error details:', error.response?.data || error.message)
      alert(`Failed to update book: ${error.response?.data?.detail || error.message}`)
    }
  }

  const handleKeyDown = (e, bookId, field) => {
    if (e.key === 'Enter') {
      saveEdit(bookId, field)
    } else if (e.key === 'Escape') {
      cancelEdit()
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div className="book-table-page">
      <h1>Book Table</h1>
      <p className="subtitle">Click a header to sort • Click any cell to edit • Press Enter to save, Escape to cancel</p>

      <div className="table-container">
        <table className="book-table">
          <thead>
            <tr>
              {COLUMNS.map(col => {
                const active = sortConfig?.id === col.id
                return (
                  <th
                    key={col.id}
                    className={`sortable${active ? ' sorted' : ''}`}
                    onClick={() => handleSort(col)}
                    title={`Sort by ${col.label}`}
                  >
                    {col.label}
                    <span className="sort-arrow">
                      {active ? (sortConfig.direction === 'asc' ? '▲' : '▼') : '⇅'}
                    </span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {sortedBooks.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-state">
                  No books in database
                </td>
              </tr>
            ) : (
              sortedBooks.map(book => (
                <tr key={book.id}>
                  <td className="editable" onClick={() => startEdit(book.id, 'title', book.title)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'title' ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'title')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'title')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      book.title || '—'
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'readingOrder', book.readingOrder)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'readingOrder' ? (
                      <input
                        type="number"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'readingOrder')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'readingOrder')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      book.readingOrder || '—'
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'year', book.year)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'year' ? (
                      <input
                        type="number"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'year')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'year')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      book.year || '—'
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'status', book.status)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'status' ? (
                      <select
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'status')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'status')}
                        autoFocus
                        className="cell-input"
                      >
                        <option value="in progress">In Progress</option>
                        <option value="to do">To Do</option>
                        <option value="queue">Queue</option>
                        <option value="backlog">Backlog</option>
                        <option value="complete">Complete</option>
                      </select>
                    ) : (
                      <span className={`status-badge status-${book.status?.replace(' ', '-') || 'unknown'}`}>
                        {book.status || '—'}
                      </span>
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'dateStarted', book.dateStarted)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'dateStarted' ? (
                      <input
                        type="date"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'dateStarted')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'dateStarted')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      formatDate(book.dateStarted) || '—'
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'dateFinished', book.dateFinished)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'dateFinished' ? (
                      <input
                        type="date"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'dateFinished')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'dateFinished')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      formatDate(book.dateFinished) || '—'
                    )}
                  </td>
                  <td className="editable" onClick={() => startEdit(book.id, 'pages', book.pages)}>
                    {editingCell?.bookId === book.id && editingCell?.field === 'pages' ? (
                      <input
                        type="number"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => saveEdit(book.id, 'pages')}
                        onKeyDown={(e) => handleKeyDown(e, book.id, 'pages')}
                        autoFocus
                        className="cell-input"
                      />
                    ) : (
                      book.pages ? book.pages.toLocaleString() : '—'
                    )}
                  </td>
                  <td className="est-time">
                    {calculateEstTime(book.pages) || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

