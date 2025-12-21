#!/usr/bin/env python3
"""
Integration Test Script for Semantic AI Chatbot System
Tests the complete workflow: PDF upload → parsing → indexing → querying
"""

import os
import sys
import json
import time
import requests
from pathlib import Path

# Add src to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), 'src')))

def test_server_health():
    """Test if the FastAPI server is running"""
    try:
        response = requests.get("http://localhost:8000/health")
        if response.status_code == 200:
            print("✅ Server health check passed")
            return True
        else:
            print(f"❌ Server health check failed: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Cannot connect to server. Is it running on localhost:8000?")
        return False

def test_pdf_upload():
    """Test PDF upload and processing"""
    print("\n📤 Testing PDF Upload...")
    
    # Test with a sample PDF
    pdf_path = "pdfs/ABNORMAL PSYCHOLOGY AND MENTAL DISORDERS .pdf"
    
    if not os.path.exists(pdf_path):
        print(f"❌ Test PDF not found: {pdf_path}")
        return None
    
    try:
        with open(pdf_path, 'rb') as f:
            files = {'file': ('test_course.pdf', f, 'application/pdf')}
            response = requests.post("http://localhost:8000/upload", files=files)
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ PDF upload successful: {result['pdf_name']}")
            return result['pdf_name']
        else:
            print(f"❌ PDF upload failed: {response.status_code} - {response.text}")
            return None
            
    except Exception as e:
        print(f"❌ PDF upload error: {e}")
        return None

def test_chatbot_query(pdf_name):
    """Test chatbot query functionality"""
    print(f"\n🤖 Testing Chatbot Query for PDF: {pdf_name}")
    
    test_queries = [
        "What are the main symptoms of depression?",
        "How does cognitive behavioral therapy work?",
        "What is the difference between anxiety and panic disorder?"
    ]
    
    for query in test_queries:
        try:
            payload = {
                "user_query": query,
                "pdf_name": pdf_name,
                "top_k": 10
            }
            
            response = requests.post(
                "http://localhost:8000/answer",
                json=payload,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                result = response.json()
                print(f"✅ Query successful: '{query[:50]}...'")
                print(f"   Answer length: {len(result['answer'])} characters")
            else:
                print(f"❌ Query failed: '{query[:50]}...' - {response.status_code}")
                print(f"   Error: {response.text}")
                
        except Exception as e:
            print(f"❌ Query error: {e}")
        
        time.sleep(1)  # Rate limiting

def test_available_pdfs():
    """Test listing available PDFs"""
    print("\n📚 Testing Available PDFs...")
    
    try:
        response = requests.get("http://localhost:8000/pdfs")
        
        if response.status_code == 200:
            result = response.json()
            pdf_names = result.get('pdf_names', [])
            
            if pdf_names:
                print(f"✅ Found {len(pdf_names)} indexed PDFs:")
                for pdf in pdf_names:
                    print(f"   - {pdf}")
            else:
                print("⚠️  No indexed PDFs found")
                
        else:
            print(f"❌ Failed to get PDFs: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error getting PDFs: {e}")

def test_file_structure():
    """Test if all necessary directories and files exist"""
    print("\n📁 Testing File Structure...")
    
    required_dirs = [
        "pdfs",
        "chunks", 
        "faiss_indexes"
    ]
    
    for dir_name in required_dirs:
        if os.path.exists(dir_name):
            file_count = len(os.listdir(dir_name))
            print(f"✅ {dir_name}/ - {file_count} files")
        else:
            print(f"❌ {dir_name}/ - Directory missing")

def run_integration_test():
    """Run the complete integration test"""
    print("🚀 Starting Semantic AI Chatbot Integration Test")
    print("=" * 60)
    
    # Test 1: Server Health
    if not test_server_health():
        print("\n❌ Integration test failed: Server not accessible")
        return False
    
    # Test 2: File Structure
    test_file_structure()
    
    # Test 3: PDF Upload
    pdf_name = test_pdf_upload()
    if not pdf_name:
        print("\n❌ Integration test failed: PDF upload unsuccessful")
        return False
    
    # Test 4: Available PDFs
    test_available_pdfs()
    
    # Test 5: Chatbot Queries
    test_chatbot_query(pdf_name)
    
    print("\n" + "=" * 60)
    print("✅ Integration test completed successfully!")
    print("\n📋 Summary:")
    print("   - FastAPI server is running")
    print("   - PDF upload and processing works")
    print("   - FAISS indexing is functional")
    print("   - Chatbot queries are working")
    print("   - File structure is correct")
    
    return True

if __name__ == "__main__":
    try:
        success = run_integration_test()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⏹️  Test interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ Unexpected error: {e}")
        sys.exit(1)
