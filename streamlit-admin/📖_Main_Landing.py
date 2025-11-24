"""Reading List Admin Dashboard - Home Page (Current Book)"""
import streamlit as st
import pandas as pd
import warnings
from datetime import datetime, timedelta
from utils import check_password, get_books, update_book

# Suppress pandas warnings
warnings.filterwarnings('ignore', category=FutureWarning, module='plotly.express._core')

# Page config
st.set_page_config(
    page_title="Reading List Admin",
    page_icon="📚",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Password protection
if check_password():
    st.title("📖 Current Book")
    
    books_df = get_books()
    
    if books_df.empty:
        st.info("No books in database yet. Add your first book to get started!")
        st.page_link("pages/05_➕_Add_Book.py", label="Add Your First Book", icon="➕")
    else:
        # Find current book (status = 'in progress' or 'reading')
        current_books = books_df[books_df["status"].isin(["in progress", "reading"])]
        
        if current_books.empty:
            st.warning("No book currently marked as 'in progress' or 'reading'.")
            st.info("💡 Tip: Go to 'Reading Queue' or 'Manage Books' to start a new book.")
            
            col1, col2 = st.columns(2)
            with col1:
                st.page_link("pages/01_reading_queue.py", label="📅 Go to Reading Queue", icon="📅")
            with col2:
                st.page_link("pages/03_manage_books.py", label="📚 Manage Books", icon="📚")
        else:
            # Get the first current book
            current_book = current_books.iloc[0]
            
            # Display current book info
            col1, col2 = st.columns([1, 2])
            
            with col1:
                if pd.notna(current_book["coverUrl"]):
                    st.image(current_book["coverUrl"], width=200)
                else:
                    st.markdown("📚")
                    st.caption("No cover image")
            
            with col2:
                st.subheader(current_book["title"])
                if pd.notna(current_book["author"]):
                    st.markdown(f"**by** {current_book['author']}")
                
                # Calculate book number this year and estimated finish
                current_year = int(current_book["year"]) if pd.notna(current_book["year"]) else datetime.now().year
                books_this_year = books_df[books_df["year"] == current_year]
                total_books_this_year = len(books_this_year)
                completed_this_year = len(books_this_year[books_this_year["status"] == "complete"])
                book_number = completed_this_year + 1
                
                # Calculate estimated finish date
                pages = int(current_book["pages"]) if pd.notna(current_book["pages"]) else 0
                est_days = int(pages / 20) if pages > 0 else 0
                date_started = current_book["dateStarted"] if pd.notna(current_book["dateStarted"]) else None
                
                if date_started and est_days > 0:
                    if isinstance(date_started, str):
                        date_started = pd.to_datetime(date_started)
                    est_finish = date_started + timedelta(days=est_days)
                else:
                    est_finish = None
                
                # Book metadata
                meta_col1, meta_col2, meta_col3 = st.columns(3)
                with meta_col1:
                    if pd.notna(current_book["pages"]):
                        st.metric("Pages", int(current_book["pages"]))
                with meta_col2:
                    st.metric("Book This Year", f"{book_number} of {total_books_this_year}")

                meta_col4, meta_col5, meta_col6 = st.columns(3)
                with meta_col4:
                    if date_started:
                        start_date = pd.to_datetime(date_started) if isinstance(date_started, str) else date_started
                        st.metric("Started", start_date.strftime("%b %d"))
                    else:
                        st.metric("Started", "Not set")
                with meta_col5:
                    if est_finish:
                        st.metric("Est. Finish", est_finish.strftime("%b %d"))
                    else:
                        st.metric("Est. Finish", "N/A")
            
            # Calculate pages read this year (completed books only)
            completed_books_this_year = books_this_year[books_this_year["status"] == "complete"]
            pages_read_this_year = completed_books_this_year["pages"].sum() if not completed_books_this_year.empty else 0
            pages_goal = 8000
            progress_pct = (pages_read_this_year / pages_goal) if pages_goal > 0 else 0
            
            # # Display metrics
            # prog_col1, prog_col2, prog_col3 = st.columns(3)
            # with prog_col1:
            #     st.metric("Pages Read", f"{int(pages_read_this_year):,}")
            # with prog_col2:
            #     st.metric("Goal", f"{pages_goal:,} pages")
            # with prog_col3:
            #     remaining = pages_goal - pages_read_this_year
            #     st.metric("Remaining", f"{int(remaining):,}" if remaining > 0 else "Goal Met! 🎉")
            
            # Progress bar
            st.markdown("\n")
            st.progress(min(progress_pct, 1.0))
            if progress_pct >= 1.0:
                st.success(f"🎉 You've exceeded your goal by {int(pages_read_this_year - pages_goal):,} pages!")
            else:
                st.caption(f"{progress_pct*100:.1f}% of annual goal completed")
            
            st.markdown("---")
            
            # Quick edit form
            st.subheader("✏️ Update Progress")
            
            with st.form(key="quick_edit_current"):
                
                col_a, col_b = st.columns(2)
                
                with col_a:
                    status = st.selectbox(
                        "Status",
                        ["in progress", "complete", "to do", "queue", "backlog"],
                        index=["in progress", "complete", "to do", "queue", "backlog"].index(current_book["status"])
                    )
                
                with col_b:
                    # Use pills for rating
                    current_rating = int(current_book["rating"]) if pd.notna(current_book["rating"]) else None
                    rating_options = ["Not rated", "1", "2", "3", "4", "5", "6"]
                    default_rating = str(current_rating) if current_rating else "Not rated"
                    
                    st.markdown("**Rating**")
                    rating_selection = st.pills(
                        "rating_pills",
                        options=rating_options,
                        default=default_rating,
                        label_visibility="collapsed"
                    )
                    rating = None if rating_selection == "Not rated" else int(rating_selection)
                
                review = st.text_area(
                    "Review / Notes",
                    value=current_book["review"] if pd.notna(current_book["review"]) else "",
                    height=150
                )
                
                # Cover URL field
                cover_url = st.text_input(
                    "Cover Image URL",
                    value=current_book["coverUrl"] if pd.notna(current_book["coverUrl"]) else "",
                    help="Paste a URL to the book cover image"
                )
                
                col1, col2, col3 = st.columns([1, 1, 2])
                
                with col1:
                    save_button = st.form_submit_button("💾 Save", type="primary", width='stretch')
                
                with col2:
                    complete_button = st.form_submit_button("✅ Mark Complete", width='stretch')
                
                if save_button or complete_button:
                    update_data = {
                        "title": current_book["title"],
                        "author": current_book["author"] if pd.notna(current_book["author"]) else None,
                        "coverUrl": cover_url if cover_url else None,
                        "status": "complete" if complete_button else status,
                        "rating": rating,  # rating is already None if "Not rated" was selected
                        "pages": int(current_book["pages"]) if pd.notna(current_book["pages"]) else None,
                        "year": int(current_book["year"]) if pd.notna(current_book["year"]) else None,
                        "dateStarted": current_book["dateStarted"] if pd.notna(current_book["dateStarted"]) else None,
                        "dateFinished": datetime.now() if complete_button else (current_book["dateFinished"] if pd.notna(current_book["dateFinished"]) else None),
                        "review": review if review else None,
                        "affiliateLink": current_book["affiliateLink"] if pd.notna(current_book["affiliateLink"]) else None,
                        "isPublic": int(current_book["isPublic"])
                    }
                    
                    if update_book(current_book["id"], update_data):
                        if complete_button:
                            # Find and start the next book in reading order
                            year = int(current_book["year"]) if pd.notna(current_book["year"]) else current_year
                            current_reading_order = current_book["readingOrder"] if pd.notna(current_book["readingOrder"]) else None
                            
                            # Get next unread book in the queue for this year
                            year_books = books_df[
                                (books_df["year"] == year) &
                                (books_df["status"].isin(["to do", "queue", "backlog"]))
                            ]
                            
                            if not year_books.empty:
                                # Sort by reading order
                                if "readingOrder" in year_books.columns:
                                    year_books = year_books.sort_values("readingOrder", na_position="last")
                                
                                # Get the next book
                                next_book = year_books.iloc[0]
                                
                                # Start the next book (reset rating and review to None)
                                next_book_data = {
                                    "title": next_book["title"],
                                    "author": next_book["author"] if pd.notna(next_book["author"]) else None,
                                    "coverUrl": next_book["coverUrl"] if pd.notna(next_book["coverUrl"]) else None,
                                    "status": "in progress",
                                    "rating": None,  # Reset rating when starting a new book
                                    "pages": int(next_book["pages"]) if pd.notna(next_book["pages"]) else None,
                                    "year": int(next_book["year"]) if pd.notna(next_book["year"]) else None,
                                    "dateStarted": datetime.now(),
                                    "dateFinished": None,  # Clear finish date
                                    "review": None,  # Reset review when starting a new book
                                    "affiliateLink": next_book["affiliateLink"] if pd.notna(next_book["affiliateLink"]) else None,
                                    "isPublic": int(next_book["isPublic"])
                                }
                                update_book(next_book["id"], next_book_data)
                                st.success(f"🎉 Completed! Now reading: {next_book['title']}")
                            else:
                                st.success("🎉 Book completed! No more books in queue.")
                            
                            st.balloons()
                        else:
                            st.success("✅ Book updated!")
                        st.rerun()
            
            # Show if there are multiple books in progress
            if len(current_books) > 1:
                st.info(f"ℹ️ You have {len(current_books)} books in progress. Showing the first one.")
    
    # Sidebar
    with st.sidebar:
        if st.button("🔒 Logout"):
            st.session_state["password_correct"] = False
            st.rerun()
