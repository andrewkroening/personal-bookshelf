# 🚀 Quick Start Guide

## Get Your Reading List Running in 3 Steps

### Step 1: Install Dependencies
```bash
cd streamlit-admin
pip install -r requirements.txt
```

### Step 2: Run the App
```bash
streamlit run 📖_Main_Landing.py
```

Or double-click: `launch-admin-dashboard.command` (macOS)

### Step 3: Login
- Default password: `admin123`
- Change it by creating `.streamlit/secrets.toml`:
  ```toml
  password = "your-password"
  ```

## 🎯 Your Data

All books are stored in:
```
streamlit-admin/data/books.csv
```

**Backup this file regularly!**

## 📚 Import Existing Books

1. Go to "📥 Import CSV" page in the app
2. Upload your ClickUp export or CSV file
3. Done!

## ✅ What's Different Now?

- ✅ No Supabase required
- ✅ No database setup needed
- ✅ All data stored locally
- ✅ Works completely offline
- ✅ Free forever

## 🆘 Need Help?

- Full docs: `README.md`
- Migration details: `MIGRATION_COMPLETE.md`
- Streamlit docs: `streamlit-admin/README.md`

---

**That's it! You're ready to track your reading.** 📖✨

