# Upload Service Guide

## Overview
The `uploadService` provides a centralized way to handle all file uploads to Cloudinary for different functionalities in your application.

## Environment Variables Required

Make sure your `.env.local` file contains:

```env
# Cloudinary Configuration
VITE_CLOUDINARY_CLOUD_NAME=dh33g6wl0
VITE_CLOUDINARY_API_KEY=334387595961533

# Upload Presets for Different Functionalities
VITE_CLOUDINARY_PDF_UPLOAD_PRESET=pdf_upload_preset
VITE_CLOUDINARY_IMAGE_UPLOAD_PRESET=image_upload_preset
VITE_CLOUDINARY_VIDEO_UPLOAD_PRESET=video_upload_preset
VITE_CLOUDINARY_COURSE_PDF_UPLOAD_PRESET=course_pdf_upload_preset
```

## Available Upload Types

### 1. Professional Certification Upload (Registration)
```javascript
import uploadService from '../services/uploadService';

const handleCertificationUpload = async (file) => {
  try {
    const result = await uploadService.uploadCertification(file);
    console.log('Certification uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 2. Profile Picture Upload (Professionals & Students)
```javascript
import uploadService from '../services/uploadService';

const handleProfilePictureUpload = async (file) => {
  try {
    const result = await uploadService.uploadProfilePicture(file);
    console.log('Profile picture uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 3. Course PDF Upload (Professionals)
```javascript
import uploadService from '../services/uploadService';

const handleCoursePdfUpload = async (file) => {
  try {
    const result = await uploadService.uploadCoursePdf(file);
    console.log('Course PDF uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 4. Course Video Upload (Professionals)
```javascript
import uploadService from '../services/uploadService';

const handleCourseVideoUpload = async (file) => {
  try {
    const result = await uploadService.uploadCourseVideo(file);
    console.log('Course video uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 5. Course Thumbnail Upload (Professionals)
```javascript
import uploadService from '../services/uploadService';

const handleCourseThumbnailUpload = async (file) => {
  try {
    const result = await uploadService.uploadCourseThumbnail(file);
    console.log('Course thumbnail uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

### 6. General Image Upload
```javascript
import uploadService from '../services/uploadService';

const handleImageUpload = async (file, folder = 'general') => {
  try {
    const result = await uploadService.uploadImage(file, folder);
    console.log('Image uploaded:', result.url);
  } catch (error) {
    console.error('Upload failed:', error.message);
  }
};
```

## File Validation

The service automatically validates:

- **File types** (PDF for documents, images for pictures, videos for course content)
- **File sizes** (different limits for different upload types)
- **Required fields** (Cloudinary configuration)

## Upload Limits

| Upload Type | Max Size | Allowed Formats |
|-------------|----------|-----------------|
| Certification PDF | 10MB | PDF |
| Profile Picture | 5MB | Images |
| Course PDF | 50MB | PDF |
| Course Video | 500MB | Videos |
| Course Thumbnail | 2MB | Images |
| General Image | 10MB | Images |

## Error Handling

```javascript
try {
  const result = await uploadService.uploadCertification(file);
  // Handle success
} catch (error) {
  if (error.message.includes('Cloudinary not configured')) {
    // Handle configuration error
  } else if (error.message.includes('file size')) {
    // Handle file size error
  } else if (error.message.includes('file type')) {
    // Handle file type error
  } else {
    // Handle other errors
  }
}
```

## Return Value

All upload methods return:

```javascript
{
  url: "https://res.cloudinary.com/...", // Secure URL
  public_id: "folder/filename", // Public ID for deletion
  format: "pdf", // File format
  size: 1024000, // File size in bytes
  width: 1920, // Width (for images/videos)
  height: 1080 // Height (for images/videos)
}
```

## File Deletion

```javascript
import uploadService from '../services/uploadService';

const deleteFile = async (publicId) => {
  try {
    await uploadService.deleteFile(publicId);
    console.log('File deleted successfully');
  } catch (error) {
    console.error('Delete failed:', error.message);
  }
};
```

## Usage in Components

### Example: Profile Picture Upload Component

```javascript
import React, { useState } from 'react';
import uploadService from '../services/uploadService';

const ProfilePictureUpload = ({ onUpload }) => {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await uploadService.uploadProfilePicture(file);
      onUpload(result);
    } catch (error) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && <p>Uploading...</p>}
    </div>
  );
};
```

## Integration with Backend

The upload service works with your backend by:

1. **Uploading files directly to Cloudinary** (no backend storage needed)
2. **Returning URLs and public IDs** that can be saved to your database
3. **Using proper presets** for different file types and security
4. **Organizing files in folders** for better management

## Best Practices

1. **Always validate files** before upload (the service does this automatically)
2. **Handle errors gracefully** with user-friendly messages
3. **Show upload progress** for better UX
4. **Clean up failed uploads** if needed
5. **Use appropriate presets** for different file types
6. **Organize files in folders** for better management

## Troubleshooting

### Common Issues:

1. **"Cloudinary not configured"** - Check your environment variables
2. **"Invalid upload type"** - Use one of the available upload methods
3. **"File too large"** - Check file size limits
4. **"Invalid file type"** - Check file format requirements
5. **Upload fails** - Check Cloudinary preset configuration

### Debug Mode:

```javascript
// Check available presets and configuration
const info = uploadService.getPresetsInfo();
console.log('Upload service info:', info);
```
