# 📚 Personal Bookshelf - Reading List Manager

A local reading list application with a Streamlit admin dashboard for personal reading tracking. All data is stored locally in CSV format for simplicity and privacy.

## 🎯 Features

### Admin Dashboard (Streamlit)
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
- **Local storage** - All data stored in CSV format on your machine

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│     Local CSV File Storage              │
│     (streamlit-admin/data/books.csv)    │
└─────────────────┬───────────────────────┘
                  │
                  │
        ┌─────────▼──────────────┐
        │  Streamlit Admin       │
        │  (Password locked)     │
        │  - Full CRUD           │
        │  - Analytics           │
        │  - CSV Import/Export   │
        └────────────────────────┘
```

## 🚀 Quick Start

### Local Setup

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd personal-bookshelf
   ```

2. Set up the Streamlit admin:
   ```bash
   cd streamlit-admin
   pip install -r requirements.txt
   ```

3. (Optional) Create a password by adding `.streamlit/secrets.toml`:
   ```toml
   password = "your-secure-password"
   ```
   If you skip this step, the default password is `admin123`.

4. Run the application:
   ```bash
   streamlit run 📖_Main_Landing.py
   ```
   Or use the launcher script in the root directory.

## 📁 Project Structure

```
personal-bookshelf/
├── streamlit-admin/           # Admin dashboard
│   ├── 📖_Main_Landing.py    # Home page (Current Book)
│   ├── utils.py              # CSV storage functions
│   ├── data/                 # Local data storage
│   │   └── books.csv         # Your books database (auto-created)
│   ├── pages/                # Multi-page app structure
│   │   ├── 01_📅_Reading_Queue.py
│   │   ├── 02_📊_Analytics.py
│   │   ├── 03_📚_Manage_Books.py
│   │   ├── 04_📋_Kanban_Board.py
│   │   └── 05_➕_Add_Book.py
│   ├── requirements.txt      # Dependencies
│   └── README.md             # Streamlit docs
├── launch-admin-dashboard.command  # macOS launcher
└── README.md                 # This file
```

## 🗄️ Data Storage

All book data is stored in `streamlit-admin/data/books.csv` with the following columns:
- **id** - Unique book identifier
- **title** - Book title
- **author** - Author name
- **coverUrl** - URL to cover image
- **status** - Reading status (in progress, complete, to do, queue, backlog)
- **rating** - Rating (0-6)
- **pages** - Number of pages
- **year** - Reading year
- **dateStarted** - When you started reading
- **dateFinished** - When you finished reading
- **review** - Your review/notes
- **affiliateLink** - Optional affiliate link
- **isPublic** - Public visibility flag
- **readingOrder** - Order within year
- **createdAt** - Creation timestamp
- **updatedAt** - Last update timestamp

### Backup Your Data

Simply copy the `streamlit-admin/data/books.csv` file to back up your entire reading list!

## 🔧 Tech Stack

- **Framework**: Streamlit (Python)
- **Charts**: Plotly
- **Data**: Pandas
- **Storage**: Local CSV file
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
cd streamlit-admin
streamlit run 📖_Main_Landing.py
```

The app will open in your default browser at `http://localhost:8501`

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

- [Streamlit README](./streamlit-admin/README.md) - Admin dashboard details

## 🤝 Contributing

This is a personal project, but feel free to fork and adapt for your own use!

## 📝 License

Creative Commons License - feel free to use this for your own reading list.