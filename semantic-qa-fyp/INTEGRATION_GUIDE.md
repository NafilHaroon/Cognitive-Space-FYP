# Semantic AI Chatbot Integration Guide

## Overview
This document explains the seamless integration between the Python semantic server, Node.js backend, and React frontend for the AI-powered course chatbot system.

## Architecture Flow

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Node.js        │    │   Python        │
│   (React)       │◄──►│   Backend        │◄──►│   Semantic      │
│                 │    │                  │    │   Server        │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 1. Course Upload Workflow

### Step 1: Professional Uploads Course
- Frontend sends course data + PDF file to Node.js backend
- Node.js uploads PDF to Cloudinary for storage
- Node.js sends PDF to Python semantic server for processing

### Step 2: Python Server Processing
```python
# POST /upload endpoint
@app.post("/upload")
def upload_pdf(file: UploadFile = File(...)):
    # 1. Save PDF to local storage
    # 2. Parse PDF into intelligent chunks
    # 3. Generate semantic embeddings
    # 4. Create FAISS index
    # 5. Return pdf_name for database storage
```

### Step 3: Database Storage
```javascript
// Node.js stores course info with chatbot data
const courseData = {
  title,
  storage_url: uploadResult.secure_url,  // Cloudinary URL for preview
  chatbot_index: chatbotUploadResult.index_name,
  pdf_name: chatbotUploadResult.pdf_name,  // Key for chatbot queries
  // ... other fields
};
```

## 2. Course Preview & Access Control

### Frontend Preview Logic
```javascript
// CourseDetailPage.jsx
const renderPreview = () => {
  if (accessLevel === 'full') {
    // Full access: Show complete PDF/video
    return <FullCourseViewer url={courseData.storage_url} />;
  } else {
    // Preview access: Show limited content
    return <PreviewViewer url={courseData.storage_url} />;
  }
};
```

### Access Control
- **Unpurchased courses**: Limited preview (2 pages PDF, 30s video)
- **Purchased courses**: Full access + chatbot enabled
- **Chatbot access**: Only for purchased PDF courses

## 3. Chatbot Query Workflow

### Step 1: User Submits Query
```javascript
// Frontend sends query with courseId
await dispatch(submitChatbotQuery({
  userQuery: "What is cognitive behavioral therapy?",
  courseId: "course_123"
}));
```

### Step 2: Backend Validation
```javascript
// Node.js validates purchase and gets PDF name
const courseData = await db.collection('courses').doc(courseId).get();
if (!userData.purchased_courses.includes(courseId)) {
  return res.status(403).json({ error: 'Course must be purchased' });
}

// Extract pdf_name for chatbot query
const pdf_name = courseData.data().pdf_name;
```

### Step 3: Python Server Query
```javascript
// Node.js sends query to Python server
const chatbotResponse = await fetch('http://localhost:8000/answer', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    user_query: userQuery,
    pdf_name: courseData.pdf_name  // Key identifier
  })
});
```

### Step 4: Semantic Processing
```python
@app.post("/answer")
def answer_endpoint(request: AnswerRequest):
    # 1. Load FAISS index using pdf_name
    # 2. Perform semantic search
    # 3. Generate answer with FLAN-T5
    # 4. Return comprehensive response
```

## 4. Key Integration Points

### PDF Name Consistency
- **Upload**: Python server generates unique `pdf_name`
- **Storage**: Node.js stores `pdf_name` in Firestore
- **Query**: Frontend sends `courseId`, backend fetches `pdf_name`
- **Chatbot**: Python server uses `pdf_name` to load correct index

### File Storage Strategy
- **Course Content**: Cloudinary (for preview/full access)
- **Chatbot Data**: Local FAISS indexes + metadata
- **Database**: Firestore (course info + user data)

### Error Handling
- **PDF Processing Failures**: Continue course creation, log errors
- **Chatbot Unavailable**: Graceful fallback, user notification
- **Index Missing**: Clear error messages, admin alerts

## 5. Testing the Integration

