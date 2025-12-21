@echo off
echo 🚀 Starting Cognitive Space Development Environment...

echo.
echo 1️⃣ Starting Stripe CLI...
start "Stripe CLI" cmd /k "stripe listen --forward-to localhost:5000/api/payments/webhook"

echo.
echo 2️⃣ Waiting for webhook secret...
timeout /t 5 /nobreak >nul

echo.
echo 3️⃣ Starting Backend Server...
start "Backend Server" cmd /k "cd /d %~dp0 && npm start"

echo.
echo 4️⃣ Starting Frontend Server...
start "Frontend Server" cmd /k "cd /d %~dp0\..\FrontEnd && npm run dev"

echo.
echo 5️⃣ Starting Chatbot Server...
start "Chatbot Server" cmd /k "cd /d E:\Cognitive Space\semantic-qa-fyp && .\venv\Scripts\Activate.bat && python run_server.py"

echo.
echo ✅ All services started!
echo 📋 Development environment ready:
echo    • Backend Server: http://localhost:5000
echo    • Frontend Server: http://localhost:5173
echo    • Chatbot Server: http://localhost:8000
echo    • Stripe CLI: Running in separate window
echo.
echo 💡 Check the Stripe CLI window for the webhook secret
echo    Copy it and update your .env file manually
echo.
pause
