"""Analytics Dashboard - View reading statistics and trends"""
import streamlit as st
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from datetime import datetime
from utils import check_password, get_books

st.set_page_config(page_title="Analytics", page_icon="📊", layout="wide")

if check_password():
    # Header and year filter
    col_header, col_filter = st.columns([3, 1])
    with col_header:
        st.title("📊 Analytics")
    with col_filter:
        books_df = get_books()
        available_years = sorted(books_df[books_df["year"].notna()]["year"].unique(), reverse=True) if not books_df.empty else []
        year_options = ["All Years"] + [int(year) for year in available_years]
        
        # Default to current calendar year if it exists
        current_year = datetime.now().year
        if current_year in available_years:
            default_index = year_options.index(current_year)
        else:
            default_index = 0
        
        selected_year = st.selectbox(
            "Filter by Year",
            options=year_options,
            index=default_index,
            help="Select a year to filter all metrics and charts"
        )
    
    st.markdown("&nbsp;", unsafe_allow_html=True)
    
    if books_df.empty:
        st.info("No books in database yet. Import your ClickUp CSV or add books manually!")
    else:
        # Filter books by selected year
        if selected_year != "All Years":
            filtered_books_df = books_df[books_df["year"] == selected_year]
            year_suffix = f" in {selected_year}"
        else:
            filtered_books_df = books_df
            year_suffix = ""
        
        # Summary metrics
        col1, col2, col3, col4 = st.columns(4)
        
        with col1:
            st.metric(f"Total Books{year_suffix}", len(filtered_books_df))
        
        with col2:
            completed = len(filtered_books_df[filtered_books_df["status"] == "complete"])
            st.metric(f"Completed Books{year_suffix}", completed)
        
        with col3:
            avg_rating = filtered_books_df[filtered_books_df["rating"].notna()]["rating"].mean()
            st.metric(f"Average Rating{year_suffix}", f"{avg_rating:.1f}" if not pd.isna(avg_rating) else "N/A")

        with col4:
            completed_books = filtered_books_df[filtered_books_df["status"] == "complete"]
            total_pages = completed_books["pages"].sum()
            st.metric(f"Pages Read{year_suffix}", f"{int(total_pages):,}" if not pd.isna(total_pages) and total_pages > 0 else "N/A")
            
        # Charts
        col1, col2 = st.columns(2)
        
        with col1:
            st.subheader("Books by Status")
            status_counts = filtered_books_df["status"].value_counts()
            
            # Custom subdued colors for each status
            status_colors = {
                "complete": "#5F9F5F",      # Subdued green
                "in progress": "#D4AF37",   # Subdued yellow/gold
                "to do": "#C85050",         # Subdued red
                "queue": "#808080",         # Grey
                "backlog": "#8B6F47"        # Subdued brown
            }
            
            # Map colors to the actual statuses in the data
            colors = [status_colors.get(status, "#CCCCCC") for status in status_counts.index]
            
            fig = px.pie(values=status_counts.values, names=status_counts.index, 
                       title="Reading Status Distribution",
                       color_discrete_sequence=colors)
            st.plotly_chart(fig, width='stretch')
        
        with col2:
            st.subheader("Rating Distribution")
            if selected_year == "All Years":
                rated_books = filtered_books_df[(filtered_books_df["rating"].notna()) & (filtered_books_df["year"].notna())]
            else:
                rated_books = filtered_books_df[filtered_books_df["rating"].notna()]
            
            if not rated_books.empty:
                # Discrete orange to blue color scale for ratings (1-6)
                rating_colors = {
                    1: "#D2691E",  # Orange-brown
                    2: "#E9967A",  # Light coral/orange
                    3: "#F4A460",  # Sandy brown
                    4: "#87CEEB",  # Sky blue
                    5: "#5F9EA0",  # Cadet blue
                    6: "#4682B4"   # Steel blue
                }
                
                if selected_year == "All Years":
                    # Stacked bars by year with orange-to-blue colors
                    rating_year_counts = rated_books.groupby(["rating", "year"]).size().reset_index(name="count")
                    years = sorted(rated_books["year"].unique())
                    ratings = sorted(rated_books["rating"].unique())
                    
                    fig = go.Figure()
                    for year in years:
                        year_data = rating_year_counts[rating_year_counts["year"] == year]
                        rating_values = []
                        count_values = []
                        colors = []
                        for rating in ratings:
                            matching = year_data[year_data["rating"] == rating]
                            if not matching.empty:
                                count_values.append(matching["count"].iloc[0])
                            else:
                                count_values.append(0)
                            rating_values.append(rating)
                            # Use the same orange-to-blue colors for each rating
                            colors.append(rating_colors.get(int(rating), "#CCCCCC"))
                        
                        fig.add_trace(go.Bar(
                            x=rating_values,
                            y=count_values,
                            name=str(int(year)),
                            marker_color=colors,
                            hovertemplate=f"Year {int(year)}<br>Rating: %{{x}}<br>Count: %{{y}}<extra></extra>"
                        ))
                    
                    fig.update_layout(
                        barmode='stack',
                        xaxis_title="Rating",
                        yaxis_title="Count",
                        title="Books by Rating (colored by rating)",
                        legend_title="Year",
                        bargap=0.02  # 2% gap between bars
                    )
                else:
                    # Single year - bar chart with orange to blue colors
                    rating_counts = rated_books["rating"].value_counts().sort_index()
                    
                    # Map colors to ratings
                    bar_colors = [rating_colors.get(int(r), "#CCCCCC") for r in rating_counts.index]
                    
                    fig = go.Figure(data=[go.Bar(
                        x=rating_counts.index,
                        y=rating_counts.values,
                        marker_color=bar_colors,
                        hovertemplate="Rating: %{x}<br>Count: %{y}<extra></extra>"
                    )])
                    
                    fig.update_layout(
                        xaxis_title="Rating",
                        yaxis_title="Count",
                        title=f"Books by Rating ({selected_year})"
                    )
                    fig.update_xaxes(dtick=1)
            else:
                st.info("No books with ratings found.")
                fig = go.Figure()
            
            st.plotly_chart(fig, width='stretch')
        
        # Books by year chart (only when viewing all years)
        if selected_year == "All Years":
            st.subheader("Books Read and Pages by Year")
            completed_books = filtered_books_df[(filtered_books_df["status"] == "complete") & (filtered_books_df["year"].notna())]

            year_counts = completed_books.groupby("year").size().sort_index()
            pages_per_year = completed_books.groupby("year")["pages"].sum().sort_index()

            fig = go.Figure()

            # Bar for total pages
            if not pages_per_year.isnull().all():
                fig.add_trace(
                    go.Bar(
                        x=pages_per_year.index,
                        y=pages_per_year.values,
                        name="Total Pages",
                        yaxis="y2",
                        marker_color="rgba(100, 140, 240, 0.6)",
                        opacity=0.7
                    )
                )

            # Line for books read
            fig.add_trace(
                go.Scatter(
                    x=year_counts.index,
                    y=year_counts.values,
                    mode="lines+markers",
                    name="Books Read",
                    yaxis="y1",
                    line={"color": "rgb(22, 96, 167)"}
                )
            )

            fig.update_layout(
                xaxis_title="Year",
                yaxis=dict(title="Books Read"),
                yaxis2=dict(title="Total Pages", overlaying="y", side="right", showgrid=False),
                barmode="overlay",
                legend=dict(x=0.01, y=0.99),
                title="Books Read and Total Pages by Year"
            )
            st.plotly_chart(fig, width='stretch')
