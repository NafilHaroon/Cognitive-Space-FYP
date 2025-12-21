#!/usr/bin/env python3
"""
Enhanced Directory Setup Script
Creates all necessary directories for the upgraded semantic QA system
"""

import os
from pathlib import Path

def create_all_directories():
    """Create all necessary directories for the enhanced system"""
    
    # Base directories
    base_directories = [
        "pdfs",
        "chunks", 
        "faiss_indexes",
        "semantic-qa-fyp/pdfs",  # PDF storage directory
        "models/finetuned_flant5",  # Fine-tuned model storage
        "cache",  # Cache storage for CAG
        "logs",  # Training logs
        "temp"  # Temporary files
    ]
    
    print("🧹 Setting up clean directory structure...")
    print("=" * 50)
    
    for dir_path in base_directories:
        try:
            os.makedirs(dir_path, exist_ok=True)
            print(f"✅ Created/Verified: {dir_path}/")
        except Exception as e:
            print(f"❌ Failed to create {dir_path}: {e}")
    
    # Create additional subdirectories
    subdirectories = [
        "cache/cag_cache.db",  # SQLite cache database will be created here
        "logs/training_monitor.json",  # Training log file will be created here
        "models/finetuned_flant5/training_config.json"  # Training config will be created here
    ]
    
    print("\n📁 Setting up additional files...")
    for file_path in subdirectories:
        try:
            # Create parent directory if it doesn't exist
            parent_dir = os.path.dirname(file_path)
            os.makedirs(parent_dir, exist_ok=True)
            
            # Create empty file if it doesn't exist
            if not os.path.exists(file_path):
                with open(file_path, 'w') as f:
                    f.write("")
                print(f"✅ Created: {file_path}")
            else:
                print(f"📄 Exists: {file_path}")
        except Exception as e:
            print(f"❌ Failed to create {file_path}: {e}")
    
    print("\n" + "=" * 50)
    print("🎯 Directory setup completed!")
    print("\n📋 Directory Structure:")
    print("   📁 pdfs/ - PDF storage")
    print("   📁 chunks/ - Parsed PDF chunks")
    print("   📁 faiss_indexes/ - Vector search indexes")
    print("   📁 semantic-qa-fyp/pdfs/ - Course PDF storage")
    print("   📁 models/finetuned_flant5/ - Fine-tuned models")
    print("   📁 cache/ - Cache storage (CAG)")
    print("   📁 logs/ - Training logs")
    print("   📁 temp/ - Temporary files")

def verify_directories():
    """Verify all directories exist"""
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
    
    print("\n🔍 Verifying directory structure...")
    all_good = True
    
    for dir_path in required_dirs:
        if os.path.exists(dir_path):
            print(f"✅ {dir_path}/")
        else:
            print(f"❌ Missing: {dir_path}/")
            all_good = False
    
    if all_good:
        print("\n🎉 All directories verified successfully!")
    else:
        print("\n⚠️ Some directories are missing. Please run create_all_directories() again.")
    
    return all_good

def clean_existing_data():
    """Clean up any existing data for fresh start"""
    print("\n🧹 Cleaning existing data...")
    
    # Clean chunks
    chunks_dir = "chunks"
    if os.path.exists(chunks_dir):
        for file in os.listdir(chunks_dir):
            if file.endswith('.json'):
                file_path = os.path.join(chunks_dir, file)
                try:
                    os.remove(file_path)
                    print(f"🗑️ Removed: {file_path}")
                except Exception as e:
                    print(f"❌ Failed to remove {file_path}: {e}")
    
    # Clean FAISS indexes
    faiss_dir = "faiss_indexes"
    if os.path.exists(faiss_dir):
        for file in os.listdir(faiss_dir):
            if file.endswith(('.index', '.json')):
                file_path = os.path.join(faiss_dir, file)
                try:
                    os.remove(file_path)
                    print(f"🗑️ Removed: {file_path}")
                except Exception as e:
                    print(f"❌ Failed to remove {file_path}: {e}")
    
    # Clean PDFs
    pdfs_dir = "semantic-qa-fyp/pdfs"
    if os.path.exists(pdfs_dir):
        for file in os.listdir(pdfs_dir):
            if file.endswith('.pdf'):
                file_path = os.path.join(pdfs_dir, file)
                try:
                    os.remove(file_path)
                    print(f"🗑️ Removed: {file_path}")
                except Exception as e:
                    print(f"❌ Failed to remove {file_path}: {e}")
    
    print("✅ Data cleanup completed!")

if __name__ == "__main__":
    print("🚀 Enhanced Semantic QA System Setup")
    print("=" * 50)
    
    # Clean existing data first
    clean_existing_data()
    
    # Create all directories
    create_all_directories()
    
    # Verify everything is set up correctly
    verify_directories()
    
    print("\n🎯 System ready for fresh testing!")
    print("   📤 Upload endpoint ready")
    print("   🤖 Answer endpoint ready")
    print("   🧠 Background training ready")
    print("   💾 Cache system ready")
