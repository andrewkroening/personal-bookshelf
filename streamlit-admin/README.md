# 📚 Reading List Admin Dashboard

A password-protected Streamlit app for managing your personal reading list. All data is stored locally in CSV format.

## 🎯 Features

- **Current Book View**: Quick access to your currently reading book with progress tracking
- **Reading Queue**: Organize your reading order by year with drag-and-drop
- **Kanban Board**: Visual board view of books by status
- **Analytics Dashboard**: 
  - Books read stats with year filtering
  - Rating distribution
  - Reading trends
  - Pages read tracking
- **Book Management**: Add, edit, delete books
- **CSV Export**: Backup your data anytime
- **Password Protection**: Secure access to your reading data

## 🚀 Quick Start

### Local Setup

1. Install dependencies:
```bash
cd streamlit-admin
pip install -r requirements.txt
```

2. (Optional) Set your password in `.streamlit/secrets.toml`:
```toml
password = "your-secure-password"
```
Default password is `admin123` if not configured.

3. Run the app:
```bash
streamlit run 📖_Main_Landing.py
```

The app will open in your browser at `http://localhost:8501`

## 📁 Data Storage

All your reading data is stored locally in:
```
streamlit-admin/data/books.csv
```

This file is automatically created when you first run the app. 

### Backing Up Your Data

Simply copy the `data/books.csv` file to back up your reading list. You can also use the export feature in the Manage Books page.

### Restoring Data

To restore from a backup, replace `data/books.csv` with your backup file.

## 📊 Page Overview

### 📖 Current Book (Landing Page)
- View your currently reading book
- Quick edit form for status, rating, and review
- Mark as complete and automatically start next book
- Progress bar for yearly reading goal

### 📅 Reading Queue
- Organize books by year
- Drag-and-drop to reorder books within a year
- Color-coded status badges
- Move books between years
- Estimated reading time calculations

### 📊 Analytics
- Filter metrics by year
- Total books and completion stats
- Average rating
- Rating distribution charts
- Books by status pie chart
- Reading trends over time

### 📚 Manage Books
- Search and filter books
- Edit any book details
- Delete books
- Export all data to CSV

### 📋 Kanban Board
- Visual board organized by status columns
- Color-coded status cards
- Drag-and-drop between statuses (visual only)
- Quick book overview

### ➕ Add Book
- Add new books manually
- Comprehensive form with all fields
- Auto-assigns reading order by year

## 🔧 Configuration

### Password

Create `.streamlit/secrets.toml`:
```toml
password = "your-password-here"
```

### Port Configuration

To run on a different port:
```bash
streamlit run 📖_Main_Landing.py --server.port 8502
```

## 🎨 Status Colors

Books are color-coded by status:
- **Green**: Complete
- **Yellow**: In Progress
- **Red**: To Do
- **Grey**: Queue
- **Brown**: Backlog

## 🛠️ Troubleshooting

### Data File Issues

If the CSV file gets corrupted:
1. Check `streamlit-admin/data/books.csv` exists
2. Verify CSV format (should have proper headers)
3. Delete the file and re-import from backup

### Password Issues

If you're locked out:
1. Delete `.streamlit/secrets.toml`
2. Restart the app (default password is `admin123`)
3. Create a new secrets file with your preferred password

## 📦 Dependencies

- `streamlit>=1.31.0` - Web framework
- `pandas>=2.2.0` - Data manipulation
- `plotly>=5.18.0` - Interactive charts

## 💡 Tips

1. **Backup Regularly**: Copy your `data/books.csv` file periodically
2. **Use Reading Order**: Organize books by year and reading order for better queue management
3. **Add Cover URLs**: Book covers make the interface more enjoyable
4. **Track Pages**: Page tracking enables better analytics and goal setting
5. **Use Tags/Series**: Add series information to group related books

## 🔒 Privacy

All data stays on your local machine. No external services, no cloud sync, no tracking.

---

Built with Streamlit ❤️
