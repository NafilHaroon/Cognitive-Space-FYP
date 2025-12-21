#!/usr/bin/env python3
"""
Startup script for the Semantic AI Chatbot Server
Ensures all directories exist and starts the FastAPI server
"""

import os
import sys
from pathlib import Path

def create_directories():
    """Create all necessary directories"""
    directories = [
        "pdfs",
        "chunks", 
        "faiss_indexes"
    ]
    
    print("📁 Creating necessary directories...")
    for dir_name in directories:
        os.makedirs(dir_name, exist_ok=True)
        print(f"   ✅ {dir_name}/")

def check_dependencies():
    """Check if required Python packages are installed"""
    print("\n📦 Checking dependencies...")
    
    required_packages = [
        "fastapi",
        "uvicorn", 
        "sentence_transformers",
        "faiss",
        "transformers",
        "torch"
    ]
    
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package.replace("-", "_"))
            print(f"   ✅ {package}")
        except ImportError:
            missing_packages.append(package)
            print(f"   ❌ {package}")
    
    if missing_packages:
        print(f"\n⚠️  Missing packages: {', '.join(missing_packages)}")
        print("   Install with: pip install -r requirements.txt")
        return False
    
    return True

def start_server():
    """Start the FastAPI server"""
    print("\n🚀 Starting Semantic AI Chatbot Server...")
    print("   Server will be available at: http://localhost:8000")
    print("   Health check: http://localhost:8000/health")
    print("   API docs: http://localhost:8000/docs")
    print("\n   Press Ctrl+C to stop the server")
    print("=" * 60)
    
    try:
        # Add src to path and import server
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))
        from server import app
        import uvicorn
        
        # Start the server
        uvicorn.run(app, host="0.0.0.0", port=8000)
        
    except KeyboardInterrupt:
        print("\n\n⏹️  Server stopped by user")
    except Exception as e:
        print(f"\n❌ Failed to start server: {e}")
        return False
    
    return True

def main():
    """Main startup function"""
    print("🧠 Semantic AI Chatbot Server Startup")
    print("=" * 40)
    
    # Create directories
    create_directories()
    
    # Check dependencies
    if not check_dependencies():
        print("\n❌ Cannot start server due to missing dependencies")
        return 1
    
    # Start server
    if start_server():
        print("\n✅ Server startup completed successfully")
        return 0
    else:
        print("\n❌ Server startup failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
