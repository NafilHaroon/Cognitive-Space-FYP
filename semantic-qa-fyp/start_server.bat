@echo off
echo 🧠 Starting Semantic QA Server...
echo.

REM Check if Python is available
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python not found! Please install Python 3.10+
    pause
    exit /b 1
)

REM Check if virtual environment exists
if exist "venv\Scripts\activate.bat" (
    echo 🔧 Activating virtual environment...
    call venv\Scripts\activate.bat
)

REM Install requirements if needed
if not exist "venv" (
    echo 📦 Creating virtual environment...
    python -m venv venv
    echo 📦 Installing dependencies...
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
)

REM Start the server
echo 🚀 Starting server...
python run.py

pause
