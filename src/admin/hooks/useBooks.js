"use client";

import { useState, useEffect, useCallback } from 'react'
import { getBooks } from '../api/books.js'

/**
 * Shared hook for fetching and managing books data.
 * @param {Object} options - Configuration options
 * @param {Function} options.sortFn - Optional custom sort function for books
 * @returns {Object} - { books, loading, error, refetch }
 */
export function useBooks(options = {}) {
  const { sortFn } = options
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchBooks = useCallback(async () => {
    try {
      setError(null)
      const data = await getBooks()
      const sorted = sortFn ? data.sort(sortFn) : data
      setBooks(sorted)
    } catch (err) {
      console.error('Failed to load books:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [sortFn])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  return { books, loading, error, refetch: fetchBooks }
}
