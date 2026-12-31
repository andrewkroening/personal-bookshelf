"""Database utilities for the Reading List Admin Dashboard - SQLite storage.

Used by the FastAPI backend (admin-api).
"""

from __future__ import annotations

import logging
import pandas as pd
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional

from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------
# Paths & constants
# ---------------------------------------------------------------------
DATA_DIR = Path(__file__).parent / "data"
CSV_PATH = DATA_DIR / "books.csv"
DB_PATH = DATA_DIR / "books.db"

DATA_DIR.mkdir(parents=True, exist_ok=True)

TABLE_DDL = """
CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    author TEXT,
    cover_url TEXT,
    status TEXT NOT NULL,
    rating INTEGER,
    pages INTEGER,
    year INTEGER,
    date_started TEXT,
    date_finished TEXT,
    review TEXT,
    affiliate_link TEXT,
    is_public INTEGER DEFAULT 1,
    reading_order INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"""

# Module-level engine cache
_db_engine = None


# ---------------------------------------------------------------------
# Initialization helpers
# ---------------------------------------------------------------------
def _create_engine():
    db_url = URL.create("sqlite", database=str(DB_PATH))
    return create_engine(db_url, connect_args={"check_same_thread": False})


def _setup_database():
    engine = _create_engine()
    with engine.begin() as conn:
        conn.execute(text(TABLE_DDL))
    _maybe_migrate_from_csv(engine)
    engine.dispose()


def _maybe_migrate_from_csv(engine):
    """Load existing CSV data into SQLite the first time."""
    if not CSV_PATH.exists():
        return

    try:
        with engine.connect() as conn:
            count = conn.execute(text("SELECT COUNT(*) FROM books")).scalar_one()
            if count and count > 0:
                return

        csv_df = pd.read_csv(CSV_PATH)
        if csv_df.empty:
            return

        csv_df = csv_df.fillna(value=pd.NA)

        insert_stmt = text(
            """
            INSERT INTO books (
                id, title, author, cover_url, status, rating, pages, year,
                date_started, date_finished, review, affiliate_link, is_public,
                reading_order, created_at, updated_at
            )
            VALUES (
                :id, :title, :author, :cover_url, :status, :rating, :pages, :year,
                :date_started, :date_finished, :review, :affiliate_link, :is_public,
                :reading_order, :created_at, :updated_at
            )
            """
        )

        with engine.begin() as conn:
            for _, row in csv_df.iterrows():
                def csv_value(key, transform=None):
                    val = row.get(key)
                    if pd.isna(val):
                        return None
                    return transform(val) if transform else val

                is_public_value = csv_value("isPublic", int)

                conn.execute(
                    insert_stmt,
                    {
                        "id": csv_value("id", int),
                        "title": csv_value("title"),
                        "author": csv_value("author"),
                        "cover_url": csv_value("coverUrl"),
                        "status": csv_value("status") or "to do",
                        "rating": csv_value("rating", int),
                        "pages": csv_value("pages", int),
                        "year": csv_value("year", int),
                        "date_started": _normalize_datetime(csv_value("dateStarted")),
                        "date_finished": _normalize_datetime(csv_value("dateFinished")),
                        "review": csv_value("review"),
                        "affiliate_link": csv_value("affiliateLink"),
                        "is_public": is_public_value if is_public_value is not None else 1,
                        "reading_order": csv_value("readingOrder", int),
                        "created_at": _normalize_datetime(csv_value("createdAt")),
                        "updated_at": _normalize_datetime(csv_value("updatedAt")),
                    },
                )

        logger.info("Migrated existing books.csv data into SQLite")
    except Exception as exc:
        logger.warning("Failed to migrate CSV data: %s", exc)


def get_db_engine():
    """Return a cached SQLAlchemy engine."""
    global _db_engine
    if _db_engine is None:
        _setup_database()
        _db_engine = _create_engine()
    return _db_engine


# ---------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------
def _normalize_datetime(value: Any) -> Optional[str]:
    """Normalize datetime value to ISO format string for database storage."""
    if value is None:
        return None
    if isinstance(value, str) and value.strip() == "":
        return None
    if isinstance(value, float) and pd.isna(value):
        return None
    if isinstance(value, datetime):
        return value.isoformat()
    # Handle string dates (from form inputs like "2025-11-30")
    if isinstance(value, str):
        # If it's already in ISO format (YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS), use it
        if len(value) >= 10 and value[4] == '-' and value[7] == '-':
            # It's a date string, ensure it's in proper format
            try:
                # Parse and reformat to ensure consistency
                parsed = pd.to_datetime(value, errors="coerce")
                if pd.isna(parsed):
                    return None
                # Return in ISO format (YYYY-MM-DD for dates, full ISO for datetimes)
                if len(value) == 10:  # Just date, no time
                    return parsed.strftime("%Y-%m-%d")
                return parsed.isoformat()
            except Exception:
                return value  # Return as-is if parsing fails
        return value
    try:
        parsed = pd.to_datetime(value, errors="coerce")
        if pd.isna(parsed):
            return None
        return parsed.isoformat()
    except Exception:
        return str(value) if value else None


