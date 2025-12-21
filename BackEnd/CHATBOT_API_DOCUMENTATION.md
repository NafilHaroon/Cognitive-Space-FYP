# Chatbot API Documentation

## Overview

The chatbot system has been completely separated into two distinct types:
- **Course-specific Chatbot**: Provides answers based on specific course content
- **Global Mental Health Assistant**: Provides general mental health support

## Database Collections

### Course Chat Messages
- **Collection**: `course_chat_messages`
- **Purpose**: Stores all course-specific chatbot interactions
- **Fields**:
  - `courseId` (string, required): ID of the course
  - `userId` (string, required): ID of the user
  - `userQuery` (string, required): User's question
  - `botResponse` (string, required): Bot's answer
  - `courseTitle` (string): Title of the course
  - `source` (string): Always "Course-specific Chatbot"
  - `timestamp` (timestamp): When the message was sent

### Global Chat Messages
- **Collection**: `global_chat_messages`
- **Purpose**: Stores all global assistant interactions
- **Fields**:
  - `userId` (string, required): ID of the user
  - `userQuery` (string, required): User's question
  - `botResponse` (string, required): Bot's answer
  - `source` (string): Always "Global Assistant"
  - `timestamp` (timestamp): When the message was sent

## API Endpoints

### Course-Specific Chatbot

#### 1. Get Course Chatbot Answer
- **Endpoint**: `POST /api/chatbot/course-answer`
- **Authentication**: Required
- **Body**:
  ```json
  {
    "courseId": "string",
    "userQuery": "string"
  }
  ```
- **Response**:
  ```json
  {
    "answer": "string",
    "source": "Course-specific Chatbot",
    "courseTitle": "string",
    "courseId": "string"
  }
  ```
- **Notes**: 
  - User must have purchased the course
  - Course must have chatbot functionality enabled

#### 2. Get Available Chatbot Courses
- **Endpoint**: `GET /api/chatbot/available-courses`
- **Authentication**: Required
- **Response**:
  ```json
  {
    "availableCourses": [
      {
        "id": "string",
        "title": "string",
        "type": "string",
        "chatbot_index": "string"
      }
    ]
  }
  ```

#### 3. Get Course Chat History
- **Endpoint**: `GET /api/chatbot/course-history?courseId=string&limit=number`
- **Authentication**: Required
- **Query Parameters**:
  - `courseId` (required): ID of the course
  - `limit` (optional): Number of messages to return (default: 50)
- **Response**:
  ```json
  {
    "courseChatHistory": [
      {
        "id": "string",
        "courseId": "string",
        "userId": "string",
        "userQuery": "string",
        "botResponse": "string",
        "courseTitle": "string",
        "source": "string",
        "timestamp": "date"
      }
    ],
    "courseId": "string",
    "totalMessages": "number"
  }
  ```

#### 4. Store Course Chat Message
- **Endpoint**: `POST /api/chatbot/store-course-message`
- **Authentication**: Required
- **Body**:
  ```json
  {
    "courseId": "string",
    "userQuery": "string",
    "botResponse": "string",
    "courseTitle": "string"
  }
  ```

### Global Assistant

#### 1. Get Global Assistant Answer
- **Endpoint**: `POST /api/chatbot/global-answer`
- **Authentication**: Required
- **Body**:
  ```json
  {
    "userQuery": "string"
  }
  ```
- **Response**:
  ```json
  {
    "answer": "string",
    "source": "Global Assistant"
  }
  ```

#### 2. Get Global Chat History
- **Endpoint**: `GET /api/chatbot/global-history?limit=number`
- **Authentication**: Required
- **Query Parameters**:
  - `limit` (optional): Number of messages to return (default: 50)
- **Response**:
  ```json
  {
    "globalChatHistory": [
      {
        "id": "string",
        "userId": "string",
        "userQuery": "string",
        "botResponse": "string",
        "source": "string",
        "timestamp": "date"
      }
    ],
    "totalMessages": "number"
  }
  ```

#### 3. Store Global Chat Message
- **Endpoint**: `POST /api/chatbot/store-global-message`
- **Authentication**: Required
- **Body**:
  ```json
  {
    "userQuery": "string",
    "botResponse": "string"
  }
  ```

### Combined Endpoints

#### 1. Get All Chat History
- **Endpoint**: `GET /api/chatbot/all-history?limit=number`
- **Authentication**: Required
- **Query Parameters**:
  - `limit` (optional): Number of messages to return (default: 50)