### Run Integration Test
```bash
cd semantic-qa-fyp
python test_integration.py
```

### Manual Testing Steps
1. **Start Python Server**
   ```bash
   cd semantic-qa-fyp
   
   # Option 1: Use the enhanced startup script
   python start_server.py
   
   # Option 2: Use the simple startup script
   python run_server.py
   
   # Option 3: Direct server start (if imports work)
   python src/server.py
   ```

2. **Upload Course via Frontend**
   - Professional uploads PDF course
   - Verify `pdf_name` is stored in database

3. **Test Preview Access**
   - Unpurchased user sees limited preview
   - Purchased user sees full content

4. **Test Chatbot**
   - Purchased user can access chatbot
   - Verify queries return relevant answers

## 6. Configuration

### Environment Variables
```bash
# Node.js Backend
CHATBOT_API_URL=http://localhost:8000

# Python Server
FAISS_INDEX_DIR=faiss_indexes
CHUNKS_DIR=chunks
PDFS_DIR=semantic-qa-fyp/pdfs
```

### Port Configuration
- **Python Server**: `localhost:8000`
- **Node.js Backend**: `localhost:5000` (or configured port)
- **Frontend**: `localhost:3000` (or configured port)

## 7. Troubleshooting

### Common Issues

#### Python Server Not Starting
```bash
# Check dependencies
pip install -r requirements.txt

# Check port availability
netstat -an | grep 8000

# Try different startup methods:
python run_server.py          # Simple startup
python start_server.py        # Enhanced startup with checks
python src/server.py          # Direct server start
```

#### Import Errors
```bash
# If you get relative import errors:
# Make sure you're running from the semantic-qa-fyp directory
cd semantic-qa-fyp

# Use the startup scripts that handle path issues:
python run_server.py
```

#### FAISS Index Not Found
```bash
# Verify directory structure
ls -la semantic-qa-fyp/faiss_indexes/

# Check if index was created during upload
ls -la semantic-qa-fyp/chunks/
```

#### Chatbot Queries Failing
```bash
# Check server logs
# Verify PDF name in database
# Check if course has chatbot_index and pdf_name
```

### Debug Mode
```python
# Enable detailed logging in server.py
import logging
logging.basicConfig(level=logging.DEBUG)
```

## 8. Performance Considerations

### Optimization Strategies
- **FAISS Index Caching**: Keep indexes in memory
- **Batch Processing**: Process multiple PDFs simultaneously
- **Response Caching**: Cache common queries
- **Async Processing**: Non-blocking PDF processing

### Scalability
- **Multiple Workers**: Scale Python server instances
- **Load Balancing**: Distribute chatbot requests
- **Database Indexing**: Optimize Firestore queries
- **CDN Integration**: Cloudinary for global content delivery

## 9. Security Considerations

### Access Control
- **Purchase Verification**: Required for chatbot access
- **Course Ownership**: Professionals can only modify their courses
- **Admin Controls**: Admin approval for course publication

### Data Protection
- **PDF Storage**: Secure Cloudinary URLs
- **User Data**: Firestore security rules
- **API Security**: Rate limiting and validation

## 10. Monitoring & Analytics

### Metrics to Track
- **Upload Success Rate**: PDF processing success
- **Query Response Time**: Chatbot performance
- **User Engagement**: Chatbot usage patterns
- **Error Rates**: System reliability

### Logging
```python
# Python server logging
import logging
logger = logging.getLogger(__name__)
logger.info(f"Processing PDF: {pdf_name}")
logger.error(f"Index creation failed: {error}")
```

## Conclusion

The integration provides a seamless user experience where:
1. **Course content** is stored in Cloudinary for reliable access
2. **Chatbot functionality** is powered by local semantic AI processing
3. **Access control** is enforced at multiple levels
4. **PDF names** are consistently managed throughout the pipeline
5. **Error handling** ensures graceful degradation

This architecture ensures that users get fast course previews from Cloudinary while maintaining the sophisticated AI capabilities of the local semantic server for chatbot interactions.
