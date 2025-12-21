#!/usr/bin/env python3
"""
Complete System Cleanup Script
Clears all PDF data, chunks, FAISS indexes, cache, logs, and models
"""

import os
import shutil
import json
from pathlib import Path

def cleanup_directory(directory_path, description):
    """Clean up a directory"""
    if os.path.exists(directory_path):
        try:
            shutil.rmtree(directory_path)
            print(f"✅ Cleared {description}: {directory_path}")
        except Exception as e:
            print(f"❌ Error clearing {description}: {e}")
    else:
        print(f"ℹ️ {description} doesn't exist: {directory_path}")

def cleanup_file(file_path, description):
    """Clean up a single file"""
    if os.path.exists(file_path):
        try:
            os.remove(file_path)
            print(f"✅ Cleared {description}: {file_path}")
        except Exception as e:
            print(f"❌ Error clearing {description}: {e}")
    else:
        print(f"ℹ️ {description} doesn't exist: {file_path}")

def main():
    print("🧹 Starting Complete System Cleanup...")
    print("=" * 50)
    
    # Directories to clean
    directories_to_clean = [
        ("chunks", "Chunk files"),
        ("faiss_indexes", "FAISS indexes"),
        ("cache", "Cache database"),
        ("logs", "Log files"),
        ("temp", "Temporary files"),
        ("semantic-qa-fyp/pdfs", "PDF files"),
    ]
    
    # Clean directories
    for dir_path, description in directories_to_clean:
        cleanup_directory(dir_path, description)
    
    # Clean model files (but keep the directory structure)
    model_dir = "models/finetuned_flant5"
    if os.path.exists(model_dir):
        for file in os.listdir(model_dir):
            file_path = os.path.join(model_dir, file)
            if os.path.isfile(file_path):
                cleanup_file(file_path, f"Model file: {file}")
    
    # Recreate essential directories
    essential_dirs = [
        "chunks",
        "faiss_indexes", 
        "cache",
        "logs",
        "temp",
        "semantic-qa-fyp/pdfs",
        "models/finetuned_flant5"
    ]
    
    print("\n📁 Recreating essential directories...")
    for dir_path in essential_dirs:
        os.makedirs(dir_path, exist_ok=True)
        print(f"✅ Created: {dir_path}")
    
    # Initialize training config
    training_config = {
        "base_model": "google/flan-t5-base",
        "use_lora": False,
        "lora_rank": 16,
        "lora_alpha": 32,
        "last_updated": "2024-01-01T00:00:00",
        "last_trained_pdf": "none",
        "model_type": "flan_t5_base_ready_for_training",
        "status": "ready_for_training"
    }
    
    config_path = os.path.join("models/finetuned_flant5", "training_config.json")
    with open(config_path, "w", encoding="utf-8") as f:
        json.dump(training_config, f, indent=2, ensure_ascii=False)
    print(f"✅ Initialized training config: {config_path}")
    
    print("\n" + "=" * 50)
    print("🎉 System cleanup completed!")
    print("🚀 Ready for fresh testing")
    print("\nNext steps:")
    print("1. Start server: python run_server.py")
    print("2. Upload a new PDF")
    print("3. Test answer generation")

if __name__ == "__main__":
    main()
