"use client";

import { useState, useEffect } from 'react'
import './Modal.css'

export default function EditBookModal({ book, onClose, onSave, onMarkComplete }) {
  const [formData, setFormData] = useState({
    author: '',
    coverUrl: '',
    pages: '',
    dateStarted: '',
    rating: '',
    affiliateLink: '',
    review: '',
  })

  useEffect(() => {
    if (book) {
      setFormData({
        author: book.author || '',
        coverUrl: book.coverUrl || '',
        pages: book.pages || '',
        dateStarted: book.dateStarted ? book.dateStarted.split('T')[0] : '',
        rating: book.rating != null ? String(book.rating) : '',
        affiliateLink: book.affiliateLink || '',
        review: book.review || '',
      })
    }
  }, [book])

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const getUpdatedFields = () => {
    const updates = {}
    if (formData.author !== (book.author || '')) updates.author = formData.author || null
    if (formData.coverUrl !== (book.coverUrl || '')) updates.coverUrl = formData.coverUrl || null
    if (String(formData.pages) !== String(book.pages || '')) {
      updates.pages = formData.pages ? parseInt(formData.pages) : null
    }
    const bookDateStarted = book.dateStarted ? book.dateStarted.split('T')[0] : ''
    if (formData.dateStarted !== bookDateStarted) {
      updates.dateStarted = formData.dateStarted || null
    }
    if (String(formData.rating) !== String(book.rating ?? '')) {
      updates.rating = formData.rating !== '' ? parseInt(formData.rating) : null
    }
    if (formData.affiliateLink !== (book.affiliateLink || '')) {
      updates.affiliateLink = formData.affiliateLink || null
    }
    if (formData.review !== (book.review || '')) updates.review = formData.review || null
    return updates
  }

  const handleSave = () => {
    const updates = getUpdatedFields()
    onSave(updates)
  }

  const handleMarkComplete = () => {
    const updates = getUpdatedFields()
    onMarkComplete(updates)
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal">
        <div className="modal-header">
          <h2>Edit Book Details</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <div className="modal-form">
            <div className="form-group">
              <label>Author</label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => handleChange('author', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Cover URL</label>
              <input
                type="text"
                value={formData.coverUrl}
                onChange={(e) => handleChange('coverUrl', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="form-group">
              <label>Affiliate Link</label>
              <input
                type="text"
                value={formData.affiliateLink}
                onChange={(e) => handleChange('affiliateLink', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Pages</label>
                <input
                  type="number"
                  value={formData.pages}
                  onChange={(e) => handleChange('pages', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Date Started</label>
                <input
                  type="date"
                  value={formData.dateStarted}
                  onChange={(e) => handleChange('dateStarted', e.target.value)}
                />
              </div>
            </div>
            <div className="rating-group">
              <label>Rating</label>
              <div className="rating-options">
                {[0, 1, 2, 3, 4, 5, 6].map(n => (
                  <label
                    key={n}
                    className={`rating-option ${formData.rating === String(n) ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={formData.rating === String(n)}
                      onChange={(e) => handleChange('rating', e.target.value)}
                    />
                    {n}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Review</label>
              <textarea
                value={formData.review}
                onChange={(e) => handleChange('review', e.target.value)}
                rows="4"
                placeholder="Your thoughts on the book..."
              />
            </div>
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={handleSave}>
            Save & Close
          </button>
          <button className="btn btn-success" onClick={handleMarkComplete}>
            Mark Complete
          </button>
        </div>
      </div>
    </div>
  )
}
