"""Manage Books - Edit and delete existing books"""
import streamlit as st
import pandas as pd
from datetime import datetime
from utils import check_password, get_books, update_book, delete_book

st.set_page_config(page_title="Manage Books", page_icon="📚", layout="wide")

if check_password():
    st.title("📚 Manage Books")
    
    books_df = get_books()
    
    if books_df.empty:
        st.info("No books in database yet.")
    else:
        # Get available years for dropdown
        available_years = sorted(
            books_df[books_df["year"].notna()]["year"].unique(),
            reverse=True
        ) if not books_df.empty else []
        # Add some future years as options
        current_year = datetime.now().year
        for y in range(current_year, current_year + 3):
            if y not in available_years:
                available_years.insert(0, y)
        available_years = sorted([int(y) for y in available_years], reverse=True)
        
        # Search and filter
        search = st.text_input("🔍 Search books", "")
        
        if search:
            mask = (
                books_df["title"].str.contains(search, case=False, na=False) |
                books_df["author"].str.contains(search, case=False, na=False)
            )
            filtered_df = books_df[mask]
        else:
            filtered_df = books_df
        
        st.write(f"Showing {len(filtered_df)} books")
        
        # Group books by status using tabs instead of expanders
        status_order = ["in progress", "to do", "queue", "backlog", "complete"]
        status_emojis = {
            "in progress": "📖",
            "queue": "📋",
            "to do": "📝",
            "backlog": "📚",
            "complete": "✅"
        }
        
        # Create tabs for each status that has books
        tabs_labels = []
        tabs_data = []
        for status in status_order:
            status_books = filtered_df[filtered_df["status"] == status]
            if not status_books.empty:
                emoji = status_emojis.get(status, "📖")
                tabs_labels.append(f"{emoji} {status.upper()} ({len(status_books)})")
                tabs_data.append(status_books)
        
        if tabs_labels:
            tabs = st.tabs(tabs_labels)
            
            for tab_idx, (tab, status_books) in enumerate(zip(tabs, tabs_data)):
                with tab:
                    # Sort by year descending, then by reading_order
                    sorted_books = status_books.copy()
                    # Fill missing years with 0 for sorting
                    sorted_books['year_sort'] = sorted_books['year'].fillna(0)
                    sorted_books['order_sort'] = sorted_books['readingOrder'].fillna(999999)
                    sorted_books = sorted_books.sort_values(['year_sort', 'order_sort'], ascending=[False, True])
                    
                    for _, book in sorted_books.iterrows():
                        # Build header with better formatting
                        title = book['title']
                        author = book['author'] if pd.notna(book['author']) else "Unknown author"
                        year = str(int(book['year'])) if pd.notna(book['year']) else "No year"
                        
                        # Create header string for expander
                        header = f"{title}  •  {author}  •  {year}"
                        
                        with st.expander(header, expanded=False):
                                col1, col2 = st.columns([3, 1])
                                
                                with col1:
                                    # Edit form
                                    with st.form(key=f"edit_{book['id']}"):
                                        title_input = st.text_input("Title", value=book["title"])
                                        author_input = st.text_input("Author", value=book["author"] if pd.notna(book["author"]) else "")
                                        
                                        col_a, col_b = st.columns(2)
                                        with col_a:
                                            status_select = st.selectbox("Status", 
                                                                ["in progress", "to do", "queue", "backlog", "complete"],
                                                                index=["in progress", "to do", "queue", "backlog", "complete"].index(book["status"]),
                                                                key=f"status_{book['id']}")
                                        with col_b:
                                            book_year = int(book["year"]) if pd.notna(book["year"]) else current_year
                                            year_index = available_years.index(book_year) if book_year in available_years else 0
                                            year_input = st.selectbox("Year", 
                                                              options=available_years,
                                                              index=year_index)
                                        
                                        current_rating = int(book["rating"]) if pd.notna(book["rating"]) else None
                                        rating_options = ["Not rated", "1", "2", "3", "4", "5", "6"]
                                        default_rating = str(current_rating) if current_rating else "Not rated"
                                        
                                        st.markdown("**Rating**")
                                        rating_selection = st.pills(
                                            f"rating_pills_{book['id']}",
                                            options=rating_options,
                                            default=default_rating,
                                            label_visibility="collapsed"
                                        )
                                        rating = None if rating_selection == "Not rated" else int(rating_selection)
                                        
                                        pages_input = st.number_input("Pages", 0, 10000,
                                                              value=int(book["pages"]) if pd.notna(book["pages"]) else 0)
                                        review_input = st.text_area("Review", value=book["review"] if pd.notna(book["review"]) else "")
                                        
                                        is_public = st.checkbox("Public", value=bool(book["isPublic"]))
                                        
                                        if st.form_submit_button("💾 Save Changes"):
                                            update_data = {
                                                "title": title_input,
                                                "author": author_input if author_input else None,
                                                "coverUrl": book["coverUrl"] if pd.notna(book["coverUrl"]) else None,
                                                "status": status_select,
                                                "rating": rating,  # Already None if "Not rated" was selected
                                                "pages": pages_input if pages_input > 0 else None,
                                                "year": year_input,
                                                "dateStarted": book["dateStarted"] if pd.notna(book["dateStarted"]) else None,
                                                "dateFinished": book["dateFinished"] if pd.notna(book["dateFinished"]) else None,
                                                "review": review_input if review_input else None,
                                                "affiliateLink": book["affiliateLink"] if pd.notna(book["affiliateLink"]) else None,
                                                "isPublic": 1 if is_public else 0
                                            }
                                            
                                            if update_book(book["id"], update_data):
                                                st.success("✅ Book updated!")
                                                st.rerun()
                                
                                with col2:
                                    st.write("")
                                    st.write("")
                                    if st.button("🗑️ Delete", key=f"del_{book['id']}", type="secondary"):
                                        if delete_book(book["id"]):
                                            st.success("✅ Book deleted!")
                                            st.rerun()
