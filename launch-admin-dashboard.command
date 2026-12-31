#!/bin/bash

# Personal Bookshelf - Admin Dashboard Launcher
# Double-click this file to launch the FastAPI + React admin dashboard

cd ~/Desktop/personal-bookshelf

echo "🚀 Launching Personal Bookshelf Admin Dashboard..."
echo ""

# Ensure PATH includes common Python locations
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"

# Activate virtual environment if it exists
if [ -d ".venv" ]; then
    source .venv/bin/activate
fi

# Find python3 - try common locations
PYTHON_CMD="python3"
if ! command -v python3 &> /dev/null; then
    # Try alternative locations
    if [ -f "/usr/local/bin/python3" ]; then
        PYTHON_CMD="/usr/local/bin/python3"
    elif [ -f "/opt/homebrew/bin/python3" ]; then
        PYTHON_CMD="/opt/homebrew/bin/python3"
    else
        echo "❌ Python 3 not found!"
        read -p "Press any key to exit..."
        exit 1
    fi
fi

# Check if API dependencies are installed
if ! $PYTHON_CMD -c "import fastapi" 2>/dev/null; then
    echo "❌ FastAPI is not installed!"
    echo "   Installing dependencies..."
    cd admin-api
    $PYTHON_CMD -m pip install -r requirements.txt
    if [ $? -ne 0 ]; then
        echo "   ❌ Installation failed!"
        read -p "Press any key to exit..."
        exit 1
    fi
    cd ..
    echo "   ✅ Dependencies installed!"
    echo ""
fi

# Ensure data directory exists
mkdir -p admin-api/data

# Start FastAPI backend in background
echo "📡 Starting API server..."
cd admin-api
$PYTHON_CMD -m uvicorn main:app --host 0.0.0.0 --port 8000 > /tmp/bookshelf-api.log 2>&1 &
API_PID=$!
cd ..

# Wait a moment for API to start
sleep 3

# Start React frontend
echo "🎨 Starting frontend..."
cd admin-frontend

if [ ! -d "node_modules" ]; then
    echo "📦 Installing frontend dependencies (first time only)..."
    echo "   This may take a minute..."
    npm install
fi

echo ""
echo "✅ Dashboard starting..."
echo "   Backend API: http://localhost:8000"
echo "   Frontend: http://localhost:5173"
echo "   🛑 Press Ctrl+C to stop both servers"
echo ""

# Open the frontend in the default browser (macOS)
if command -v open >/dev/null 2>&1; then
    (sleep 2 && open "http://localhost:5173") >/dev/null 2>&1 &
fi

npm run dev

# Cleanup on exit
echo ""
echo "Stopping servers..."
kill $API_PID 2>/dev/null
echo "Dashboard stopped."
read -p "Press any key to close..."
