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

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo">📚</span>
          <span className="sidebar-wordmark">Bookshelf</span>
        </div>
        <nav className="sidebar-nav">
          <Link to="/" className={isActive('/') ? 'active' : ''}>Home</Link>
          <Link to="/up-next" className={isActive('/up-next') ? 'active' : ''}>Up Next</Link>
          <Link to="/library" className={isActive('/library') ? 'active' : ''}>Library</Link>
          <Link to="/stats" className={isActive('/stats') ? 'active' : ''}>Stats</Link>
          <a href="/" className="public-shelf-link">Public shelf</a>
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
