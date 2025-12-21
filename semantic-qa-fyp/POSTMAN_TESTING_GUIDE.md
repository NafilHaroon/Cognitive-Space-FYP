# 🚀 Postman Testing Guide for Semantic QA System

## 📋 **Setup Instructions**

### **1. No Environment Variables Needed**
This guide uses direct URLs and curl commands - no Postman environment setup required!

### **2. PDF Naming Convention**
When testing different PDFs, use the exact filename (without .pdf extension) as the `pdf_name`:

**Examples:**
- PDF file: `Behavioural Psychology and Neuroscience.pdf` → `pdf_name`: `"Behavioural Psychology and Neuroscience"`
- PDF file: `Cognitive Development.pdf` → `pdf_name`: `"Cognitive Development"`
- PDF file: `Research Methods.pdf` → `pdf_name`: `"Research Methods"`

### **3. Quick Reference - PDF Name Handling**

**Important:** The `pdf_name` parameter should match exactly what the system returns after upload.

**Examples:**
- Upload file: `Behavioural_Psychology_and_Neuroscience.pdf` 
- Use in requests: `"pdf_name": "Behavioural Psychology and Neuroscience"`
- Upload file: `Cognitive_Development.pdf`
- Use in requests: `"pdf_name": "Cognitive Development"`

**Rule:** Replace underscores with spaces in the `pdf_name` parameter, but keep the original filename format for uploads.

---

## 🧪 **Endpoint Testing Collection**

### **1. Health Check**

**Method:** `GET`  
**URL:** `http://localhost:8000/health`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/health
```

**Expected Response:**
```json
{
    "status": "ok"
}
```

---

### **2. Upload PDF**

**Method:** `POST`  
**URL:** `http://localhost:8000/upload`  
**Headers:** None  
**Body:** `form-data`
- Key: `file`
- Type: `File`
- Value: Select your PDF file

**Curl Command:**
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@Behavioural_Psychology_and_Neuroscience.pdf"
```

**Expected Response:**
```json
{
    "message": "Uploaded, parsed, and embedded Behavioural_Psychology_and_Neuroscience.pdf",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "success": true,
    "chunks_created": 15,
    "training_triggered": true,
    "directories_created": ["pdfs_dir", "chunks_dir", "faiss_dir", "models_dir", "cache_dir", "logs_dir", "temp_dir"]
}
```

**Test Steps:**
1. Replace `Behavioural_Psychology_and_Neuroscience.pdf` with your actual PDF filename
2. Run the curl command
3. Note the `pdf_name` from response for other tests

---

### **3. List Available PDFs**

**Method:** `GET`  
**URL:** `http://localhost:8000/pdfs`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/pdfs
```

**Expected Response:**
```json
{
    "pdf_names": ["Behavioural Psychology and Neuroscience", "Cognitive Development"]
}
```

---

### **4. Generate Answer (Unified with Automatic Caching)**

**Method:** `POST`  
**URL:** `http://localhost:8000/answer`  
**Headers:** 
```
Content-Type: application/json
```
**Body:** `raw` (JSON)

**Curl Command:**
```bash
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is behavioral psychology?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'
```

**For Different PDFs, Change the pdf_name:**

**Cognitive Development PDF:**
```bash
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive development?",
    "pdf_name": "Cognitive Development",
    "top_k": 10
  }'
```

**Research Methods PDF:**
```bash
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What are research methods?",
    "pdf_name": "Research Methods",
    "top_k": 10
  }'
```

**Expected Response (First Query - Cache Miss):**
```json
{
    "answer": "Behavioral psychology is the study of how behavior is learned and modified through experience. It focuses on observable behaviors and the environmental factors that influence them...",
    "success": true,
    "cached": false,
    "generation_time": 28.5,
    "total_time": 28.7,
    "access_count": 1,
    "chunks_used": 10,
    "query_hash": "a1b2c3d4e5f6..."
}
```

**Expected Response (Repeated Query - Cache Hit):**
```json
{
    "answer": "Behavioral psychology is the study of how behavior is learned and modified through experience...",
    "success": true,
    "cached": true,
    "generation_time": 28.5,
    "total_time": 0.085,
    "access_count": 2,
    "chunks_used": 10,
    "query_hash": "a1b2c3d4e5f6..."
}
```

