"use client";

import { useState } from 'react'
import { useBooks } from '../hooks/useBooks.js'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import './Analytics.css'

export default function Analytics() {
  const { books, loading } = useBooks()
  const [selectedYear, setSelectedYear] = useState(0) // 0 = All Years

  if (loading) return <div>Loading...</div>

  const currentYear = new Date().getFullYear()
  const availableYears = Array.from(new Set(books.map(b => b.year).filter(Boolean))).sort()

  // Filter books by selected year (0 = all years)
  const filteredBooks = selectedYear === 0
    ? books
    : books.filter(b => b.year === selectedYear)
  const completedBooks = filteredBooks.filter(b => b.status === 'complete')
  const totalBooks = filteredBooks.length
  const totalCompleted = completedBooks.length
  const totalPages = completedBooks.reduce((sum, b) => sum + (b.pages || 0), 0)
  const ratedCompleted = completedBooks.filter(b => b.rating != null)
  const avgRating = ratedCompleted.length > 0
    ? (ratedCompleted.reduce((sum, b) => sum + b.rating, 0) / ratedCompleted.length).toFixed(1)
    : 0

  // Status distribution
  const statusCounts = filteredBooks.reduce((acc, book) => {
    const status = book.status || 'unknown'
    acc[status] = (acc[status] || 0) + 1
    return acc
  }, {})
  const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }))

  // Rating distribution
  const ratingCounts = completedBooks
    .filter(b => b.rating != null)
    .reduce((acc, book) => {
      const rating = book.rating
      acc[rating] = (acc[rating] || 0) + 1
      return acc
    }, {})
  const ratingData = Object.entries(ratingCounts)
    .map(([rating, count]) => ({ rating: `${rating}⭐`, count }))
    .sort((a, b) => parseInt(a.rating) - parseInt(b.rating))

  // Books by year
  const yearData = availableYears.map(year => ({
    year: year.toString(),
    count: books.filter(b => b.year === year && b.status === 'complete').length
  }))

  // Pages read per year (completed books only)
  const pagesPerYear = availableYears.map(year => ({
    year: year.toString(),
    pages: books
      .filter(b => b.year === year && b.status === 'complete')
      .reduce((sum, b) => sum + (b.pages || 0), 0)
  }))

  const COLORS = ['#5b5bd6', '#8b8bf0', '#22c55e', '#f59e0b', '#ec6a9c', '#38bdf8']

  // Match pie slices to the status pill colors from the book table.
  // Reads the live CSS variables so it tracks the current (light/dark) theme.
  const statusColor = (name, index) => {
    const key = (name || '').replace(/\s+/g, '-')
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(`--status-${key}-text`)
      .trim()
    return value || COLORS[index % COLORS.length]
  }

  return (
    <div className="analytics">
      <h1>Analytics</h1>
      
      <div className="year-filter">
        <label>Filter by year: </label>
        <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
          <option value={0}>All Years</option>
          {availableYears.map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Books</h3>
          <p className="stat-value">{totalBooks}</p>
        </div>
        <div className="stat-card">
          <h3>Completed</h3>
          <p className="stat-value">{totalCompleted}</p>
        </div>
        <div className="stat-card">
          <h3>Pages Read</h3>
          <p className="stat-value">{totalPages.toLocaleString()}</p>
        </div>
        <div className="stat-card">
          <h3>Avg Rating</h3>
          <p className="stat-value">{avgRating}⭐</p>
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Books by Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {statusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={statusColor(entry.name, index)} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Rating Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={ratingData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="rating" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#5b5bd6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Books Completed by Year</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={yearData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#22c55e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Pages Read per Year</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={pagesPerYear}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip formatter={(value) => [value.toLocaleString(), 'Pages']} />
              <Bar dataKey="pages" fill="#5b5bd6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
