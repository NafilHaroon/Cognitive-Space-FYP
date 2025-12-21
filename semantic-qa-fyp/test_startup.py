#!/usr/bin/env python3
"""
Quick startup test to verify the server can be imported and configured
"""

import os
import sys

def test_imports():
    """Test if all required modules can be imported"""
    print("🧪 Testing imports...")
    
    try:
        # Add src to path
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))
        
        # Test basic imports
        print("   Testing basic imports...")
        import fastapi
        import uvicorn
        print("   ✅ FastAPI and Uvicorn imported")
        
        # Test custom modules
        print("   Testing custom modules...")
        from server import app
        print("   ✅ Server app imported successfully")
        
        # Test FAISS and ML modules
        print("   Testing ML modules...")
        import faiss
        import sentence_transformers
        import transformers
        print("   ✅ ML modules imported successfully")
        
        print("\n✅ All imports successful!")
        return True
        
    except ImportError as e:
        print(f"   ❌ Import failed: {e}")
        return False
    except Exception as e:
        print(f"   ❌ Unexpected error: {e}")
        return False

def test_directories():
    """Test directory creation"""
    print("\n📁 Testing directory creation...")
    
    directories = ["pdfs", "chunks", "faiss_indexes"]
    
    for dir_name in directories:
        try:
            os.makedirs(dir_name, exist_ok=True)
            print(f"   ✅ {dir_name}/ created/verified")
        except Exception as e:
            print(f"   ❌ Failed to create {dir_name}/: {e}")
            return False
    
    return True

def test_server_config():
    """Test server configuration"""
    print("\n⚙️  Testing server configuration...")
    
    try:
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'src'))
        from server import app
        
        # Check if app has required endpoints
        routes = [route.path for route in app.routes]
        required_routes = ["/health", "/upload", "/pdfs", "/answer"]
        
        for route in required_routes:
            if route in routes:
                print(f"   ✅ Route {route} found")
            else:
                print(f"   ❌ Route {route} missing")
                return False
        
        print("   ✅ All required routes configured")
        return True
        
    except Exception as e:
        print(f"   ❌ Server config test failed: {e}")
        return False

def main():
    """Run all tests"""
    print("🚀 Semantic AI Chatbot Server - Startup Test")
    print("=" * 50)
    
    tests = [
        ("Import Test", test_imports),
        ("Directory Test", test_directories),
        ("Server Config Test", test_server_config)
    ]
    
    results = []
    
    for test_name, test_func in tests:
        print(f"\n🔍 Running {test_name}...")
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"   ❌ {test_name} failed with error: {e}")
            results.append((test_name, False))
    
    # Summary
    print("\n" + "=" * 50)
    print("📋 Test Results Summary:")
    
    all_passed = True
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"   {test_name}: {status}")
        if not result:
            all_passed = False
    
    if all_passed:
        print("\n🎉 All tests passed! Server should start successfully.")
        print("\nTo start the server, run:")
        print("   python run_server.py")
    else:
        print("\n⚠️  Some tests failed. Check the errors above.")
        print("\nCommon solutions:")
        print("   1. Install dependencies: pip install -r requirements.txt")
        print("   2. Check Python path and working directory")
        print("   3. Verify all source files exist")
    
    return all_passed

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