**Performance:** 
- First query: 25-35 seconds (cache miss)
- Repeated query: 0.1 seconds (cache hit)

**Operation Sequence:**
1. ✅ Check cache first
2. ✅ If cache hit, return cached answer immediately
3. ✅ If cache miss, generate new answer and cache it
4. ✅ Return unified response with cache status

---

### **5. Check Training Status**

**Method:** `GET`  
**URL:** `http://localhost:8000/training/immediate/status`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/training/immediate/status
```

**Expected Response:**
```json
{
    "success": true,
    "status": {
        "is_training": false,
        "last_training_time": "2024-01-15T10:30:00",
        "min_training_interval_minutes": 5,
        "model_is_finetuned": false,
        "queue_size": 0
    }
}
```

---

### **6. Trigger Manual Training**

**Method:** `POST`  
**URL:** `http://localhost:8000/training/immediate/trigger`  
**Headers:** 
```
Content-Type: application/json
```
**Body:** `raw` (JSON)

**Curl Command:**
```bash
curl -X POST http://localhost:8000/training/immediate/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "pdf_name": "Behavioural Psychology and Neuroscience"
  }'
```

**For Different PDFs:**
```bash
# Cognitive Development
curl -X POST http://localhost:8000/training/immediate/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "pdf_name": "Cognitive Development"
  }'

# Research Methods
curl -X POST http://localhost:8000/training/immediate/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "pdf_name": "Research Methods"
  }'
```

**Expected Response:**
```json
{
    "success": true,
    "message": "Immediate training triggered for PDF: Behavioural Psychology and Neuroscience"
}
```

---

### **7. Check Training Queue**

**Method:** `GET`  
**URL:** `http://localhost:8000/training/immediate/queue`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/training/immediate/queue
```

**Expected Response:**
```json
{
    "success": true,
    "queue_size": 1,
    "status": "active"
}
```

---

### **8. Get Cache Statistics**

**Method:** `GET`  
**URL:** `http://localhost:8000/cache/stats`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/cache/stats
```

**Expected Response:**
```json
{
    "success": true,
    "stats": {
        "total_cached_answers": 5,
        "total_cache_accesses": 12,
        "average_generation_time": 28.5,
        "top_queries": [
            {
                "query": "What is behavioral psychology?",
                "access_count": 3,
                "pdf": "Behavioural Psychology and Neuroscience"
            }
        ]
    }
}
```

---

### **9. Clear Cache**

**Method:** `POST`  
**URL:** `http://localhost:8001/cache/clear`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X POST http://localhost:8001/cache/clear
```

**Expected Response:**
```json
{
    "success": true,
    "message": "Cleared 5 cached answers"
}
```

---

### **10. Check Model Status**

**Method:** `GET`  
**URL:** `http://localhost:8001/model/status`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/model/status
```

**Expected Response (Before Fine-tuning):**
```json
{
    "success": true,
    "model_status": {
        "model_type": "base",
        "is_finetuned": false,
        "base_model": "google/flan-t5-large",
        "last_trained_pdf": "none",
        "last_updated": "never",
        "model_files_count": 0,
        "model_files": [],
        "use_lora": false,
        "lora_rank": 16,
        "lora_alpha": 32,
        "status": "ready_for_training"
    }
}
```

**Expected Response (After Incremental Fine-tuning):**
```json
{
    "success": true,
    "model_status": {
        "model_type": "incremental-fine-tuned",
        "is_finetuned": true,
        "base_model": "google/flan-t5-large",
        "last_trained_pdf": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
        "last_updated": "2024-01-15T10:30:00",
        "model_files_count": 2,
        "model_files": ["pytorch_model.bin", "config.json"],
        "use_lora": true,
        "lora_rank": 16,
        "lora_alpha": 32,
        "status": "incremental_training_active",
        "total_training_sessions": 3,
        "training_history": [
            {
                "pdf_name": "COGNITIVE_DEVELOPMENT",
                "timestamp": "2024-01-15T09:00:00",
                "chunks_used": 120,
                "training_type": "incremental",
                "model_version": 1
            },
            {
                "pdf_name": "RESEARCH_METHODS",
                "timestamp": "2024-01-15T09:30:00",
                "chunks_used": 95,
                "training_type": "incremental",
                "model_version": 2
            },
            {
                "pdf_name": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
                "timestamp": "2024-01-15T10:30:00",
                "chunks_used": 146,
                "training_type": "incremental",
                "model_version": 3
            }
        ]
    }
}
```

---

### **11. Check Complete Training History**

**Method:** `GET`  
**URL:** `http://localhost:8001/model/training-history`  
**Headers:** None  
**Body:** None  

