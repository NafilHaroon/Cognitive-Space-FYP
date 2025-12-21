# 📁 File Management & Cloud Storage System Guide

## Overview
The Cognitive Space platform includes a comprehensive file management system built with Multer for file handling and Cloudinary for cloud storage. This system handles profile pictures, course materials (PDFs and videos), certifications, and other file types with proper validation and optimization.

## 🚀 Features

### File Types Supported
- **Images**: JPEG, PNG, GIF, WebP (profile pictures, course thumbnails)
- **PDFs**: Course materials, certifications, documents
- **Videos**: MP4, WebM, OGG, AVI, MOV, WMV (course content)

### File Management Features
- **File Validation**: Type, size, and format validation
- **Drag & Drop**: Enhanced frontend file upload experience
- **File Optimization**: Automatic image compression and format optimization
- **Cloud Storage**: Secure Cloudinary integration with CDN
- **Error Handling**: Comprehensive error handling and user feedback

## ⚙️ Configuration

### Environment Variables Required
```bash
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret

# File Upload Limits (optional - defaults are set)
MAX_PDF_SIZE=50MB
MAX_IMAGE_SIZE=10MB
MAX_VIDEO_SIZE=500MB
MAX_CERTIFICATION_SIZE=20MB
```

### File Size Limits
- **Profile Pictures**: 10MB maximum
- **PDFs**: 50MB maximum
- **Videos**: 500MB maximum
- **Certifications**: 20MB maximum

## 📧 File Upload Middleware

### Available Middleware Functions
```javascript
const { 
  uploadPDF,
  uploadImage,
  uploadCourseMaterial,
  uploadCertification,
  uploadMultiplePDFs,
  uploadMultipleImages,
  handleMulterError
} = require('../middleware/upload');
```

### Usage Examples
```javascript
// Single PDF upload
router.post('/upload-pdf', uploadPDF, controller.handlePDFUpload);

// Single image upload
router.post('/upload-image', uploadImage, controller.handleImageUpload);

// Course material upload (PDF or video)
router.post('/upload-course', uploadCourseMaterial, controller.handleCourseUpload);

// Certification upload
router.post('/upload-certification', uploadCertification, controller.handleCertificationUpload);

// Multiple file uploads
router.post('/upload-multiple', uploadMultiplePDFs, controller.handleMultipleUploads);
```

### Error Handling
```javascript
// Add error handling middleware after file upload
router.post('/upload', uploadPDF, handleMulterError, controller.handleUpload);
```

## ☁️ Cloudinary Integration

### Available Functions
```javascript
const {
  uploadPDFToCloudinary,
  uploadProfilePictureToCloudinary,
  uploadCourseMaterialToCloudinary,
  uploadCertificationToCloudinary,
  deletePDFFromCloudinary,
  deleteProfilePictureFromCloudinary,
  deleteCourseMaterialFromCloudinary,
  deleteCertificationFromCloudinary,
  getPDFInfoFromCloudinary,
  getImageInfoFromCloudinary,
  getVideoInfoFromCloudinary,
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
  getPDFDownloadUrl
} = require('../utils/cloudinary');
```

### Upload Examples
```javascript
// Upload profile picture
const result = await uploadProfilePictureToCloudinary(file, 'profile-pictures', {
  public_id: `user_${userId}_profile`
});

// Upload course material
const result = await uploadCourseMaterialToCloudinary(file, 'courses', {
  public_id: `course_${courseId}_${Date.now()}`
});

// Upload certification
const result = await uploadCertificationToCloudinary(file, 'certifications', {
  public_id: `cert_${userId}_${Date.now()}`
});
```

### File Optimization
```javascript
// Get optimized image URL
const optimizedUrl = getOptimizedImageUrl(publicId, {
  width: 400,
  height: 400,
  crop: 'fill',
  gravity: 'face'
});

// Get optimized video URL
const optimizedVideoUrl = getOptimizedVideoUrl(publicId, {
  quality: 'auto',
  fetch_format: 'auto'
});

// Get PDF download URL
const downloadUrl = getPDFDownloadUrl(publicId);
```

## 🎨 Frontend Components

### Enhanced File Input
```jsx
import Form from '../components/ui/Form';

<Form.FileInput
  accept=".pdf,.doc,.docx"
  label="Upload Document"
  helperText="PDF, Word documents up to 10MB"
  maxSize={10 * 1024 * 1024}
  onChange={handleFileChange}
  error={fileError}
/>
```

### PDF Viewer
```jsx
import PDFViewer from '../components/ui/PDFViewer';

<PDFViewer
  src={pdfUrl}
  title="Course Material"
  showControls={true}
  allowDownload={true}
  onPageChange={handlePageChange}
/>
```

### Image Display
```jsx
import ImageDisplay from '../components/ui/ImageDisplay';

<ImageDisplay
  src={imageUrl}
  alt="Profile Picture"
  showControls={true}
  allowDownload={true}
  allowZoom={true}
  maxHeight="400px"
  objectFit="cover"
/>
```

## 🔒 File Security & Validation

### File Type Validation
- **Images**: JPEG, PNG, GIF, WebP only
- **PDFs**: Application/PDF MIME type
- **Videos**: MP4, WebM, OGG, AVI, MOV, WMV
- **Certifications**: PDF only

