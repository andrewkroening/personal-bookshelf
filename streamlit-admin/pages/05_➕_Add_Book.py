"""Add Book - Add a new book to your reading list"""
import streamlit as st
from datetime import datetime
from utils import check_password, add_book

st.set_page_config(page_title="Add Book", page_icon="➕", layout="wide")

if check_password():
    st.title("➕ Add New Book")
    
    # Generate year options (current year + 2 future years + past years if books exist)
    current_year = datetime.now().year
    year_options = list(range(current_year + 2, current_year - 20, -1))  # Current + 2 future, back 20 years
    
    with st.form("add_book_form"):
        title = st.text_input("Title *", "")
        author = st.text_input("Author", "")
        cover_url = st.text_input("Cover Image URL", "", help="Paste a URL to the book cover image")
        
        col1, col2 = st.columns(2)
        with col1:
            status = st.selectbox("Status", ["in progress", "to do", "queue", "backlog", "complete"])
        with col2:
            year = st.selectbox("Year", options=year_options, index=2)  # Index 2 is current year
        
        st.markdown("**Rating**")
        rating_options = ["Not rated", "1", "2", "3", "4", "5", "6"]
        rating_selection = st.pills(
            "rating_pills_add",
            options=rating_options,
            default="Not rated",
            label_visibility="collapsed"
        )
        rating = None if rating_selection == "Not rated" else int(rating_selection)
        
        pages = st.number_input("Pages", 0, 10000, value=0)
        review = st.text_area("Review", "")
        affiliate_link = st.text_input("Affiliate Link", "")
        
        is_public = st.checkbox("Make Public", value=True)
        
        submitted = st.form_submit_button("➕ Add Book")
        
        if submitted:
            if not title:
                st.error("Title is required!")
            else:
                book_data = {
                    "title": title,
                    "author": author if author else None,
                    "coverUrl": cover_url if cover_url else None,
                    "status": status,
                    "rating": rating,  # Already None if "Not rated" was selected
                    "pages": pages if pages > 0 else None,
                    "year": year,
                    "dateStarted": None,
                    "dateFinished": None,
                    "review": review if review else None,
                    "affiliateLink": affiliate_link if affiliate_link else None,
                    "isPublic": 1 if is_public else 0
                }
                
                if add_book(book_data):
                    st.success("✅ Book added successfully!")
                    st.balloons()
                else:
                    st.error("Failed to add book")
