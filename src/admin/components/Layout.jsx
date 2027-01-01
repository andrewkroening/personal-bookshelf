"use client";

import { useState, useEffect } from 'react'
import { Link, useLocation } from '../router.jsx'
import './Layout.css'

export default function Layout({ children }) {
  const location = useLocation()
  const [darkMode, setDarkMode] = useState(false)

  useEffect(() => {
    setDarkMode(localStorage.getItem('theme') === 'dark')
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light')
    localStorage.setItem('theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  const isActive = (path) => location.pathname === path

  const downloadBackup = async () => {
    try {
      const response = await fetch('/api/backup/export')
      if (!response.ok) throw new Error('Backup failed')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `bookshelf-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      alert('Could not download backup')
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo">📚</span>
          <span className="sidebar-wordmark">Bookshelf</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className={isActive('/') ? 'active' : ''}>Home</Link>
          <Link to="/finish" className={isActive('/finish') ? 'active' : ''}>Finished a book</Link>
          <Link to="/start" className={isActive('/start') ? 'active' : ''}>Start a book</Link>
          <Link to="/queue" className={isActive('/queue') ? 'active' : ''}>Reading Queue</Link>
          <Link to="/analytics" className={isActive('/analytics') ? 'active' : ''}>Analytics</Link>
          <Link to="/manage" className={isActive('/manage') ? 'active' : ''}>Manage Books</Link>
          <Link to="/kanban" className={isActive('/kanban') ? 'active' : ''}>Kanban Board</Link>
          <Link to="/table" className={isActive('/table') ? 'active' : ''}>Book Table</Link>
          <Link to="/add" className={isActive('/add') ? 'active' : ''}>Add Book</Link>
          <a href="/" className="public-shelf-link">Public shelf</a>
          <button type="button" className="backup-button" onClick={downloadBackup}>
            Download backup
          </button>
        </nav>
        <button
          className={`theme-toggle${darkMode ? ' dark' : ''}`}
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          role="switch"
          aria-checked={darkMode}
        >
          <span className="toggle-icon">☀️</span>
          <span className="toggle-thumb" />
          <span className="toggle-icon">🌙</span>
        </button>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  )
}