### File Size Validation
- Automatic size checking before upload
- User-friendly error messages
- Configurable limits per file type

### Content Validation
- MIME type verification
- File extension validation
- Malicious file prevention

## 📱 File Upload Experience

### Drag & Drop Support
- Visual feedback during drag operations
- File type validation on drop
- Error handling for invalid files

### Progress Indicators
- Loading states during upload
- File size display
- Upload completion feedback

### Error Handling
- Clear error messages
- File validation feedback
- Retry mechanisms

## 🗂️ File Organization

### Cloudinary Folder Structure
```
cloudinary/
├── profile-pictures/
│   ├── user_123_profile.jpg
│   └── user_456_profile.png
├── courses/
│   ├── course_789_pdf.pdf
│   └── course_101_video.mp4
├── certifications/
│   ├── cert_user_123.pdf
│   └── cert_user_456.pdf
└── general/
    ├── documents/
    └── media/
```

### File Naming Convention
- **Profile Pictures**: `user_{userId}_profile_{timestamp}`
- **Course Materials**: `course_{courseId}_{timestamp}`
- **Certifications**: `cert_{userId}_{timestamp}`
- **General Files**: `{type}_{userId}_{timestamp}`

## 🚨 Error Handling

### Common Upload Errors
```javascript
// File too large
{
  error: 'File too large',
  details: 'The uploaded file exceeds the maximum allowed size.'
}

// Invalid file type
{
  error: 'Invalid file type',
  details: 'Only PDF files are allowed for this upload.'
}

// Too many files
{
  error: 'Too many files',
  details: 'You can only upload a limited number of files at once.'
}
```

### Error Handling Best Practices
```javascript
try {
  const result = await uploadFileToCloudinary(file);
  // Handle success
} catch (error) {
  console.error('Upload failed:', error);
  // Handle error gracefully
  // Don't fail the main operation if file upload fails
}
```

## 📊 File Management Operations

### File Deletion
```javascript
// Delete from Cloudinary
await deletePDFFromCloudinary(publicId);

// Update database references
await updateDatabaseRecord(fileId, { fileUrl: null });
```

### File Updates
```javascript
// Delete old file
if (oldPublicId) {
  await deleteFileFromCloudinary(oldPublicId);
}

// Upload new file
const newResult = await uploadFileToCloudinary(newFile);

// Update database
await updateDatabaseRecord(fileId, { 
  fileUrl: newResult.secure_url,
  publicId: newResult.public_id
});
```

### File Retrieval
```javascript
// Get file information
const fileInfo = await getPDFInfoFromCloudinary(publicId);

// Generate optimized URLs
const optimizedUrl = getOptimizedImageUrl(publicId, options);
```

## 🔧 Customization

### Custom File Filters
```javascript
const customFilter = (req, file, cb) => {
  // Custom validation logic
  if (customValidation(file)) {
    cb(null, true);
  } else {
    cb(new Error('Custom validation failed'), false);
  }
};

const customUpload = multer({
  storage: storage,
  fileFilter: customFilter,
  limits: { fileSize: customSize }
});
```

### Custom Cloudinary Options
```javascript
const customOptions = {
  folder: 'custom-folder',
  public_id: 'custom-name',
  transformation: [
    { width: 800, height: 600, crop: 'fill' },
    { quality: 'auto', fetch_format: 'auto' }
  ],
  tags: ['custom', 'tag'],
  context: { alt: 'Custom alt text' }
};

await uploadFileToCloudinary(file, 'custom-folder', customOptions);
```

## 📈 Performance Optimization

### File Optimization Strategies
- **Images**: Automatic format conversion to WebP when supported
- **Videos**: Quality optimization and format conversion
- **PDFs**: Compression and optimization
- **CDN**: Global content delivery network

### Upload Optimization
- **Chunked Uploads**: For large files
- **Progress Tracking**: Real-time upload progress
- **Retry Logic**: Automatic retry on failure
- **Background Processing**: Non-blocking file operations

## 🆘 Troubleshooting

### Common Issues
1. **File not uploading**: Check file size and type limits
2. **Cloudinary errors**: Verify API credentials and quotas
3. **File validation failures**: Check MIME types and extensions
4. **Upload timeouts**: Increase timeout limits for large files

### Debug Steps
1. Check file size and type in browser console
2. Verify Cloudinary configuration
3. Check network connectivity
4. Monitor server logs for errors
5. Test with smaller files first

## 📚 Additional Resources

### Multer Documentation
- [Multer Official Docs](https://github.com/expressjs/multer)
- [File Upload Best Practices](https://github.com/expressjs/multer#file-filter)

### Cloudinary Documentation
- [Cloudinary Official Docs](https://cloudinary.com/documentation)
- [Image Transformation API](https://cloudinary.com/documentation/image_transformations)
- [Video Transformation API](https://cloudinary.com/documentation/video_transformations)

### File Upload Best Practices
- [File Upload Security](https://owasp.org/www-community/vulnerabilities/Unrestricted_File_Upload)
- [File Type Validation](https://developer.mozilla.org/en-US/docs/Web/HTTP/Basics_of_HTTP/MIME_types)

---

**Note**: This file management system is designed to be secure, efficient, and user-friendly. Always validate files on both frontend and backend, and implement proper error handling for production use.

