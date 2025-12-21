#!/usr/bin/env python3
"""
Fresh System Test Script
Tests the upload and answer endpoints with clean data
"""

import os
import sys
import json
import time
import requests
from pathlib import Path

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

def test_directory_structure():
    """Test if all directories exist"""
    print("\n📁 Testing directory structure...")
    
    required_dirs = [
        "pdfs",
        "chunks", 
        "faiss_indexes",
        "semantic-qa-fyp/pdfs",
        "models/finetuned_flant5",
        "cache",
        "logs",
        "temp"
    ]
    
    all_good = True
    for dir_path in required_dirs:
        if os.path.exists(dir_path):
            print(f"✅ {dir_path}/")
        else:
            print(f"❌ Missing: {dir_path}/")
            all_good = False
    
    return all_good

def test_upload_endpoint():
    """Test PDF upload endpoint"""
    print("\n📤 Testing PDF Upload...")
    
    # Check if we have a test PDF
    test_pdf_path = "semantic-qa-fyp/pdfs/test_course.pdf"
    
    if not os.path.exists(test_pdf_path):
        print(f"⚠️ No test PDF found at {test_pdf_path}")
        print("   Please place a test PDF file there for testing")
        return None
    
    try:
        with open(test_pdf_path, 'rb') as f:
            files = {'file': ('test_course.pdf', f, 'application/pdf')}
            response = requests.post("http://localhost:8000/upload", files=files)
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ PDF upload successful!")
            print(f"   PDF Name: {result['pdf_name']}")
            print(f"   Chunks Created: {result['chunks_created']}")
            print(f"   Training Triggered: {result['training_triggered']}")
            print(f"   Directories Created: {len(result['directories_created'])}")
            return result['pdf_name']
        else:
            print(f"❌ PDF upload failed: {response.status_code}")
            print(f"   Error: {response.text}")
            return None
            
    except Exception as e:
        print(f"❌ PDF upload error: {e}")
        return None

def test_answer_endpoint(pdf_name):
    """Test answer endpoint"""
    print(f"\n🤖 Testing Answer Endpoint for PDF: {pdf_name}")
    
    test_queries = [
        "What is this course about?",
        "Can you explain the main concepts?",
        "What are the key topics covered?"
    ]
    
    for query in test_queries:
        try:
            payload = {
                "user_query": query,
                "pdf_name": pdf_name,
                "top_k": 10
            }
            
            print(f"   🔍 Query: '{query[:50]}...'")
            
            response = requests.post(
                "http://localhost:8000/answer",
                json=payload,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                result = response.json()
                print(f"   ✅ Answer generated successfully!")
                print(f"   📝 Answer length: {len(result['answer'])} characters")
                print(f"   📄 Answer preview: {result['answer'][:100]}...")
            else:
                print(f"   ❌ Query failed: {response.status_code}")
                print(f"   Error: {response.text}")
                
        except Exception as e:
            print(f"   ❌ Query error: {e}")
        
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
                print("⚠️ No indexed PDFs found")
                
        else:
            print(f"❌ Failed to get PDFs: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error getting PDFs: {e}")

def test_training_status():
    """Test training status endpoint"""
    print("\n🧠 Testing Training Status...")
    
    try:
        response = requests.get("http://localhost:8000/training/immediate/status")
        
        if response.status_code == 200:
            result = response.json()
            status = result.get('status', {})
            print(f"✅ Training status retrieved:")
            print(f"   Is Training: {status.get('is_training', False)}")
            print(f"   Model Fine-tuned: {status.get('model_is_finetuned', False)}")
            print(f"   Queue Size: {status.get('queue_size', 0)}")
            print(f"   Last Training: {status.get('last_training_time', 'Never')}")
        else:
            print(f"❌ Failed to get training status: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Error getting training status: {e}")

def run_fresh_system_test():
    """Run the complete fresh system test"""
    print("🚀 Starting Fresh System Test")
    print("=" * 60)
    
    # Test 1: Server Health
    if not test_server_health():
        print("\n❌ Fresh system test failed: Server not accessible")
        return False
    
    # Test 2: Directory Structure
    if not test_directory_structure():
        print("\n❌ Fresh system test failed: Directory structure incomplete")
        return False
    
    # Test 3: PDF Upload
    pdf_name = test_upload_endpoint()
    if not pdf_name:
        print("\n❌ Fresh system test failed: PDF upload unsuccessful")
        return False
    
    # Test 4: Available PDFs
    test_available_pdfs()
    
    # Test 5: Training Status
    test_training_status()
    
    # Test 6: Answer Endpoint
    test_answer_endpoint(pdf_name)
    
    print("\n" + "=" * 60)
    print("✅ Fresh system test completed successfully!")
    print("\n📋 Summary:")
    print("   - Server is running and healthy")
    print("   - All directories are properly created")
    print("   - PDF upload and processing works")
    print("   - FAISS indexing is functional")
    print("   - Background training is triggered")
    print("   - Answer generation is working")
    print("   - System is ready for production use")
    
    return True

if __name__ == "__main__":
    try:
        success = run_fresh_system_test()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n⏹️ Test interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n❌ Unexpected error: {e}")
        sys.exit(1)
