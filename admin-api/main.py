"""FastAPI backend for Reading List Admin Dashboard"""
import logging
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import sys
from pathlib import Path

import db_utils

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(title="Reading List Admin API")

# CORS middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Vite default ports
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BookCreate(BaseModel):
    title: str
    author: Optional[str] = None
    coverUrl: Optional[str] = None
    status: str = "to do"
    rating: Optional[int] = None
    pages: Optional[int] = None
    year: Optional[int] = None
    dateStarted: Optional[str] = None
    dateFinished: Optional[str] = None
    review: Optional[str] = None
    affiliateLink: Optional[str] = None
    isPublic: int = 1


class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    coverUrl: Optional[str] = None
    status: Optional[str] = None
    rating: Optional[int] = None
    pages: Optional[int] = None
    year: Optional[int] = None
    dateStarted: Optional[str] = None
    dateFinished: Optional[str] = None
    review: Optional[str] = None
    affiliateLink: Optional[str] = None
    isPublic: Optional[int] = None
    readingOrder: Optional[int] = None


@app.get("/api/books")
async def get_books():
    """Get all books."""
    import pandas as pd
    from datetime import datetime
    
    df = db_utils.get_books()
    books = df.to_dict('records') if not df.empty else []
    
    # Convert pandas types to native Python types for JSON serialization
    for book in books:
        for key, value in book.items():
            # Handle NaN/NaT values
            if pd.isna(value) if hasattr(pd, 'isna') else (value != value):
                book[key] = None
            # Convert pandas Timestamp to ISO string
            elif isinstance(value, pd.Timestamp):
                book[key] = value.isoformat() if pd.notna(value) else None
            # Convert datetime to ISO string
            elif isinstance(value, datetime):
                book[key] = value.isoformat()
            # Handle other pandas types
            elif hasattr(value, 'item'):  # numpy types
                book[key] = value.item()
    return {"books": books}


@app.get("/api/books/{book_id}")
async def get_book(book_id: int):
    """Get a single book by ID."""
    df = db_utils.get_books()
    book = df[df["id"] == book_id]
    if book.empty:
        raise HTTPException(status_code=404, detail="Book not found")
    return book.iloc[0].to_dict()


@app.post("/api/books")
async def create_book(book: BookCreate):
    """Create a new book."""
    book_data = book.dict()
    success, error, new_id = db_utils.add_book(book_data)
    if not success:
        raise HTTPException(status_code=400, detail=error or "Failed to create book")
    return {"success": True, "id": new_id}


@app.put("/api/books/{book_id}")
async def update_book(book_id: int, book: BookUpdate):
    """Update an existing book."""
    # Convert Pydantic model to dict, only including fields that were explicitly set
    try:
        # Use model_dump for Pydantic v2, fallback to dict for v1
        if hasattr(book, 'model_dump'):
            book_data = book.model_dump(exclude_unset=True, exclude_none=False)
        else:
            book_data = book.dict(exclude_unset=True, exclude_none=False)
        
        logger.debug("Received update for book %d: %s", book_id, book_data)
        
        success, error = db_utils.update_book(book_id, book_data)
        if not success:
            logger.warning("Update failed for book %d: %s", book_id, error)
            raise HTTPException(status_code=400, detail=error or "Failed to update book")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Error in update_book endpoint for book %d", book_id)
        raise HTTPException(status_code=500, detail=str(e))


@app.delete("/api/books/{book_id}")
async def delete_book(book_id: int):
    """Delete a book."""
    success, error = db_utils.delete_book(book_id)
    if not success:
        raise HTTPException(status_code=400, detail=error or "Failed to delete book")
    return {"success": True}


@app.post("/api/books/{book_id}/move-year")
async def move_book_year(book_id: int, new_year: int = Query(...)):
    """Move a book to a different year."""
    success, error = db_utils.change_book_year(book_id, new_year)
    if not success:
        raise HTTPException(status_code=400, detail=error or "Failed to move book")
    return {"success": True}


@app.post("/api/books/reorder")
async def reorder_books(year: int = Query(...), book_ids: str = Query(...)):
    """Reorder books within a year. book_ids is a comma-separated string."""
    book_ids_list = [int(id.strip()) for id in book_ids.split(',') if id.strip()]
    success, error = db_utils.reorder_books_in_year(year, book_ids_list)
    if not success:
        raise HTTPException(status_code=400, detail=error or "Failed to reorder books")
    return {"success": True}


@app.get("/api/export/csv")
async def export_csv():
    """Export all books as CSV."""
    csv_data, error = db_utils.export_books_csv()
    if csv_data is None:
        raise HTTPException(status_code=500, detail=error or "Failed to export CSV")
    return {"csv": csv_data}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

