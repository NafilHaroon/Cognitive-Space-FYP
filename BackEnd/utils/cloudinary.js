const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');

// Upload PDF to Cloudinary with optimization and upload preset
const uploadPDFToCloudinary = async (file, folder = 'certifications', options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder,
      resource_type: 'raw',
      format: 'pdf',
      public_id: options.public_id || `certification_${Date.now()}`,
      allowed_formats: ['pdf'],
      upload_preset: process.env.CLOUDINARY_PDF_UPLOAD_PRESET || 'pdf_upload_preset',
      transformation: [
        { quality: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary PDF upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Upload profile picture to Cloudinary with optimization (signed upload, no preset needed)
const uploadProfilePictureToCloudinary = async (file, folder = 'profile-pictures', options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder,
      resource_type: 'image',
      public_id: options.public_id || `profile_${Date.now()}`,
      access_mode: 'public', // Explicit public access
      transformation: [
        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
        { quality: 'auto', fetch_format: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary profile picture upload error:', error);
          reject(error);
        } else {
          console.log('✅ Profile picture upload successful:', {
            url: result.secure_url,
            public_id: result.public_id,
            format: result.format
          });
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Upload course thumbnail to Cloudinary without cropping (preserves aspect ratio)
const uploadCourseThumbnailToCloudinary = async (file, folder = 'course-thumbnails', options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder,
      resource_type: 'image',
      public_id: options.public_id || `thumbnail_${Date.now()}`,
      access_mode: 'public', // Explicit public access
      transformation: [
        { width: 800, height: 600, crop: 'limit' }, // Limit size but preserve aspect ratio
        { quality: 'auto', fetch_format: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary course thumbnail upload error:', error);
          reject(error);
        } else {
          console.log('✅ Course thumbnail upload successful:', {
            url: result.secure_url,
            public_id: result.public_id,
            format: result.format,
            width: result.width,
            height: result.height
          });
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Upload course material (PDF or video) to Cloudinary with universal preset
const uploadCourseMaterialToCloudinary = async (file, folder = 'courses', options = {}) => {
  return new Promise((resolve, reject) => {
    const isVideo = file.mimetype.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'raw';
    const uploadPreset = process.env.CLOUDINARY_UNIVERSAL_UPLOAD_PRESET || 'universal_upload_preset';
    
    const uploadOptions = {
      folder: folder,
      resource_type: resourceType,
      public_id: options.public_id || `course_${Date.now()}`,
      allowed_formats: isVideo ? ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv'] : ['pdf'],
      upload_preset: uploadPreset,
      transformation: isVideo ? [
        { quality: 'auto', fetch_format: 'auto' }
      ] : [
        { quality: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary course material upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Upload certification to Cloudinary with upload preset
const uploadCertificationToCloudinary = async (file, folder = 'certifications', options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder,
      resource_type: 'raw',
      format: 'pdf',
      public_id: options.public_id || `certification_${Date.now()}`,
      allowed_formats: ['pdf'],
      upload_preset: process.env.CLOUDINARY_PDF_UPLOAD_PRESET || 'pdf_upload_preset',
      transformation: [
        { quality: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary certification upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Upload course PDF to Cloudinary with universal preset
const uploadCoursePDFToCloudinary = async (file, folder = 'course-materials', options = {}) => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: folder,
      resource_type: 'raw',
      format: 'pdf',
      public_id: options.public_id || `course_pdf_${Date.now()}`,
      allowed_formats: ['pdf'],
      upload_preset: process.env.CLOUDINARY_UNIVERSAL_UPLOAD_PRESET || 'universal_upload_preset',
      transformation: [
        { quality: 'auto' }
      ],
      ...options
    };

    // Upload to Cloudinary
    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary course PDF upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    // Pipe the file buffer to the upload stream
    uploadStream.end(file.buffer);
  });
};

// Delete PDF from Cloudinary
const deletePDFFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.uploader.destroy(public_id, {
      resource_type: 'raw'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete PDF error:', error);
    throw new Error('Failed to delete PDF from Cloudinary');
  }
};

// Delete profile picture from Cloudinary
const deleteProfilePictureFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.uploader.destroy(public_id, {
      resource_type: 'image'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete profile picture error:', error);
    throw new Error('Failed to delete profile picture from Cloudinary');
  }
};

// Delete course material from Cloudinary
const deleteCourseMaterialFromCloudinary = async (public_id, resourceType = 'raw') => {
  try {
    const result = await cloudinary.uploader.destroy(public_id, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete course material error:', error);
    throw new Error('Failed to delete course material from Cloudinary');
  }
};

// Delete certification from Cloudinary
const deleteCertificationFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.uploader.destroy(public_id, {
      resource_type: 'raw'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete certification error:', error);
    throw new Error('Failed to delete certification from Cloudinary');
  }
};

// Delete course PDF from Cloudinary
const deleteCoursePDFFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.uploader.destroy(public_id, {
      resource_type: 'raw'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete course PDF error:', error);
    throw new Error('Failed to delete course PDF from Cloudinary');
  }
};

// Get PDF info from Cloudinary
const getPDFInfoFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.api.resource(public_id, {
      resource_type: 'raw'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary get PDF info error:', error);
    throw new Error('Failed to get PDF info from Cloudinary');
  }
};

// Get image info from Cloudinary
const getImageInfoFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.api.resource(public_id, {
      resource_type: 'image'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary get image info error:', error);
    throw new Error('Failed to get image info from Cloudinary');
  }
};

// Get video info from Cloudinary
const getVideoInfoFromCloudinary = async (public_id) => {
  try {
    const result = await cloudinary.api.resource(public_id, {
      resource_type: 'video'
    });
    return result;
  } catch (error) {
    console.error('Cloudinary get video info error:', error);
    throw new Error('Failed to get video info from Cloudinary');
  }
};

// Generate optimized image URL with transformations
const getOptimizedImageUrl = (public_id, options = {}) => {
  const defaultOptions = {
    width: 400,
    height: 400,
    crop: 'fill',
    gravity: 'face',
    quality: 'auto',
    fetch_format: 'auto'
  };

  const finalOptions = { ...defaultOptions, ...options };
  
  return cloudinary.url(public_id, {
    ...finalOptions,
    secure: true
  });
};

// Generate optimized video URL with transformations
const getOptimizedVideoUrl = (public_id, options = {}) => {
  const defaultOptions = {
    quality: 'auto',
    fetch_format: 'auto'
  };

  const finalOptions = { ...defaultOptions, ...options };
  
  return cloudinary.url(public_id, {
    ...finalOptions,
    resource_type: 'video',
    secure: true
  });
};

// Generate PDF download URL
const getPDFDownloadUrl = (public_id) => {
  return cloudinary.url(public_id, {
    resource_type: 'raw',
    secure: true,
    flags: 'attachment'
  });
};

module.exports = {
  uploadPDFToCloudinary,
  uploadProfilePictureToCloudinary,
  uploadCourseThumbnailToCloudinary,
  uploadCourseMaterialToCloudinary,
  uploadCertificationToCloudinary,
  uploadCoursePDFToCloudinary,
  deletePDFFromCloudinary,
  deleteProfilePictureFromCloudinary,
  deleteCourseMaterialFromCloudinary,
  deleteCertificationFromCloudinary,
  deleteCoursePDFFromCloudinary,
  getPDFInfoFromCloudinary,
  getImageInfoFromCloudinary,
  getVideoInfoFromCloudinary,
  getOptimizedImageUrl,
  getOptimizedVideoUrl,
  getPDFDownloadUrl
}; 