**Curl Command:**
```bash
curl -X GET http://localhost:8000/model/training-history
```

**Expected Response:**
```json
{
    "success": true,
    "training_history": {
        "total_training_sessions": 3,
        "total_chunks_trained": 361,
        "unique_pdfs_trained": 3,
        "model_type": "flan_t5_incremental_finetuned",
        "base_model": "google/flan-t5-large",
        "last_training": {
            "pdf_name": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
            "timestamp": "2024-01-15T10:30:00",
            "chunks_used": 146,
            "training_type": "incremental",
            "model_version": 3
        },
        "recent_sessions": [
            {
                "pdf_name": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
                "timestamp": "2024-01-15T10:30:00",
                "chunks_used": 146,
                "training_type": "incremental",
                "model_version": 3
            },
            {
                "pdf_name": "RESEARCH_METHODS",
                "timestamp": "2024-01-15T09:30:00",
                "chunks_used": 95,
                "training_type": "incremental",
                "model_version": 2
            }
        ],
        "complete_history": [
            {
                "pdf_name": "COGNITIVE_DEVELOPMENT",
                "timestamp": "2024-01-15T09:00:00",
                "chunks_used": 120,
                "training_type": "incremental",
                "model_version": 1
            },
            {
                "pdf_name": "RESEARCH_METHODS",
                "timestamp": "2024-01-15T09:30:00",
                "chunks_used": 95,
                "training_type": "incremental",
                "model_version": 2
            },
            {
                "pdf_name": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
                "timestamp": "2024-01-15T10:30:00",
                "chunks_used": 146,
                "training_type": "incremental",
                "model_version": 3
            }
        ],
        "training_statistics": {
            "average_chunks_per_session": 120.33,
            "most_trained_pdf": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
            "first_training": {
                "pdf_name": "COGNITIVE_DEVELOPMENT",
                "timestamp": "2024-01-15T09:00:00",
                "chunks_used": 120,
                "training_type": "incremental",
                "model_version": 1
            },
            "last_training": {
                "pdf_name": "ABNORMAL_PSYCHOLOGY_AND_MENTAL_DISORDERS_",
                "timestamp": "2024-01-15T10:30:00",
                "chunks_used": 146,
                "training_type": "incremental",
                "model_version": 3
            }
        }
    }
}
```

---

## 🧪 **Testing Scenarios**

### **Scenario 1: Complete Upload and Query Flow**

```bash
# 1. Health Check
curl -X GET http://localhost:8000/health

# 2. Upload PDF
curl -X POST http://localhost:8000/upload \
  -F "file=@Behavioural_Psychology_and_Neuroscience.pdf"

# 3. List PDFs
curl -X GET http://localhost:8000/pdfs

# 4. Generate Answer (First time - Cache Miss)
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is behavioral psychology?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

# 5. Check Training Status
curl -X GET http://localhost:8000/training/immediate/status

# 6. Generate Same Answer (Cache Hit)
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is behavioral psychology?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'
```

### **Scenario 2: Cache Performance Testing**

```bash
# 1. Generate Answer (Cache Miss)
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive behavioral therapy?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

# 2. Generate Same Answer Again (Cache Hit)
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive behavioral therapy?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

# 3. Check Cache Stats
curl -X GET http://localhost:8000/cache/stats

# 4. Clear Cache
curl -X POST http://localhost:8000/cache/clear

# 5. Generate Answer Again (Cache Miss)
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive behavioral therapy?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'
```

### **Scenario 3: Training Monitoring**

```bash
# 1. Upload PDF (triggers training)
curl -X POST http://localhost:8000/upload \
  -F "file=@Cognitive_Development.pdf"

# 2. Check Training Queue
curl -X GET http://localhost:8000/training/immediate/queue

# 3. Check Training Status
curl -X GET http://localhost:8000/training/immediate/status

# 4. Wait 5 minutes, then check status again
curl -X GET http://localhost:8000/training/immediate/status

# 5. Manual training trigger
curl -X POST http://localhost:8000/training/immediate/trigger \
  -H "Content-Type: application/json" \
  -d '{
    "pdf_name": "Cognitive Development"
  }'
```

