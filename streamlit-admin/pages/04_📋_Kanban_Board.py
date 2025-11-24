"""Kanban Board - Visual board for managing your reading pipeline"""
import streamlit as st
import pandas as pd
from datetime import datetime
from utils import check_password, get_books, update_book

st.set_page_config(page_title="Kanban Board", page_icon="📋", layout="wide")

if check_password():
    st.title("📋 Reading Kanban Board")
    st.caption("Organize books by year • Non-completed books only")
    
    books_df = get_books()
    
    # Filter to only show non-complete books
    active_books = books_df[books_df["status"] != "complete"]
    
    if active_books.empty:
        st.info("No active books. All books are complete! 🎉")
    else:
        # Get current year and forward
        current_year = datetime.now().year
        
        # Get all years from current year forward that have books
        available_years = sorted(
            active_books[active_books["year"].notna()]["year"].unique()
        )
        future_years = [int(y) for y in available_years if y >= current_year]
        
        # Ensure at least current year + 2 more years are shown
        for y in range(current_year, current_year + 3):
            if y not in future_years:
                future_years.append(y)
        future_years = sorted(future_years)
        
        # Limit to 4 columns max for display
        display_years = future_years[:4]
        
        status_styles = {
            "complete": {"bg": "#C8E6C9", "border": "#2E7D32"},
            "in progress": {"bg": "#FFF9C4", "border": "#F9A825"},
            "to do": {"bg": "#FFCDD2", "border": "#E53935"},
            "queue": {"bg": "#E0E0E0", "border": "#757575"},
            "backlog": {"bg": "#D7CCC8", "border": "#6D4C41"}
        }
        default_style = {"bg": "#FFFFFF", "border": "#BDBDBD"}
        
        status_emojis = {
            "complete": "✅",
            "in progress": "📖",
            "to do": "📝",
            "queue": "📋",
            "backlog": "📚"
        }
        
        # Create columns by year
        cols = st.columns(len(display_years))
        
        for idx, year in enumerate(display_years):
            with cols[idx]:
                year_books = active_books[active_books["year"] == year]
                
                # Column header with count
                st.markdown(f"### 📅 {year}")
                st.markdown(f"**{len(year_books)} books**")
                st.markdown("---")
                
                # Sort books by status priority (in progress first)
                status_priority = {"in progress": 0, "to do": 1, "queue": 2, "backlog": 3}
                year_books = year_books.copy()
                year_books["status_priority"] = year_books["status"].map(status_priority)
                year_books = year_books.sort_values("status_priority")
                
                # Display books in this column
                for _, book in year_books.iterrows():
                    book_status = book["status"]
                    style = status_styles.get(book_status, default_style)
                    card_container = st.container()
                    card_container.markdown(
                        f"""
                        <div style="
                            background-color: {style['bg']};
                            border-left: 6px solid {style['border']};
                            padding: 16px 18px;
                            border-radius: 14px;
                            margin-bottom: 18px;
                        ">
                        """,
                        unsafe_allow_html=True,
                    )
                    with card_container.container():
                        # Get status info
                        status_emoji = status_emojis.get(book_status, "📚")
                        
                        # Calculate metadata
                        pages = int(book["pages"]) if pd.notna(book["pages"]) else 0
                        est_days = int(pages / 20) if pages > 0 else 0
                        pages_info = f"📄 {pages:,} pages (~{est_days} days)" if pages > 0 else "No page count"
                        
                        # Book card with colored background and metadata inside
                        st.markdown(
                            f"""
                            <div style="margin-bottom: 6px;">
                                <span style="background-color: rgba(0,0,0,0.08); padding: 3px 8px; border-radius: 4px; font-size: 0.75em;">
                                    {status_emoji} {book_status.title()}
                                </span>
                            </div>
                            """,
                            unsafe_allow_html=True,
                        )
                        st.markdown(f"**{book['title']}**")
                        st.caption(book["author"] if pd.notna(book["author"]) else "Unknown")
                        st.caption(pages_info)
                        
                        # Action buttons inside the card - very compact
                        button_cols = st.columns([1, 1])
                        
                        with button_cols[0]:
                            # Move to previous year
                            prev_year_idx = idx - 1
                            if prev_year_idx >= 0:
                                prev_year = display_years[prev_year_idx]
                                if st.button("⬅️", key=f"prev_{book['id']}", help=f"Move to {prev_year}", width='stretch'):
                                    update_data = {
                                        "title": book["title"],
                                        "author": book["author"] if pd.notna(book["author"]) else None,
                                        "coverUrl": book["coverUrl"] if pd.notna(book["coverUrl"]) else None,
                                        "status": book["status"],
                                        "rating": book["rating"] if pd.notna(book["rating"]) else None,
                                        "pages": int(book["pages"]) if pd.notna(book["pages"]) else None,
                                        "year": prev_year,
                                        "dateStarted": book["dateStarted"] if pd.notna(book["dateStarted"]) else None,
                                        "dateFinished": book["dateFinished"] if pd.notna(book["dateFinished"]) else None,
                                        "review": book["review"] if pd.notna(book["review"]) else None,
                                        "affiliateLink": book["affiliateLink"] if pd.notna(book["affiliateLink"]) else None,
                                        "isPublic": int(book["isPublic"])
                                    }
                                    if update_book(book["id"], update_data):
                                        st.rerun()
                        
                        with button_cols[1]:
                            # Move to next year
                            next_year_idx = idx + 1
                            if next_year_idx < len(display_years):
                                next_year = display_years[next_year_idx]
                                if st.button("➡️", key=f"next_{book['id']}", help=f"Move to {next_year}", width='stretch'):
                                    update_data = {
                                        "title": book["title"],
                                        "author": book["author"] if pd.notna(book["author"]) else None,
                                        "coverUrl": book["coverUrl"] if pd.notna(book["coverUrl"]) else None,
                                        "status": book["status"],
                                        "rating": book["rating"] if pd.notna(book["rating"]) else None,
                                        "pages": int(book["pages"]) if pd.notna(book["pages"]) else None,
                                        "year": next_year,
                                        "dateStarted": book["dateStarted"] if pd.notna(book["dateStarted"]) else None,
                                        "dateFinished": book["dateFinished"] if pd.notna(book["dateFinished"]) else None,
                                        "review": book["review"] if pd.notna(book["review"]) else None,
                                        "affiliateLink": book["affiliateLink"] if pd.notna(book["affiliateLink"]) else None,
                                        "isPublic": int(book["isPublic"])
                                    }
                                    if update_book(book["id"], update_data):
                                        st.rerun()
                        
                        # Close the div
                    card_container.markdown("</div>", unsafe_allow_html=True)
