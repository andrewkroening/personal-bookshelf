# Admin API

FastAPI backend for the Reading List Admin Dashboard.

## Setup

```bash
pip install -r requirements.txt
```

## Run

```bash
python3 -m uvicorn main:app --reload
```

API will be available at `http://localhost:8000`

## API Endpoints

- `GET /api/books` - Get all books
- `GET /api/books/{id}` - Get a single book
- `POST /api/books` - Create a new book
- `PUT /api/books/{id}` - Update a book
- `DELETE /api/books/{id}` - Delete a book
- `POST /api/books/{id}/move-year?new_year={year}` - Move book to different year
- `POST /api/books/reorder?year={year}&book_ids={ids}` - Reorder books
- `GET /api/export/csv` - Export books as CSV

## Data

Uses `db_utils.py` in this directory for database operations. Data is stored in `data/books.db`.

