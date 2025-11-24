"""Reading Queue - Organize and prioritize your reading list"""
import streamlit as st
import pandas as pd
from datetime import datetime, timedelta
from utils import check_password, get_books, update_book, reorder_books_in_year, change_book_year

st.set_page_config(page_title="Reading Queue", page_icon="📅", layout="wide")

if check_password():
    st.title("📅 Reading Queue")
    
    books_df = get_books()
    
    if books_df.empty:
        st.info("No books in database yet.")
    else:
        # Year filter
        available_years = sorted(
            books_df[books_df["year"].notna()]["year"].unique(),
            reverse=True
        ) if not books_df.empty else []
        
        if not available_years:
            st.warning("No books with years assigned yet.")
        else:
            # Default to current calendar year if it exists in the list
            current_calendar_year = datetime.now().year
            year_list = [int(year) for year in available_years]
            if current_calendar_year in year_list:
                default_index = year_list.index(current_calendar_year)
            else:
                default_index = 0
            
            selected_year = st.selectbox(
                "Select Year",
                options=year_list,
                index=default_index
            )
            
            # Filter books by year and non-complete status
            year_books = books_df[
                (books_df["year"] == selected_year) &
                (books_df["status"].isin(["in progress", "to do", "queue", "backlog"]))
            ].copy()
            
            # Calculate total pages for ALL books in this year (including completed)
            all_year_books = books_df[books_df["year"] == selected_year]
            total_pages = all_year_books["pages"].sum() if not all_year_books.empty and "pages" in all_year_books.columns else 0
            pages_goal = 8000
            progress_pct = (total_pages / pages_goal * 100) if pages_goal > 0 else 0
            
            # Calculate remaining pages and estimated days (for unread books only)
            remaining_pages = year_books["pages"].sum() if not year_books.empty and "pages" in year_books.columns else 0
            total_days = int(remaining_pages / 20) if remaining_pages > 0 else 0
            
            # Calculate estimated completion date (only for current year and future)
            from datetime import datetime, timedelta
            current_year = datetime.now().year
            show_completion_date = selected_year >= current_year
            est_completion = None
            if show_completion_date and total_days > 0:
                est_completion = datetime.now() + timedelta(days=total_days)
            
            # Display page tracking metrics
            if show_completion_date:
                col1, col2, col3, col4, col5 = st.columns(5)
            else:
                col1, col2, col3, col4 = st.columns(4)
            
            with col1:
                st.metric("Total Pages", f"{int(total_pages):,}")
            with col2:
                st.metric("Goal Percentage", f"{progress_pct:.0f}%",
                         delta=f"{int(total_pages - pages_goal):,} pages" if total_pages != pages_goal else None)
            with col3:
                st.metric("Books Remaining", len(year_books))
            with col4:
                st.metric("Est. Duration", f"{total_days} days" if total_days > 0 else "Complete!")
            
            if show_completion_date and col5:
                with col5:
                    if est_completion:
                        st.metric("Est. Completion", est_completion.strftime("%b %d, %Y"))
                    else:
                        st.metric("Est. Completion", "N/A")
            
            st.markdown("---")
            
            if year_books.empty:
                st.info(f"No unread books for {selected_year}. All books are complete!")
            else:
                # Sort by reading_order if available
                if "readingOrder" in year_books.columns and year_books["readingOrder"].notna().any():
                    year_books = year_books.sort_values("readingOrder", na_position="last")
                
                st.markdown(f"### 📚 {len(year_books)} Books in {selected_year} Queue")
                st.caption("💡 #Order | ⬆️⬇️ to reorder | 📅 to change year")
                
                # Status badge styling
                status_styles = {
                    "complete": {"bg": "#C8E6C9", "text": "#2E7D32"},
                    "in progress": {"bg": "#FFF9C4", "text": "#F57F17"},
                    "to do": {"bg": "#FFCDD2", "text": "#C62828"},
                    "queue": {"bg": "#E0E0E0", "text": "#424242"},
                    "backlog": {"bg": "#D7CCC8", "text": "#4E342E"}
                }
                default_style = {"bg": "#F5F5F5", "text": "#757575"}
                
                for idx, (_, book) in enumerate(year_books.iterrows()):
                    book_status = book["status"]
                    style = status_styles.get(book_status, default_style)
                    
                    # Calculate estimated days for this book
                    pages = int(book["pages"]) if pd.notna(book["pages"]) else 0
                    est_days = int(pages / 20) if pages > 0 else 0
                    
                    # Get reading order (idx + 1 for display)
                    order_num = idx + 1
                    
                    # Create row with columns
                    cols = st.columns([0.3, 0.3, 0.3, 2.5, 1.0, 0.5, 0.5])
                    
                    with cols[0]:
                        st.markdown(f"**#{order_num}**")
                    
                    with cols[1]:
                        if idx > 0:
                            if st.button("⬆️", key=f"up_{book['id']}", help="Move up"):
                                book_ids = year_books["id"].tolist()
                                book_ids[idx], book_ids[idx - 1] = book_ids[idx - 1], book_ids[idx]
                                if reorder_books_in_year(selected_year, book_ids):
                                    st.rerun()
                    
                    with cols[2]:
                        if idx < len(year_books) - 1:
                            if st.button("⬇️", key=f"down_{book['id']}", help="Move down"):
                                book_ids = year_books["id"].tolist()
                                book_ids[idx], book_ids[idx + 1] = book_ids[idx + 1], book_ids[idx]
                                if reorder_books_in_year(selected_year, book_ids):
                                    st.rerun()
                    
                    with cols[3]:
                        st.markdown(f"**{book['title']}** by {book['author'] if pd.notna(book['author']) else 'Unknown'}")
                        st.caption(f"📄 {pages:,} pages (~{est_days} days)")
                    
                    with cols[4]:
                        # Status badge
                        st.markdown(
                            f"""
                            <div style="
                                background-color: {style['bg']};
                                color: {style['text']};
                                padding: 6px 12px;
                                border-radius: 16px;
                                text-align: center;
                                font-weight: 600;
                                font-size: 0.85em;
                                margin-top: 8px;
                            ">
                                {book_status.upper()}
                            </div>
                            """,
                            unsafe_allow_html=True
                        )
                    
                    with cols[6]:
                        if st.button("📅", key=f"year_{book['id']}", help="Change year"):
                            st.session_state[f"change_year_{book['id']}"] = True
                            st.rerun()
                    
                    # Add divider line between rows
                    st.markdown("---")
                    
                    # Year change dialog (outside the styled card)
                    if st.session_state.get(f"change_year_{book['id']}", False):
                        with st.form(key=f"form_year_{book['id']}"):
                            st.write(f"Move **{book['title']}** to:")
                            new_year = st.selectbox(
                                "Year",
                                options=[y for y in available_years if y != selected_year],
                                key=f"select_year_{book['id']}"
                            )
                            col_a, col_b = st.columns(2)
                            with col_a:
                                if st.form_submit_button("✅ Move", width='stretch'):
                                    if change_book_year(book["id"], new_year):
                                        st.success(f"Moved to {new_year}!")
                                        st.session_state[f"change_year_{book['id']}"] = False
                                        st.rerun()
                            with col_b:
                                if st.form_submit_button("❌ Cancel", width='stretch'):
                                    st.session_state[f"change_year_{book['id']}"] = False
                                    st.rerun()
