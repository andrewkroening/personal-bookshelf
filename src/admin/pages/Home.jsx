"use client";

import { useState } from 'react'
import { updateBook } from '../api/books.js'
import { useBooks } from '../hooks/useBooks.js'
import EditBookModal from '../components/EditBookModal.jsx'
import CompleteBookModal from '../components/CompleteBookModal.jsx'
import './Home.css'

export default function Home() {
  const { books, loading, refetch } = useBooks()
  const [showEditModal, setShowEditModal] = useState(false)
  const [showCompleteModal, setShowCompleteModal] = useState(false)

  // Get current book early so handlers can reference it
  const currentBook = books.find(b => b.status === 'in progress' || b.status === 'reading')

  const handleSaveEdits = async (updates) => {
    if (!currentBook || Object.keys(updates).length === 0) {
      setShowEditModal(false)
      return
    }

    try {
      await updateBook(currentBook.id, updates)
      await refetch()
      setShowEditModal(false)
    } catch (error) {
      console.error('Failed to save edits:', error)
      alert('Failed to save changes. Please try again.')
    }
  }

  const markCompleteAndStartNext = async (additionalUpdates = {}) => {
    if (!currentBook) return

    try {
      const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD format

      // Mark current book as complete with any additional updates
      const currentBookUpdates = {
        ...additionalUpdates,
        status: 'complete',
        dateFinished: today,
      }

      await updateBook(currentBook.id, currentBookUpdates)

      // Find next book in queue for the same year
      const yearBooks = books
        .filter(b => b.year === currentBook.year && b.status !== 'complete')
        .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999))

      const currentReadingOrder = currentBook.readingOrder || 999
      const nextBook = yearBooks.find(b =>
        b.id !== currentBook.id &&
        (b.readingOrder || 999) > currentReadingOrder
      )

      if (nextBook) {
        const nextBookUpdates = {
          status: 'in progress',
          dateStarted: today,
          dateFinished: null,
        }
        await updateBook(nextBook.id, nextBookUpdates)
      }

      await refetch()
      setShowEditModal(false)
      setShowCompleteModal(false)
    } catch (error) {
      console.error('Failed to mark complete and start next:', error)
      alert('Failed to update books. Please try again.')
    }
  }

  const handleEditModalComplete = (updates) => {
    markCompleteAndStartNext(updates)
  }

  const handleQuickComplete = (updates) => {
    markCompleteAndStartNext(updates)
  }

  const formatDate = (dateString) => {
    if (!dateString) return null
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) return null
      return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    } catch (e) {
      return null
    }
  }

  const calculateProjectedEndDate = (startDate, pages, readingPace = 20) => {
    if (!startDate || !pages) return null
    try {
      const start = new Date(startDate)
      if (isNaN(start.getTime())) return null
      const daysNeeded = Math.ceil(pages / readingPace)
      const endDate = new Date(start)
      endDate.setDate(start.getDate() + daysNeeded)
      return endDate
    } catch (e) {
      return null
    }
  }

  if (loading) return <div>Loading...</div>

  if (books.length === 0) {
    return (
      <div className="home">
        <h1>Current Book</h1>
        <p>No books in database yet. Add your first book to get started!</p>
      </div>
    )
  }

  if (!currentBook) {
    return (
      <div className="home">
        <h1>Current Book</h1>
        <p>No book currently in progress.</p>
      </div>
    )
  }

  // Get book number for the year
  const getBookNumber = () => {
    if (!currentBook?.year) return null
    const yearBooks = books
      .filter(b => b.year === currentBook.year)
      .sort((a, b) => (a.readingOrder || 999) - (b.readingOrder || 999))
    const position = yearBooks.findIndex(b => b.id === currentBook.id)
    return position >= 0 ? position + 1 : null
  }

  const startDate = formatDate(currentBook.dateStarted)
  const finishDate = formatDate(currentBook.dateFinished)
  const projectedEndDate = calculateProjectedEndDate(
    currentBook.dateStarted,
    currentBook.pages
  )
  const formattedEndDate = projectedEndDate ? formatDate(projectedEndDate.toISOString()) : null
  const bookNumber = getBookNumber()

  // Calculate reading goal progress
  const currentYear = new Date().getFullYear()
  const yearStart = new Date(currentYear, 0, 1)
  const today = new Date()
  const dayOfYear = Math.floor((today - yearStart) / (1000 * 60 * 60 * 24)) + 1
  const totalDaysInYear = 365
  
  const goalPages = 8000
  const targetPages = Math.round((goalPages / totalDaysInYear) * dayOfYear)
  
  const completedBooksThisYear = books.filter(b => 
    b.status === 'complete' && 
    b.year === currentYear && 
    b.pages
  )
  const pagesRead = completedBooksThisYear.reduce((sum, b) => sum + (b.pages || 0), 0)
  
  const progressPercent = Math.min((pagesRead / goalPages) * 100, 100)
  const targetPercent = Math.min((targetPages / goalPages) * 100, 100)

  return (
    <div className="home">
      <h1>Current Book</h1>
      <div className="current-book">
        {currentBook.coverUrl ? (
          <img src={currentBook.coverUrl} alt={currentBook.title} className="book-cover" />
        ) : (
          <div className="book-cover-placeholder">📚</div>
        )}
        <div className="book-info">
          <h2>{currentBook.title}</h2>
          <p className="author">by {currentBook.author || 'Unknown'}</p>
          
          <div className="detail-grid">
            <div className="detail-card">
              <span className="detail-label">Length</span>
              <span className="detail-value">
                {currentBook.pages ? `${currentBook.pages.toLocaleString()} pages` : '—'}
              </span>
            </div>
            <div className="detail-card">
              <span className="detail-label">Book Number</span>
              <span className="detail-value">
                {bookNumber && currentBook.year ? `#${bookNumber} of ${currentBook.year}` : '—'}
              </span>
            </div>
            <div className="detail-card">
              <span className="detail-label">Started</span>
              <span className="detail-value">{startDate || '—'}</span>
            </div>
            <div className="detail-card">
              <span className="detail-label">{finishDate ? 'Finished' : 'Est. Finish'}</span>
              <span className="detail-value">{finishDate || formattedEndDate || '—'}</span>
            </div>
          </div>
          
          <div className="book-actions">
            <button
              onClick={() => setShowEditModal(true)}
              className="edit-details-btn"
            >
              Edit Details
            </button>
            <button
              onClick={() => setShowCompleteModal(true)}
              className="mark-complete-btn"
            >
              Mark Complete
            </button>
          </div>
        </div>
      </div>

      {showEditModal && (
        <EditBookModal
          book={currentBook}
          onClose={() => setShowEditModal(false)}
          onSave={handleSaveEdits}
          onMarkComplete={handleEditModalComplete}
        />
      )}

      {showCompleteModal && (
        <CompleteBookModal
          book={currentBook}
          onClose={() => setShowCompleteModal(false)}
          onComplete={handleQuickComplete}
        />
      )}

      <div className="goal-progress-card">
        <h3>{currentYear} Reading Goal</h3>
        <div className="goal-stats">
          <div className="stat">
            <span className="stat-label">Pages Read</span>
            <span className="stat-value">{pagesRead.toLocaleString()}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Target (Day {dayOfYear})</span>
            <span className="stat-value">{targetPages.toLocaleString()}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Goal</span>
            <span className="stat-value">{goalPages.toLocaleString()}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Progress</span>
            <span className="stat-value">{progressPercent.toFixed(1)}%</span>
          </div>
        </div>
        <div className="progress-container">
          <div className="progress-bar">
            <div
              className="progress-fill actual"
              style={{ width: `${progressPercent}%` }}
            >
              <span className="progress-fill-label">{pagesRead.toLocaleString()}</span>
            </div>
            <div
              className="target-marker"
              style={{ left: `${targetPercent}%` }}
            >
              <span className="target-marker-label">{targetPages.toLocaleString()}</span>
            </div>
          </div>
          <div className="progress-legend">
            <div className="legend-item">
              <span className="legend-color actual"></span>
              <span>Actual Progress</span>
            </div>
            <div className="legend-item">
              <span className="legend-color target"></span>
              <span>Target (Day {dayOfYear})</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

