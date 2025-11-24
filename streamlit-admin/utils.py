"""Shared utilities for the Reading List Admin Dashboard - CSV Storage"""
import streamlit as st
import pandas as pd
import os
from datetime import datetime
from pathlib import Path

# Data file path
DATA_DIR = Path(__file__).parent / "data"
BOOKS_CSV = DATA_DIR / "books.csv"

# Ensure data directory exists
DATA_DIR.mkdir(exist_ok=True)

def _init_books_csv():
    """Initialize the books CSV file if it doesn't exist."""
    if not BOOKS_CSV.exists():
        df = pd.DataFrame(columns=[
            "id", "title", "author", "coverUrl", "status", "rating", "pages", "year",
            "dateStarted", "dateFinished", "review", "affiliateLink", "isPublic",
            "readingOrder", "createdAt", "updatedAt"
        ])
        df.to_csv(BOOKS_CSV, index=False)
    return BOOKS_CSV

def get_books():
    """Fetch all books from CSV file."""
    _init_books_csv()
    
    try:
        df = pd.read_csv(BOOKS_CSV)
        
        # Convert date columns to datetime
        date_cols = ["dateStarted", "dateFinished", "createdAt", "updatedAt"]
        for col in date_cols:
            if col in df.columns:
                df[col] = pd.to_datetime(df[col], errors='coerce')
        
        # Sort by date_finished (most recent first), then created_at
        if not df.empty:
            df = df.sort_values(
                by=["dateFinished", "createdAt"], 
                ascending=[False, False],
                na_position='last'
            )
        
        return df
    except Exception as e:
        st.error(f"Error reading books data: {e}")
        return pd.DataFrame()

def _get_next_id():
    """Get the next available book ID."""
    df = get_books()
    if df.empty or "id" not in df.columns:
        return 1
    return int(df["id"].max()) + 1

def add_book(book_data):
    """Add a new book to the CSV file."""
    try:
        df = get_books()
        
        # Get next ID
        new_id = _get_next_id()
        
        # Get the next reading_order for this year
        year = book_data.get("year")
        if year and not df.empty:
            year_books = df[df["year"] == year]
            if not year_books.empty and "readingOrder" in year_books.columns:
                max_order = year_books["readingOrder"].max()
                reading_order = int(max_order) + 1 if pd.notna(max_order) else 1
            else:
                reading_order = 1
        else:
            reading_order = None
        
        # Create new book record
        new_book = {
            "id": new_id,
            "title": book_data["title"],
            "author": book_data.get("author"),
            "coverUrl": book_data.get("coverUrl"),
            "status": book_data["status"],
            "rating": book_data.get("rating"),
            "pages": book_data.get("pages"),
            "year": book_data.get("year"),
            "dateStarted": book_data.get("dateStarted"),
            "dateFinished": book_data.get("dateFinished"),
            "review": book_data.get("review"),
            "affiliateLink": book_data.get("affiliateLink"),
            "isPublic": book_data.get("isPublic", 1),
            "readingOrder": reading_order,
            "createdAt": datetime.now(),
            "updatedAt": datetime.now()
        }
        
        # Append to dataframe
        df = pd.concat([df, pd.DataFrame([new_book])], ignore_index=True)
        
        # Save to CSV
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error adding book: {e}")
        return False

def _sanitize_value(value):
    """Convert pandas/numpy types to native Python types for CSV compatibility."""
    import numpy as np
    
    if pd.isna(value) or value == "NaN":
        return None
    if isinstance(value, (np.integer, np.int64)):
        return int(value)
    if isinstance(value, (np.floating, np.float64)):
        return float(value)
    if isinstance(value, pd.Timestamp):
        return value.to_pydatetime()
    return value

