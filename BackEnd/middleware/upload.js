const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.memoryStorage();

// Enhanced file filter for PDFs with better validation
const fileFilter = (req, file, cb) => {
  // Check file type
  if (file.mimetype === 'application/pdf') {
    // Additional PDF validation
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      cb(new Error('PDF file size too large. Maximum size is 50MB.'), false);
      return;
    }
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed'), false);
  }
};

// Enhanced image file filter with better validation
const imageFileFilter = (req, file, cb) => {
  console.log('🖼️ Image file filter:', {
    fieldname: file.fieldname,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size
  });
  
  // Check file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    console.log('✅ Image file type accepted:', file.mimetype);
    cb(null, true);
  } else {
    console.log('❌ Image file type rejected:', file.mimetype);
    cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'), false);
  }
};

// Course material file filter (PDFs and videos)
const courseMaterialFilter = (req, file, cb) => {
  console.log('📁 Course material file filter:', {
    fieldname: file.fieldname,
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    encoding: file.encoding
  });
  
  const allowedTypes = [
    'application/pdf',
    'video/mp4',
    'video/webm',
    'video/ogg',
    'video/avi',
    'video/mov',
    'video/wmv'
  ];
  
  if (allowedTypes.includes(file.mimetype)) {
    console.log('✅ Course material file type accepted:', file.mimetype);
    cb(null, true);
  } else {
    console.log('❌ Course material file type rejected:', file.mimetype);
    console.log('❌ Allowed types:', allowedTypes);
    cb(new Error('Only PDF and video files are allowed for course materials'), false);
  }
};

// Certification file filter (PDFs only)
const certificationFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    if (file.size > 20 * 1024 * 1024) { // 20MB limit for certifications
      cb(new Error('Certification file size too large. Maximum size is 20MB.'), false);
      return;
    }
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed for certifications'), false);
  }
};

// Configure multer upload for PDFs
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  }
});

// Configure multer upload for images
const imageUpload = multer({
  storage: storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit (consistent across all image uploads)
  }
});

// Configure multer upload for course materials
const courseMaterialUpload = multer({
  storage: storage,
  fileFilter: courseMaterialFilter,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  }
});

// Configure multer upload for certifications
const certificationUpload = multer({
  storage: storage,
  fileFilter: certificationFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB limit
  }
});

// Middleware for single PDF upload
const uploadPDF = upload.single('certification');

// Middleware for single image upload
const uploadImage = imageUpload.single('profilePicture');

// Middleware for course material upload
const uploadCourseMaterial = courseMaterialUpload.single('courseMaterial');

// Middleware for course upload with thumbnail
const uploadCourseWithThumbnail = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    // Use different filters based on field name
    if (file.fieldname === 'courseMaterial') {
      courseMaterialFilter(req, file, cb);
    } else if (file.fieldname === 'thumbnail') {
      imageFileFilter(req, file, cb);
    } else {
      cb(new Error(`Unexpected field: ${file.fieldname}`), false);
    }
  },
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit
  }
}).fields([
  { name: 'courseMaterial', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]);

// Middleware for certification upload
const uploadCertification = certificationUpload.single('certification');

// Middleware for multiple PDF uploads
const uploadMultiplePDFs = upload.array('certifications', 5); // Max 5 files

// Middleware for multiple images upload
const uploadMultipleImages = imageUpload.array('images', 10); // Max 10 files

// Error handling middleware for multer
const handleMulterError = (error, req, res, next) => {
  console.log('🚨 Multer error:', {
    message: error.message,
    code: error.code,
    field: error.field,
    type: error.constructor.name
  });
  
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        error: 'File too large',
        details: 'The uploaded file exceeds the maximum allowed size.'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ 
        error: 'Too many files',
        details: 'You can only upload a limited number of files at once.'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ 
        error: 'Unexpected file field',
        details: 'An unexpected file field was detected.'
      });
    }
  }
  
  if (error.message.includes('Only PDF files are allowed')) {
    return res.status(400).json({ 
      error: 'Invalid file type',
      details: 'Only PDF files are allowed for this upload.'
    });
  }
  
  if (error.message.includes('Only image files')) {
    return res.status(400).json({ 
      error: 'Invalid file type',
      details: 'Only image files (JPEG, PNG, GIF, WebP) are allowed for this upload.'
    });
  }
  
  if (error.message.includes('Only PDF and video files are allowed')) {
    return res.status(400).json({ 
      error: 'Invalid file type',
      details: 'Only PDF and video files are allowed for course materials.'
    });
  }
  
  if (error.message.includes('File size too large') || error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ 
      error: 'File too large',
      details: 'The uploaded file exceeds the maximum allowed size (10MB for images, 500MB for videos, 50MB for PDFs).'
    });
  }
  
  if (error.message.includes('Image file size too large')) {
    return res.status(400).json({ 
      error: 'Image too large',
      details: 'The uploaded image exceeds the maximum allowed size of 10MB.'
    });
  }
  
  // Generic error
  return res.status(400).json({ 
    error: 'File upload error',
    details: error.message
  });
};

module.exports = {
  uploadPDF,
  uploadImage,
  uploadCourseMaterial,
  uploadCourseWithThumbnail,
  uploadCertification,
  uploadMultiplePDFs,
  uploadMultipleImages,
  handleMulterError
}; 