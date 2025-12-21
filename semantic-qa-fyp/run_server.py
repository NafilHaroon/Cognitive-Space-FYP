#!/usr/bin/env python3
"""
Simple server startup script
Run this to start the Semantic AI Chatbot Server
"""

import os
import sys

# Add src directory to Python path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))

# Create necessary directories
os.makedirs("pdfs", exist_ok=True)
os.makedirs("chunks", exist_ok=True)
os.makedirs("faiss_indexes", exist_ok=True)

print("🧠 Starting Semantic AI Chatbot Server...")
print("📁 Directories created/verified")
print("🚀 Server starting at http://localhost:8000")
print("   Press Ctrl+C to stop")

try:
    from server import app
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
except KeyboardInterrupt:
    print("\n⏹️  Server stopped by user")
except Exception as e:
    print(f"\n❌ Error starting server: {e}")
    print("Make sure all dependencies are installed:")
    print("pip install -r requirements.txt")