def update_book(book_id, book_data):
    """Update an existing book."""
    try:
        df = get_books()
        
        if df.empty or book_id not in df["id"].values:
            st.error(f"Book with ID {book_id} not found")
            return False
        
        # Find the book index
        idx = df[df["id"] == book_id].index[0]
        
        # Update fields
        df.at[idx, "title"] = _sanitize_value(book_data["title"])
        df.at[idx, "author"] = _sanitize_value(book_data.get("author"))
        df.at[idx, "coverUrl"] = _sanitize_value(book_data.get("coverUrl"))
        df.at[idx, "status"] = _sanitize_value(book_data["status"])
        df.at[idx, "rating"] = _sanitize_value(book_data.get("rating"))
        df.at[idx, "pages"] = _sanitize_value(book_data.get("pages"))
        df.at[idx, "year"] = _sanitize_value(book_data.get("year"))
        df.at[idx, "dateStarted"] = _sanitize_value(book_data.get("dateStarted"))
        df.at[idx, "dateFinished"] = _sanitize_value(book_data.get("dateFinished"))
        df.at[idx, "review"] = _sanitize_value(book_data.get("review"))
        df.at[idx, "affiliateLink"] = _sanitize_value(book_data.get("affiliateLink"))
        df.at[idx, "isPublic"] = _sanitize_value(book_data.get("isPublic", 1))
        df.at[idx, "updatedAt"] = datetime.now()
        
        # Save to CSV
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error updating book: {e}")
        return False

def update_reading_order(book_id, new_order):
    """Update the reading order for a book."""
    try:
        df = get_books()
        
        if df.empty or book_id not in df["id"].values:
            st.error(f"Book with ID {book_id} not found")
            return False
        
        idx = df[df["id"] == book_id].index[0]
        df.at[idx, "readingOrder"] = new_order
        df.at[idx, "updatedAt"] = datetime.now()
        
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error updating reading order: {e}")
        return False

def reorder_books_in_year(year, book_ids_in_order):
    """Reorder all books for a given year with sequential reading_order values."""
    try:
        df = get_books()
        
        # Update each book with its new sequential order
        for idx, book_id in enumerate(book_ids_in_order, start=1):
            if book_id in df["id"].values:
                book_idx = df[df["id"] == book_id].index[0]
                df.at[book_idx, "readingOrder"] = idx
                df.at[book_idx, "updatedAt"] = datetime.now()
        
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error reordering books: {e}")
        return False

def change_book_year(book_id, new_year):
    """Change a book's year and assign it the next reading_order for that year."""
    try:
        df = get_books()
        
        if df.empty or book_id not in df["id"].values:
            st.error(f"Book with ID {book_id} not found")
            return False
        
        # Get the next reading_order for the new year
        year_books = df[df["year"] == new_year]
        if not year_books.empty and "readingOrder" in year_books.columns:
            max_order = year_books["readingOrder"].max()
            new_reading_order = int(max_order) + 1 if pd.notna(max_order) else 1
        else:
            new_reading_order = 1
        
        # Update the book
        idx = df[df["id"] == book_id].index[0]
        df.at[idx, "year"] = new_year
        df.at[idx, "readingOrder"] = new_reading_order
        df.at[idx, "updatedAt"] = datetime.now()
        
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error changing book year: {e}")
        return False

def delete_book(book_id):
    """Delete a book from the CSV file."""
    try:
        df = get_books()
        
        if df.empty or book_id not in df["id"].values:
            st.error(f"Book with ID {book_id} not found")
            return False
        
        # Remove the book
        df = df[df["id"] != book_id]
        
        # Save to CSV
        df.to_csv(BOOKS_CSV, index=False)
        return True
    except Exception as e:
        st.error(f"Error deleting book: {e}")
        return False

def export_books_csv():
    """Export all books to a downloadable CSV file."""
    try:
        df = get_books()
        return df.to_csv(index=False)
    except Exception as e:
        st.error(f"Error exporting books: {e}")
        return None

def check_password():
    """Returns `True` if the user had the correct password."""
    
    def password_entered():
        """Checks whether a password entered by the user is correct."""
        # Get password from secrets or use default
        correct_password = st.secrets.get("password", "admin123")
        
        if st.session_state["password"] == correct_password:
            st.session_state["password_correct"] = True
            del st.session_state["password"]
        else:
            st.session_state["password_correct"] = False

    if "password_correct" not in st.session_state:
        st.text_input(
            "Password", type="password", on_change=password_entered, key="password"
        )
        st.write("*Please enter your password to access the admin dashboard.*")
        return False
    elif not st.session_state["password_correct"]:
        st.text_input(
            "Password", type="password", on_change=password_entered, key="password"
        )
        st.error("😕 Password incorrect")
        return False
    else:
        return True
