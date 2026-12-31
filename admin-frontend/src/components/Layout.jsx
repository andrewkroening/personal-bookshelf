import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './Layout.css'

export default function Layout({ children }) {
  const location = useLocation()
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark'
  })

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
          <Link to="/queue" className={isActive('/queue') ? 'active' : ''}>Reading Queue</Link>
          <Link to="/analytics" className={isActive('/analytics') ? 'active' : ''}>Analytics</Link>
          <Link to="/manage" className={isActive('/manage') ? 'active' : ''}>Manage Books</Link>
          <Link to="/kanban" className={isActive('/kanban') ? 'active' : ''}>Kanban Board</Link>
          <Link to="/table" className={isActive('/table') ? 'active' : ''}>Book Table</Link>
          <Link to="/add" className={isActive('/add') ? 'active' : ''}>Add Book</Link>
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
