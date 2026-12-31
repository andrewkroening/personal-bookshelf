# 📚 Personal Bookshelf - Reading List Manager

A local reading list application with a FastAPI + React admin dashboard for personal reading tracking. All data is stored locally in SQLite for simplicity and privacy.

## 🎯 Features

### Admin Dashboard (FastAPI + React)
- **Current Book** landing page - Quick view and edit your current read
- **Reading Queue** - Organize reading order by year with drag-and-drop
- **Kanban Board** - Visual board to manage books by status
- Password-protected interface
- Quick book management (add/edit/delete)
- Analytics dashboard:
  - Total books, completion stats
  - Average ratings
  - Books by year, status, rating
  - Pages read tracking
  - Yearly reading goals
- **Local storage** - All data stored in a local SQLite database (`books.db`)

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│     Local SQLite Database               │
│     (admin-api/data/books.db)     │
└─────────────────┬───────────────────────┘
                  │
                  │
        ┌─────────▼──────────────┐
        │  FastAPI + React       │
        │  (Local only)          │
        │  - Full CRUD           │
        │  - Analytics           │
        │  - CSV export          │
        └────────────────────────┘
```

## 🚀 Quick Start

### Local Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd personal-bookshelf
   ```

2. Set up the admin dashboard:
   ```bash
   # Install backend dependencies
   cd admin-api
   pip install -r requirements.txt
   
   # Install frontend dependencies
   cd ../admin-frontend
   npm install
   ```

3. Run the application:
   ```bash
   # Use the launcher script (recommended)
   ./launch-admin-dashboard.command
   
   # Or manually:
   # Terminal 1: cd admin-api && python3 -m uvicorn main:app --reload
   # Terminal 2: cd admin-frontend && npm run dev
   ```

## 📁 Project Structure

```
personal-bookshelf/
├── admin-api/                 # FastAPI backend
│   ├── main.py               # API routes
│   └── requirements.txt      # Python dependencies
├── admin-frontend/            # React frontend
│   ├── src/                  # React components
│   ├── package.json          # Node dependencies
│   └── vite.config.js        # Vite configuration
├── admin-api/                # FastAPI backend + database
│   ├── db_utils.py           # Database utilities
│   └── data/                 # Local data storage
│       ├── books.db         # Primary SQLite database (auto-created)
│       └── books.csv        # Legacy/export data (optional)
├── launch-admin-dashboard.command  # macOS launcher
└── README.md                 # This file
```

## 🗄️ Data Storage

All book data now lives in a local SQLite database: `admin-api/data/books.db`

### Columns
- `id` – unique book identifier (auto-increment)
- `title`, `author`, `cover_url`
- `status` – `in progress`, `complete`, `to do`, `queue`, `backlog`
- `rating` – 0-6 scale
- `pages`, `year`
- `date_started`, `date_finished`
- `review`, `affiliate_link`
- `is_public` – 1/0 flag
- `reading_order` – position within a year
- `created_at`, `updated_at` – ISO timestamps

> Already have `books.csv` from the previous version? The app imports it automatically the first time the SQLite database is created, so no data is lost.

### Backup Your Data

Copy `admin-api/data/books.db` (and optionally export a CSV from the Manage Books page) to back up your entire reading list.

## 🔧 Tech Stack

- **Backend**: FastAPI (Python)
- **Frontend**: React + Vite
- **Charts**: Recharts (React)
- **Data**: Pandas
- **Storage**: Local SQLite database
- **Hosting**: Runs locally on your machine

## 📊 Analytics Features

- Total books read
- Average rating
- Books by status (in progress, complete, to do, queue, backlog)
- Rating distribution
- Books read by year (with year filtering)
- Pages read this year
- Yearly goal tracking with progress bar
- Completion trends

## 🚢 Running the App

### macOS/Linux
Use the provided launcher:
```bash
./launch-admin-dashboard.command
```

### Manual Start
```bash
   cd admin-api
   python3 -m uvicorn main:app --reload
   ```

   In another terminal:
   ```bash
   cd admin-frontend
   npm run dev
   ```

The app will open in your default browser at `http://localhost:5173`

## 🔐 Security

### Password Protection
- Set your password in `.streamlit/secrets.toml`
- Default password is `admin123` if not configured
- Session-based authentication
- No external access without password

### Data Privacy
- All data stored locally on your machine
- No cloud services required
- No external database connections
- Easy to backup and restore

## 💰 Cost

**Free!** Everything runs locally on your computer. No subscriptions, no cloud services, no ongoing costs.

## 📚 Documentation

- [Quick Start Guide](./QUICK_START.md) - Get started quickly

## 🤝 Contributing

This is a personal project, but feel free to fork and adapt for your own use!

## 📝 License

Creative Commons License - feel free to use this for your own reading list.