def _clean_value(value: Any) -> Any:
    if isinstance(value, pd.Series):
        value = value.iloc[0]
    if value in ("", None):
        return None
    if isinstance(value, float) and pd.isna(value):
        return None
    return value


def _as_native(value: Any) -> Any:
    if isinstance(value, pd.Timestamp):
        return value.to_pydatetime()
    if isinstance(value, pd.Series):
        return _as_native(value.iloc[0])
    return value


# ---------------------------------------------------------------------
# CRUD operations
# ---------------------------------------------------------------------
def get_books() -> pd.DataFrame:
    """Fetch all books from SQLite."""
    try:
        engine = get_db_engine()
        query = """
            SELECT
                id,
                title,
                author,
                cover_url AS "coverUrl",
                status,
                rating,
                pages,
                year,
                date_started AS "dateStarted",
                date_finished AS "dateFinished",
                review,
                affiliate_link AS "affiliateLink",
                is_public AS "isPublic",
                reading_order AS "readingOrder",
                created_at AS "createdAt",
                updated_at AS "updatedAt"
            FROM books
            ORDER BY date_finished DESC NULLS LAST, created_at DESC
        """
        df = pd.read_sql(query, engine)

        # Convert date columns to datetime, handling NaT properly
        for col in ["dateStarted", "dateFinished", "createdAt", "updatedAt"]:
            if col in df.columns:
                # Convert to datetime, handling empty strings and None
                df[col] = df[col].replace('', None)  # Replace empty strings with None first
                df[col] = pd.to_datetime(df[col], errors="coerce", format='mixed')
                # Replace NaT with None for proper JSON serialization
                df[col] = df[col].where(pd.notna(df[col]), None)

        return df
    except SQLAlchemyError as exc:
        logger.error("Error loading books: %s", exc)
        return pd.DataFrame()


def _next_reading_order(conn, year: Optional[int]) -> Optional[int]:
    if year is None:
        return None
    result = conn.execute(
        text("SELECT COALESCE(MAX(reading_order), 0) FROM books WHERE year = :year"),
        {"year": year},
    )
    max_order = result.scalar_one()
    return int(max_order) + 1 if max_order is not None else 1


