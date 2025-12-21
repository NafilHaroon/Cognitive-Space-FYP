#!/usr/bin/env python3
"""
Test script to verify all imports work correctly
"""

import sys
import os

def test_imports():
    """Test all required imports"""
    print("🧪 Testing imports...")
    
    # Add src to path
    src_path = os.path.join(os.path.dirname(__file__), 'src')
    sys.path.insert(0, src_path)
    
    try:
        print("   Testing parser import...")
        from parser import parse_pdf_to_chunks
        print("   ✅ parser imported successfully")
    except Exception as e:
        print(f"   ❌ parser import failed: {e}")
        return False
    
    try:
        print("   Testing faiss_store import...")
        from faiss_store import embed_and_store_faiss, query_faiss
        print("   ✅ faiss_store imported successfully")
    except Exception as e:
        print(f"   ❌ faiss_store import failed: {e}")
        return False
    
    try:
        print("   Testing flan_t5_answer import...")
        from models.flan_t5_answer import generate_answer
        print("   ✅ flan_t5_answer imported successfully")
    except Exception as e:
        print(f"   ❌ flan_t5_answer import failed: {e}")
        return False
    
    print("✅ All imports successful!")
    return True

if __name__ == "__main__":
    if test_imports():
        print("\n🚀 Ready to start server!")
        sys.exit(0)
    else:
        print("\n❌ Import test failed!")
        sys.exit(1)
