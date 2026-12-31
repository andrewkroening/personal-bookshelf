# 🚀 Quick Start Guide

## Get Your Reading List Running in 3 Steps

### Step 1: Install Python Dependencies
```bash
cd admin-api
pip install -r requirements.txt
```

### Step 2: Install Frontend Dependencies
```bash
cd ../admin-frontend
npm install
```

### Step 3: Run the App
Double-click: `launch-admin-dashboard.command` (macOS)

Or manually:
```bash
# Terminal 1: Start API
cd admin-api
python3 -m uvicorn main:app --reload

# Terminal 2: Start Frontend
cd admin-frontend
npm run dev
```

The app will open at `http://localhost:5173`

## 🎯 Your Data

All books are stored in a local SQLite database:
```
admin-api/data/books.db
```

Already have `books.csv` from the previous version? Leave it in `admin-api/data/` and the app will import it automatically the first time the database is created.

**Back up by copying `books.db` (and optionally exporting a CSV from the Manage Books page).**

## ✅ What's Different Now?

- ✅ FastAPI + React (no bun/Node.js runtime issues)
- ✅ No database setup needed
- ✅ All data stored locally
- ✅ Works completely offline
- ✅ Free forever
- ✅ Modern, snappy UI

## 🆘 Need Help?

- Full docs: `README.md`
- Admin API docs: `admin-api/README.md` (if created)

---

**That's it! You're ready to track your reading.** 📖✨