def add_book(book_data: Dict[str, Any]) -> tuple[bool, Optional[str], Optional[int]]:
    """Add a new book to the database. Returns (success, error_message, new_id)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            reading_order = _next_reading_order(conn, book_data.get("year"))
            insert_stmt = text(
                """
                INSERT INTO books (
                    title, author, cover_url, status, rating, pages, year,
                    date_started, date_finished, review, affiliate_link,
                    is_public, reading_order, created_at, updated_at
                ) VALUES (
                    :title, :author, :cover_url, :status, :rating, :pages, :year,
                    :date_started, :date_finished, :review, :affiliate_link,
                    :is_public, :reading_order, :created_at, :updated_at
                )
                """
            )
            now = datetime.utcnow().isoformat()
            result = conn.execute(
                insert_stmt,
                {
                    "title": book_data["title"],
                    "author": book_data.get("author"),
                    "cover_url": book_data.get("coverUrl"),
                    "status": book_data["status"],
                    "rating": book_data.get("rating"),
                    "pages": book_data.get("pages"),
                    "year": book_data.get("year"),
                    "date_started": _normalize_datetime(book_data.get("dateStarted")),
                    "date_finished": _normalize_datetime(book_data.get("dateFinished")),
                    "review": book_data.get("review"),
                    "affiliate_link": book_data.get("affiliateLink"),
                    "is_public": book_data.get("isPublic", 1),
                    "reading_order": reading_order,
                    "created_at": now,
                    "updated_at": now,
                },
            )
            new_id = result.lastrowid
        return True, None, int(new_id) if new_id is not None else None
    except SQLAlchemyError as exc:
        return False, str(exc), None


def update_book(book_id: int, book_data: Dict[str, Any]) -> tuple[bool, Optional[str]]:
    """Update an existing book. Returns (success, error_message)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            # Build dynamic update statement based on provided fields
            update_fields = []
            params = {"book_id": int(book_id)}
            
            field_mapping = {
                "title": ("title", None),
                "author": ("author", None),
                "coverUrl": ("cover_url", None),
                "status": ("status", None),
                "rating": ("rating", None),
                "pages": ("pages", None),
                "year": ("year", None),
                "dateStarted": ("date_started", _normalize_datetime),
                "dateFinished": ("date_finished", _normalize_datetime),
                "review": ("review", None),
                "affiliateLink": ("affiliate_link", None),
                "isPublic": ("is_public", None),
                "readingOrder": ("reading_order", None),
            }
            
            logger.debug("Updating book %d with data: %s", book_id, book_data)

            if not isinstance(book_data, dict):
                return False, f"book_data must be a dict, got {type(book_data)}"
            
            for key, value in list(book_data.items()):
                if key not in field_mapping:
                    logger.warning("Unknown field '%s' in update data, skipping", key)
                    continue

                db_field, transform = field_mapping[key]
                update_fields.append(f"{db_field} = :{db_field}")

                if transform:
                    try:
                        params[db_field] = transform(value) if value is not None else None
                    except Exception as transform_err:
                        logger.warning("Transform failed for %s: %s", key, transform_err)
                        params[db_field] = value
                else:
                    # Handle empty strings for text fields - convert to None
                    if value == "" and key in ["title", "author", "review", "affiliateLink", "coverUrl"]:
                        params[db_field] = None
                    else:
                        params[db_field] = value
            
            if not update_fields:
                return False, "No fields to update"
            
            # Always update updated_at
            update_fields.append("updated_at = :updated_at")
            params["updated_at"] = datetime.utcnow().isoformat()
            
            sql = f"UPDATE books SET {', '.join(update_fields)} WHERE id = :book_id"
            logger.debug("Executing SQL: %s with params: %s", sql, params)

            result = conn.execute(text(sql), params)

            if result.rowcount == 0:
                return False, f"No book found with id {book_id} or no changes made"

            logger.debug("Successfully updated book %d", book_id)
        return True, None
    except Exception as exc:
        logger.exception("Error updating book %d", book_id)
        return False, str(exc)


def update_reading_order(book_id: int, new_order: int) -> tuple[bool, Optional[str]]:
    """Update reading order. Returns (success, error_message)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            conn.execute(
                text(
                    """
                    UPDATE books
                    SET reading_order = :order_value,
                        updated_at = :updated_at
                    WHERE id = :book_id
                    """
                ),
                {
                    "order_value": new_order,
                    "updated_at": datetime.utcnow().isoformat(),
                    "book_id": int(book_id),
                },
            )
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc)


def reorder_books_in_year(year: int, book_ids_in_order) -> tuple[bool, Optional[str]]:
    """Reorder books in a year. Returns (success, error_message)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            for idx, book_id in enumerate(book_ids_in_order, start=1):
                conn.execute(
                    text(
                        """
                        UPDATE books
                        SET reading_order = :order_value,
                            updated_at = :updated_at
                        WHERE id = :book_id
                        """
                    ),
                    {
                        "order_value": idx,
                        "updated_at": datetime.utcnow().isoformat(),
                        "book_id": int(book_id),
                    },
                )
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc)


def change_book_year(book_id: int, new_year: int) -> tuple[bool, Optional[str]]:
    """Change book year. Returns (success, error_message)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            new_order = _next_reading_order(conn, new_year)
            conn.execute(
                text(
                    """
                    UPDATE books
                    SET year = :new_year,
                        reading_order = :reading_order,
                        updated_at = :updated_at
                    WHERE id = :book_id
                    """
                ),
                {
                    "new_year": new_year,
                    "reading_order": new_order,
                    "updated_at": datetime.utcnow().isoformat(),
                    "book_id": int(book_id),
                },
            )
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc)


def delete_book(book_id: int) -> tuple[bool, Optional[str]]:
    """Delete a book. Returns (success, error_message)."""
    engine = get_db_engine()
    try:
        with engine.begin() as conn:
            conn.execute(text("DELETE FROM books WHERE id = :book_id"), {"book_id": int(book_id)})
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc)


def export_books_csv() -> tuple[Optional[str], Optional[str]]:
    """Export books as CSV. Returns (csv_string, error_message)."""
    try:
        df = get_books()
        return df.to_csv(index=False), None
    except Exception as exc:
        return None, str(exc)