### **Scenario 4: Multiple PDF Testing**

```bash
# Upload different PDFs
curl -X POST http://localhost:8000/upload \
  -F "file=@Behavioural_Psychology_and_Neuroscience.pdf"

curl -X POST http://localhost:8000/upload \
  -F "file=@Cognitive_Development.pdf"

curl -X POST http://localhost:8000/upload \
  -F "file=@Research_Methods.pdf"

# Test answers for each PDF
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is behavioral psychology?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive development?",
    "pdf_name": "Cognitive Development",
    "top_k": 10
  }'

curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What are research methods?",
    "pdf_name": "Research Methods",
    "top_k": 10
  }'
```

---

## 📊 **Performance Testing**

### **Expected Response Times:**

| Endpoint | First Call | Subsequent Calls | Cached Calls |
|----------|------------|------------------|--------------|
| `/health` | < 1s | < 1s | N/A |
| `/upload` | 5-10s | 5-10s | N/A |
| `/answer` | 25-35s | 0.1s | 0.1s |
| `/training/*` | < 1s | < 1s | N/A |
| `/cache/*` | < 1s | < 1s | N/A |

### **Test Queries for Different PDFs:**

**For "Behavioural Psychology and Neuroscience" PDF:**
```bash
# Basic concepts
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is behavioral psychology?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

# Specific therapies
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What is cognitive behavioral therapy?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'

# Neuroscience aspects
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "How does the brain influence behavior?",
    "pdf_name": "Behavioural Psychology and Neuroscience",
    "top_k": 10
  }'
```

**For "Cognitive Development" PDF:**
```bash
# Development stages
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What are the stages of cognitive development?",
    "pdf_name": "Cognitive Development",
    "top_k": 10
  }'

# Piaget's theory
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "Explain Piaget's theory of cognitive development",
    "pdf_name": "Cognitive Development",
    "top_k": 10
  }'
```

**For "Research Methods" PDF:**
```bash
# Research types
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "What are the main research methods in psychology?",
    "pdf_name": "Research Methods",
    "top_k": 10
  }'

# Experimental design
curl -X POST http://localhost:8000/answer \
  -H "Content-Type: application/json" \
  -d '{
    "user_query": "How do you design a psychological experiment?",
    "pdf_name": "Research Methods",
    "top_k": 10
  }'
```

---

## 🔧 **Troubleshooting**

### **Common Issues:**

1. **Connection Refused**
   - Ensure server is running: `python run_server.py`
   - Check URL: `http://localhost:8000`

2. **PDF Upload Fails**
   - Ensure PDF file exists
   - Check file size (should be reasonable)
   - Verify PDF is not corrupted

3. **Answer Generation Takes Too Long**
   - Normal for first query: 25-35 seconds
   - Check server logs for errors
   - Ensure FAISS index was created

4. **Training Not Triggered**
   - Check training status endpoint
   - Verify PDF was uploaded successfully
   - Check server logs for training errors

### **Error Responses:**

**404 - PDF Not Found:**
```json
{
    "error": "FAISS index not found for PDF: test_course"
}
```

**500 - Server Error:**
```json
{
    "error": "Internal server error details"
}
```

**400 - Bad Request:**
```json
{
    "error": "No file selected for upload."
}
```

---

## 📝 **Postman Collection Export**

You can create a Postman collection with all these requests. Here's the structure:

```
Semantic QA System Tests/
├── Health Check
├── Upload PDF
├── List PDFs
├── Generate Answer (Unified with Caching)
├── Training Status
├── Trigger Training
├── Training Queue
├── Cache Statistics
└── Clear Cache
```

**Direct URLs (No Environment Variables Needed):**
- Base URL: `http://localhost:8000`
- All endpoints use direct URLs as shown in the curl commands above

**PDF Name Examples:**
- `"Behavioural Psychology and Neuroscience"`
- `"Cognitive Development"`
- `"Research Methods"`
- `"Abnormal Psychology and Mental Disorders"`

This guide provides complete curl-based testing without any environment variable setup! 🚀
