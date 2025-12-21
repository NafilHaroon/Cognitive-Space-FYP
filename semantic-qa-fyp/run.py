#!/usr/bin/env python3
"""
Simple one-command startup script for the Semantic QA Server
This script handles all path and import issues automatically.
"""

import os
import sys
import subprocess
from pathlib import Path

def main():
    """Main startup function"""
    print("🧠 Starting Semantic QA Server...")
    
    # Get the directory where this script is located
    script_dir = Path(__file__).parent.absolute()
    
    # Add src directory to Python path
    src_path = script_dir / "src"
    if str(src_path) not in sys.path:
        sys.path.insert(0, str(src_path))
    
    # Change to the script directory
    os.chdir(script_dir)
    
    try:
        # Import and start the server
        from src.server import app
        import uvicorn
        
        print(f"✅ Server imported successfully")
        print(f"🚀 Starting server on http://localhost:8000")
        print(f"📚 API docs: http://localhost:8000/docs")
        print(f"🔍 Health check: http://localhost:8000/health")
        print(f"⏹️  Press Ctrl+C to stop")
        print("=" * 50)
        
        uvicorn.run(app, host="0.0.0.0", port=8000)
        
    except ImportError as e:
        print(f"❌ Import error: {e}")
        print("\n🔧 Please ensure all dependencies are installed:")
        print("   pip install -r requirements.txt")
        return 1
        
    except Exception as e:
        print(f"❌ Server startup failed: {e}")
        return 1
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
