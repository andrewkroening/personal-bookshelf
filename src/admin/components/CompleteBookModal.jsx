"use client";

import { useState } from 'react'
import './Modal.css'

export default function CompleteBookModal({ book, onClose, onComplete }) {
  const [formData, setFormData] = useState({
    rating: book?.rating != null ? String(book.rating) : '',
    review: book?.review || '',
  })

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleComplete = () => {
    const updates = {
      rating: formData.rating !== '' ? parseInt(formData.rating) : null,
      review: formData.review || null,
    }
    onComplete(updates)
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
          <h2>Complete Book</h2>
          <button className="modal-close" onClick={onClose}>&times;</button>
        </div>
        <div className="modal-body">
          <p style={{ marginBottom: '16px', color: '#666' }}>
            Add your rating and review for <strong>{book?.title}</strong>
          </p>
          <div className="modal-form">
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
                      name="complete-rating"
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
          <button className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-success" onClick={handleComplete}>
            Complete Book
          </button>
        </div>
      </div>
    </div>
  )
}
