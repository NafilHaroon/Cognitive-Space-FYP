# Professional Certification Upload API Documentation

## Overview

The certification upload system allows professionals to upload their PDF certifications to Cloudinary during registration and profile management. The system includes admin verification capabilities and comprehensive tracking.

## Database Collections

### Professionals Collection
- **Collection**: `professionals`
- **Purpose**: Stores professional-specific data including certification information
- **Fields**:
  - `bio` (string): Professional biography
  - `certification_url` (string): Cloudinary URL of uploaded PDF
  - `certification_public_id` (string): Cloudinary public ID for file management
  - `certification_uploaded_at` (timestamp): When certification was uploaded
  - `isVerified` (boolean): Whether certification has been verified by admin
  - `verification_notes` (string): Admin notes during verification
  - `verified_by` (string): Admin UID who verified the certification
  - `verified_at` (timestamp): When certification was verified
  - `stripe_account_id` (string): Stripe account for payments
  - `wallet_balance` (number): Current wallet balance
  - `transaction_history` (array): Payment transaction history
  - `createdAt` (timestamp): When professional profile was created
  - `updatedAt` (timestamp): When profile was last updated

### Verification Logs Collection
- **Collection**: `verification_logs`
- **Purpose**: Tracks all certification verification actions by admins
- **Fields**:
  - `professional_id` (string): UID of the professional
  - `admin_id` (string): UID of the admin who performed the action
  - `action` (string): 'verified' or 'rejected'
  - `notes` (string): Admin notes about the verification
  - `timestamp` (timestamp): When the action was performed

## API Endpoints

### Professional Endpoints

#### 1. Upload Certification
- **Endpoint**: `POST /api/auth/upload-certification`
- **Authentication**: Required
- **Content-Type**: `multipart/form-data`
- **Body**:
  - `certification` (file): PDF file (max 10MB)
- **Response**:
  ```json
  {
    "message": "Certification uploaded successfully",
    "certification": {
      "url": "https://res.cloudinary.com/...",
      "public_id": "certifications/certification_1234567890",
      "size": 2048576,
      "uploaded_at": "2024-01-15T10:30:00.000Z"
    }
  }
  ```
- **Notes**: 
  - Only professionals can upload certifications
  - Old certification is automatically deleted when new one is uploaded
  - Verification status is reset to false when new certification is uploaded

#### 2. Delete Certification
- **Endpoint**: `DELETE /api/auth/delete-certification`
- **Authentication**: Required
- **Response**:
  ```json
  {
    "message": "Certification deleted successfully"
  }
  ```
- **Notes**: 
  - Only professionals can delete their own certifications
  - Deletes file from Cloudinary and clears database fields

#### 3. Get Certification Status
- **Endpoint**: `GET /api/auth/certification-status`
- **Authentication**: Required
- **Response**:
  ```json
  {
    "certification": {
      "url": "https://res.cloudinary.com/...",
      "isVerified": false,
      "uploaded_at": "2024-01-15T10:30:00.000Z",
      "verification_status": "pending"
    }
  }
  ```

### Admin Endpoints

#### 1. Get All Professionals
- **Endpoint**: `GET /api/admin/professionals?limit=50&offset=0&status=verified`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `limit` (optional): Number of professionals to return (default: 50)
  - `offset` (optional): Number of professionals to skip (default: 0)
  - `status` (optional): Filter by verification status ('verified', 'pending')
- **Response**:
  ```json
  {
    "professionals": [
      {
        "uid": "string",
        "name": "string",
        "email": "string",
        "bio": "string",
        "certification_url": "string",
        "isVerified": false,
        "certification_uploaded_at": "timestamp",
        "createdAt": "timestamp",
        "updatedAt": "timestamp"
      }
    ]
  }
  ```

#### 2. Get Professional Details
- **Endpoint**: `GET /api/admin/professionals/:professionalId`
- **Authentication**: Required (Admin)
- **Response**:
  ```json
  {
    "professional": {
      "uid": "string",
      "name": "string",
      "email": "string",
      "bio": "string",
      "certification_url": "string",
      "certification_public_id": "string",
      "isVerified": false,
      "certification_uploaded_at": "timestamp",
      "createdAt": "timestamp",
      "updatedAt": "timestamp"
    }
  }
  ```

#### 3. Verify Professional
- **Endpoint**: `PUT /api/admin/professionals/:professionalId/verify`
- **Authentication**: Required (Admin)
- **Body**:
  ```json
  {
    "isVerified": true,
    "verificationNotes": "Certification appears valid and complete"
  }
  ```
- **Response**:
  ```json
  {
    "message": "Professional verified successfully",
    "professional": {
      "uid": "string",
      "isVerified": true,
      "verification_updated_at": "timestamp"
    }
  }
  ```

#### 4. Get Verification Logs
- **Endpoint**: `GET /api/admin/verification-logs?professionalId=string&limit=50`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `professionalId` (optional): Filter by specific professional
  - `limit` (optional): Number of logs to return (default: 50)
