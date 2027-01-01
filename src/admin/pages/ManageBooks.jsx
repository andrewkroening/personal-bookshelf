"use client";

import { useState, useEffect, useMemo } from 'react'
import { updateBook, deleteBook, exportCSV } from '../api/books.js'
import { useBooks } from '../hooks/useBooks.js'
import { useNavigate } from '../router.jsx'
import './ManageBooks.css'

// Sortable columns with the field + value type. Actions has no data and isn't sortable.
const COLUMNS = [
  { id: 'title', label: 'Title', key: 'title', type: 'string' },
  { id: 'author', label: 'Author', key: 'author', type: 'string' },
  { id: 'status', label: 'Status', key: 'status', type: 'string' },
  { id: 'year', label: 'Year', key: 'year', type: 'number' },
  { id: 'pages', label: 'Pages', key: 'pages', type: 'number' },
  { id: 'rating', label: 'Rating', key: 'rating', type: 'number' },
  { id: 'review', label: 'Review', key: 'review', type: 'string' },
]

// Normalize a cell value for comparison; returns null for empty/missing.
const sortValue = (book, key, type) => {
  const raw = book[key]
  if (raw == null || raw === '') return null
  if (type === 'number') {
    const n = Number(raw)
    return Number.isNaN(n) ? null : n
  }
  return String(raw).toLowerCase()
}

