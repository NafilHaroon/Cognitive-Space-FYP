# Semantic QA Server Setup Guide

## Prerequisites
- **Python 3.10** (recommended) or Python 3.8+
- **pip** (Python package installer)
- **Git** (to clone the repository)

## Quick Setup (Any Machine)

### 1. Clone and Navigate
```bash
git clone <your-repository-url>
cd semantic-qa-fyp
```

### 2. Create Virtual Environment (Recommended)
```bash
# On Windows
python -m venv venv
venv\Scripts\activate

# On macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Start the Server
```bash
python start_server.py
```

## Alternative Startup Methods

### Method 1: Using the Startup Script (Recommended)
```bash
python start_server.py
```

### Method 2: Direct Uvicorn (Advanced)
```bash
# Navigate to src directory first
cd src
python -m uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

### Method 3: Python Module
```bash
python -m uvicorn src.server:app --host 0.0.0.0 --port 8000
```

## Server Endpoints

Once running, the server will be available at:
- **Main Server**: http://localhost:8000
- **Health Check**: http://localhost:8000/health
- **API Documentation**: http://localhost:8000/docs
- **Upload PDF**: POST http://localhost:8000/upload
- **Query Chatbot**: POST http://localhost:8000/answer

## Troubleshooting

### Common Issues

#### 1. Import Errors
- Ensure you're running from the correct directory
- Use the `start_server.py` script for best compatibility

#### 2. Port Already in Use
```bash
# Find process using port 8000
netstat -ano | findstr :8000  # Windows
lsof -i :8000                 # macOS/Linux

# Kill the process or use different port
python start_server.py --port 8001
```

#### 3. Memory Issues
- The FLAN-T5 model requires significant RAM (4GB+ recommended)
- For lower memory systems, modify `models/flan_t5_answer.py` to use `flan-t5-base` instead of `flan-t5-large`

#### 4. Missing Dependencies
```bash
# Reinstall requirements
pip uninstall -r requirements.txt -y
pip install -r requirements.txt
```

## Performance Optimization

### For Production Use
1. **Use GPU** (if available): Uncomment GPU lines in requirements.txt
2. **Model Caching**: The first run will download models (~1.5GB)
3. **Memory Management**: Restart server periodically for long-running sessions

### For Development
1. **Hot Reload**: Use `--reload` flag with uvicorn
2. **Debug Mode**: Set environment variable `DEBUG=true`

## Directory Structure
```
semantic-qa-fyp/
├── src/
│   ├── server.py          # Main FastAPI server
│   ├── parser.py          # PDF parsing logic
│   ├── faiss_store.py     # Vector storage
│   └── __init__.py
├── models/
│   ├── flan_t5_answer.py  # AI model integration
│   └── __init__.py
├── pdfs/                  # Uploaded PDFs
├── chunks/                # Parsed text chunks
├── faiss_indexes/         # Vector indexes
├── requirements.txt        # Dependencies
├── start_server.py        # Startup script
└── SETUP_GUIDE.md         # This file
```

## Environment Variables (Optional)
```bash
# Set these for custom configuration
export PYTHONPATH="${PYTHONPATH}:$(pwd)/src"
export MODEL_CACHE_DIR="./model_cache"
export DEBUG=true
```

## Support
If you encounter issues:
1. Check the console output for error messages
2. Verify Python version: `python --version`
3. Ensure all dependencies are installed: `pip list`
4. Check available ports: `netstat -an | grep 8000`