- **Response**:
  ```json
  {
    "logs": [
      {
        "id": "string",
        "professional_id": "string",
        "professional_name": "string",
        "admin_id": "string",
        "admin_name": "string",
        "action": "verified",
        "notes": "string",
        "timestamp": "timestamp"
      }
    ]
  }
  ```

#### 5. Get Certification Statistics
- **Endpoint**: `GET /api/admin/certification-stats?startDate=string&endDate=string`
- **Authentication**: Required (Admin)
- **Query Parameters**:
  - `startDate` (optional): Start date for statistics
  - `endDate` (optional): End date for statistics
- **Response**:
  ```json
  {
    "stats": {
      "total_professionals": 150,
      "verified_professionals": 120,
      "pending_verification": 30,
      "with_certification": 140,
      "without_certification": 10,
      "recent_uploads": 15
    }
  }
  ```

## File Upload Configuration

### Multer Configuration
- **File Size Limit**: 10MB
- **Allowed File Types**: PDF only
- **Storage**: Memory storage (streams to Cloudinary)
- **Field Name**: `certification`

### Cloudinary Configuration
- **Resource Type**: Raw (for PDF files)
- **Folder**: `certifications`
- **Tags**: `['certification', 'pdf']`
- **Public ID Format**: `certification_{timestamp}`

## Security Features

### Access Control
- **Professional Access**: Users can only upload/delete their own certifications
- **Role Verification**: Only users with 'professional' role can upload certifications
- **Admin Protection**: All admin endpoints require admin role

### File Validation
- **File Type**: Only PDF files are accepted
- **File Size**: Maximum 10MB per file
- **Content Validation**: Multer middleware validates file type

### Data Integrity
- **Automatic Cleanup**: Old certifications are deleted when new ones are uploaded
- **Verification Tracking**: All verification actions are logged
- **Status Management**: Verification status is properly managed

## Error Handling

### Common Error Responses

#### File Upload Errors
```json
{
  "error": "No PDF file uploaded"
}
```

```json
{
  "error": "Only PDF files are allowed"
}
```

```json
{
  "error": "File too large. Maximum size is 10MB"
}
```

#### Access Control Errors
```json
{
  "error": "Only professionals can upload certifications"
}
```

```json
{
  "error": "Access denied. Admin role required"
}
```

#### Cloudinary Errors
```json
{
  "error": "Failed to upload certification. Please try again."
}
```

## Usage Examples

### Frontend Integration

#### Upload Certification
```javascript
const formData = new FormData();
formData.append('certification', pdfFile);

const response = await fetch('/api/auth/upload-certification', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: formData
});

const result = await response.json();
console.log('Upload result:', result);
```

#### Get Certification Status
```javascript
const response = await fetch('/api/auth/certification-status', {
  headers: { 'Authorization': `Bearer ${token}` }
});

const { certification } = await response.json();
console.log('Certification status:', certification);
```

#### Admin Verification
```javascript
const response = await fetch(`/api/admin/professionals/${professionalId}/verify`, {
  method: 'PUT',
  headers: { 
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    isVerified: true,
    verificationNotes: 'Certification verified successfully'
  })
});

const result = await response.json();
console.log('Verification result:', result);
```

### File Upload Component Example
```javascript
const handleFileUpload = async (event) => {
  const file = event.target.files[0];
  
  if (!file) return;
  
  // Validate file type
  if (file.type !== 'application/pdf') {
    alert('Please select a PDF file');
    return;
  }
  
  // Validate file size (10MB)
  if (file.size > 10 * 1024 * 1024) {
    alert('File size must be less than 10MB');
    return;
  }
  
  const formData = new FormData();
  formData.append('certification', file);
  
  try {
    const response = await fetch('/api/auth/upload-certification', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: formData
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Upload successful:', result);
    } else {
      const error = await response.json();
      console.error('Upload failed:', error);
    }
  } catch (error) {
    console.error('Upload error:', error);
  }
};
```

## Environment Variables

### Required Environment Variables
```env
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Database Indexes

### Recommended Firestore Indexes
```javascript
// For efficient querying of professionals by verification status
collection: 'professionals'
fields: ['isVerified', 'createdAt']

// For efficient querying of verification logs
collection: 'verification_logs'
fields: ['professional_id', 'timestamp']

// For efficient querying of verification logs by admin
collection: 'verification_logs'
fields: ['admin_id', 'timestamp']
```

## Best Practices

### File Management
- **Automatic Cleanup**: Always delete old files when uploading new ones
- **Error Handling**: Handle Cloudinary upload failures gracefully
- **File Validation**: Validate files on both frontend and backend

### Security
- **Access Control**: Always verify user roles and permissions
- **File Type Validation**: Strictly validate file types and sizes
- **Secure URLs**: Use Cloudinary secure URLs for file access

### Performance
- **Streaming**: Use streaming for large file uploads
- **Caching**: Consider caching frequently accessed certification URLs
- **Pagination**: Implement pagination for large datasets

### Monitoring
- **Logging**: Log all certification upload and verification activities
- **Error Tracking**: Monitor and track upload failures
- **Usage Analytics**: Track certification upload patterns 