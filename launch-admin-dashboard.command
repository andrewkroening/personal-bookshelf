#!/bin/bash

# Personal Bookshelf - Admin Dashboard Launcher
# Double-click this file to launch the Streamlit admin dashboard locally

# Navigate to the personal-bookshelf directory
cd ~/Desktop/personal-bookshelf

# Check if we're in the right directory
if [ ! -d "streamlit-admin" ]; then
    echo "❌ Error: Could not find personal-bookshelf directory!"
    echo "   Make sure the project is located at ~/Desktop/personal-bookshelf"
    echo ""
    read -p "Press any key to exit..."
    exit 1
fi

# Navigate to the streamlit-admin directory
cd streamlit-admin

echo "🚀 Launching Personal Bookshelf Admin Dashboard..."
echo "=================================================="
echo ""

# Check if virtual environment exists
if [ -d "../.venv" ]; then
    echo "📦 Activating virtual environment..."
    source ../.venv/bin/activate
else
    echo "⚠️  No virtual environment found. Using system Python."
    echo "   Consider creating one with: python3 -m venv .venv"
    echo ""
fi

# Check if streamlit is installed
if ! command -v streamlit &> /dev/null; then
    echo "❌ Streamlit is not installed!"
    echo "   Install dependencies with: pip install -r requirements.txt"
    echo ""
    read -p "Press any key to exit..."
    exit 1
fi

echo "📁 Checking data storage..."
if [ ! -d "data" ]; then
    echo "   Creating data directory..."
    mkdir -p data
fi

if [ ! -f "data/books.csv" ]; then
    echo "   📝 Note: books.csv will be created automatically on first run"
fi

echo ""
echo "✅ Starting Streamlit admin dashboard..."
echo "   📍 Data is stored locally in: streamlit-admin/data/books.csv"
echo "   🌐 The dashboard will open in your browser automatically"
echo "   🔑 Default password is 'admin123' (configure in .streamlit/secrets.toml)"
echo "   🛑 Press Ctrl+C to stop the server"
echo ""
echo "=================================================="
echo ""

# Launch Streamlit
streamlit run 📖_Main_Landing.py

# Keep the terminal open if streamlit exits
echo ""
echo "Dashboard stopped."
read -p "Press any key to close this window..."