export default function ManageBooks() {
  const { books, loading, refetch } = useBooks()
  const [filteredBooks, setFilteredBooks] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [sortConfig, setSortConfig] = useState(null) // { id, key, type, direction } | null
  const navigate = useNavigate()

  // Click a header: asc → desc → back to unsorted. Missing values always sort last.
  const handleSort = (col) => {
    setSortConfig(prev => {
      if (prev?.id !== col.id) return { ...col, direction: 'asc' }
      if (prev.direction === 'asc') return { ...col, direction: 'desc' }
      return null
    })
  }

  const sortedBooks = useMemo(() => {
    if (!sortConfig) return filteredBooks
    const { key, type, direction } = sortConfig
    const dir = direction === 'asc' ? 1 : -1
    return [...filteredBooks].sort((a, b) => {
      const av = sortValue(a, key, type)
      const bv = sortValue(b, key, type)
      if (av === null && bv === null) return 0
      if (av === null) return 1 // missing values always at the bottom
      if (bv === null) return -1
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })
  }, [filteredBooks, sortConfig])

  useEffect(() => {
    filterBooks()
  }, [books, searchTerm, statusFilter])

  const filterBooks = () => {
    let filtered = books

    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(b =>
        b.title?.toLowerCase().includes(term) ||
        b.author?.toLowerCase().includes(term)
      )
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(b => b.status === statusFilter)
    }

    setFilteredBooks(filtered)
  }

  const handleEdit = (book) => {
    setEditingId(book.id)
    setEditForm({
      title: book.title || '',
      author: book.author || '',
      status: book.status || 'to do',
      year: book.year || new Date().getFullYear(),
      pages: book.pages || 0,
      rating: book.rating ?? null,
      review: book.review || '',
      shareReview: Boolean(book.shareReview),
    })
  }

  const handleSave = async (bookId) => {
    if (!editForm.title) {
      alert('Title is required')
      return
    }

    try {
      await updateBook(bookId, editForm)
      setEditingId(null)
      refetch()
    } catch (error) {
      console.error('Failed to update book:', error)
      alert('Failed to update book')
    }
  }

  const handleDelete = async (bookId) => {
    if (!confirm('Are you sure you want to delete this book?')) return

    try {
      await deleteBook(bookId)
      refetch()
    } catch (error) {
      console.error('Failed to delete book:', error)
      alert('Failed to delete book')
    }
  }

  const handleExport = async () => {
    try {
      const csv = await exportCSV()
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `books-export-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to export:', error)
      alert('Failed to export CSV')
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div className="manage-books">
      <div className="manage-header">
        <h1>Manage Books</h1>
        <div className="header-actions">
          <button onClick={() => navigate('/add')} className="btn-primary">
            ➕ Add Book
          </button>
          <button onClick={handleExport} className="btn-secondary">
            📥 Export CSV
          </button>
          <button
            onClick={async () => {
              const response = await fetch('/api/backup/export')
              if (!response.ok) {
                alert('Could not download backup')
                return
              }
              const blob = await response.blob()
              const url = window.URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = `bookshelf-backup-${new Date().toISOString().slice(0, 10)}.json`
              document.body.appendChild(link)
              link.click()
              document.body.removeChild(link)
              window.URL.revokeObjectURL(url)
            }}
            className="btn-secondary"
          >
            Download backup
          </button>
        </div>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search by title or author..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="status-filter"
        >
          <option value="all">All Status</option>
          <option value="in progress">In Progress</option>
          <option value="to do">To Do</option>
          <option value="queue">Queue</option>
          <option value="backlog">Backlog</option>
          <option value="complete">Complete</option>
        </select>
      </div>

      <div className="books-table-container">
        <table className="books-table">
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
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedBooks.length === 0 ? (
              <tr>
                <td colSpan="8" className="empty-state">
                  No books found
                </td>
              </tr>
            ) : (
              sortedBooks.map(book => (
                <tr key={book.id}>
                  {editingId === book.id ? (
                    <>
                      <td>
                        <input
                          type="text"
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          className="edit-input"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={editForm.author}
                          onChange={(e) => setEditForm({ ...editForm, author: e.target.value })}
                          className="edit-input"
                        />
                      </td>
                      <td>
                        <select
                          value={editForm.status}
                          onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                          className="edit-select"
                        >
                          <option value="in progress">In Progress</option>
                          <option value="to do">To Do</option>
                          <option value="queue">Queue</option>
                          <option value="backlog">Backlog</option>
                          <option value="complete">Complete</option>
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          value={editForm.year}
                          onChange={(e) => setEditForm({ ...editForm, year: parseInt(e.target.value) })}
                          className="edit-input"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          value={editForm.pages}
                          onChange={(e) => setEditForm({ ...editForm, pages: parseInt(e.target.value) || 0 })}
                          className="edit-input"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          max="6"
                          value={editForm.rating ?? ''}
                          onChange={(e) => setEditForm({ ...editForm, rating: e.target.value === '' ? null : parseInt(e.target.value, 10) })}
                          className="edit-input"
                        />
                      </td>
                      <td>
                        <textarea
                          value={editForm.review || ''}
                          onChange={(e) => setEditForm({ ...editForm, review: e.target.value })}
                          className="edit-textarea"
                          rows="3"
                          placeholder="Add review..."
                        />
                        <label className="share-review-toggle">
                          <input
                            type="checkbox"
                            checked={Boolean(editForm.shareReview)}
                            onChange={(e) => setEditForm({ ...editForm, shareReview: e.target.checked })}
                          />
                          Share review publicly
                        </label>
                      </td>
                      <td>
                        <button onClick={() => handleSave(book.id)} className="btn-save">💾</button>
                        <button onClick={() => setEditingId(null)} className="btn-cancel">❌</button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td>{book.title}</td>
                      <td>{book.author || '—'}</td>
                      <td>
                        <span className={`status-badge status-${book.status?.replace(' ', '-') || 'unknown'}`}>
                          {book.status || '—'}
                        </span>
                      </td>
                      <td>{book.year || '—'}</td>
                      <td>{book.pages ? book.pages.toLocaleString() : '—'}</td>
                      <td>{book.rating == null ? '—' : `${book.rating} / 6`}</td>
                      <td className="review-cell">
                        {book.review ? (
                          <span title={book.review}>{book.review.length > 50 ? book.review.substring(0, 50) + '...' : book.review}</span>
                        ) : '—'}
                      </td>
                      <td>
                        <button onClick={() => handleEdit(book)} className="btn-edit">✏️</button>
                        <button onClick={() => handleDelete(book.id)} className="btn-delete">🗑️</button>
                      </td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        Showing {filteredBooks.length} of {books.length} books
      </div>
    </div>
  )
}