- **Response**:
  ```json
  {
    "allChatHistory": [
      {
        "id": "string",
        "userId": "string",
        "userQuery": "string",
        "botResponse": "string",
        "source": "string",
        "timestamp": "date",
        "type": "course|global",
        "courseId": "string",
        "courseTitle": "string"
      }
    ],
    "totalMessages": "number"
  }
  ```

### Admin Analytics (Admin Only)

#### 1. Course Chatbot Analytics
- **Endpoint**: `GET /api/chatbot/course-analytics?startDate=string&endDate=string&courseId=string`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `startDate` (optional): Start date filter
  - `endDate` (optional): End date filter
  - `courseId` (optional): Specific course filter
- **Response**:
  ```json
  {
    "analytics": {
      "totalCourseMessages": "number",
      "courseUsage": {},
      "popularCourseQueries": {},
      "dailyCourseUsage": {},
      "courseEngagement": {}
    }
  }
  ```

#### 2. Global Chatbot Analytics
- **Endpoint**: `GET /api/chatbot/global-analytics?startDate=string&endDate=string`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `startDate` (optional): Start date filter
  - `endDate` (optional): End date filter
- **Response**:
  ```json
  {
    "analytics": {
      "totalGlobalMessages": "number",
      "popularGlobalQueries": {},
      "dailyGlobalUsage": {},
      "userEngagement": {}
    }
  }
  ```

#### 3. Comprehensive Analytics
- **Endpoint**: `GET /api/chatbot/comprehensive-analytics?startDate=string&endDate=string`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `startDate` (optional): Start date filter
  - `endDate` (optional): End date filter
- **Response**:
  ```json
  {
    "analytics": {
      "totalMessages": "number",
      "courseMessages": "number",
      "globalMessages": "number",
      "popularCourses": {},
      "popularQueries": {},
      "dailyUsage": {},
      "userEngagement": {}
    }
  }
  ```

## Key Features

### Security & Access Control
- **Course Access**: Users can only access course chatbot if they've purchased the course
- **Authentication**: All endpoints require valid authentication
- **Admin Protection**: Analytics endpoints require admin role

### Data Separation
- **Complete Isolation**: Course and global messages are stored in separate collections
- **Independent Analytics**: Separate analytics for each chatbot type
- **Flexible Queries**: Can query course-specific or global data independently

### Performance Optimizations
- **Indexed Queries**: Efficient database queries with proper indexing
- **Pagination**: Limit parameter for large result sets
- **Sorted Results**: Messages ordered by timestamp (most recent first)

### Error Handling
- **Validation**: Comprehensive input validation
- **Access Control**: Proper permission checking
- **Graceful Errors**: Meaningful error messages

## Migration Notes

### From Old Structure
- Old `chat_history` collection is no longer used
- Old `getChatHistory` function replaced with specific functions
- Old `storeChatMessage` function replaced with specific functions
- Old `getChatbotAnalytics` function replaced with specific analytics functions

### New Collections
- `course_chat_messages`: For course-specific interactions
- `global_chat_messages`: For global assistant interactions

### Updated Endpoints
- `/api/chatbot/history` → `/api/chatbot/course-history` or `/api/chatbot/global-history`
- `/api/chatbot/store-message` → `/api/chatbot/store-course-message` or `/api/chatbot/store-global-message`
- `/api/chatbot/analytics` → `/api/chatbot/course-analytics`, `/api/chatbot/global-analytics`, or `/api/chatbot/comprehensive-analytics`

## Usage Examples

### Frontend Integration

#### Course Chatbot
```javascript
// Get course answer
const response = await fetch('/api/chatbot/course-answer', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    courseId: 'course123',
    userQuery: 'What is cognitive behavioral therapy?'
  })
});

// Get course history
const history = await fetch('/api/chatbot/course-history?courseId=course123&limit=20', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

#### Global Assistant
```javascript
// Get global answer
const response = await fetch('/api/chatbot/global-answer', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: JSON.stringify({
    userQuery: 'I feel anxious today'
  })
});

// Get global history
const history = await fetch('/api/chatbot/global-history?limit=20', {
  headers: { 'Authorization': `Bearer ${token}` }
});
```

#### Combined History
```javascript
// Get all chat history
const allHistory = await fetch('/api/chatbot/all-history?limit=50', {
  headers: { 'Authorization': `Bearer ${token}` }
});
``` 