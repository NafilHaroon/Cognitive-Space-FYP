// Cloudinary Upload Service for Different Functionalities
class UploadService {
  constructor() {
    this.cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
    this.apiKey = import.meta.env.VITE_CLOUDINARY_API_KEY;
    
    
    // Upload presets for different functionalities - ALL USING UNIVERSAL PRESET
    this.presets = {
      // Professional certification upload (during registration)
      certification: 'universal_upload_preset',
      
      // Profile picture upload (for both professionals and students)
      profilePicture: 'universal_upload_preset',
      
      // Course PDF upload (for professionals)
      coursePdf: 'universal_upload_preset',
      
      // Course video upload (for professionals)
      courseVideo: 'universal_upload_preset',
      
      // General image upload (for course thumbnails, etc.)
      image: 'universal_upload_preset'
    };
  }

  // Universal upload method for all file types
  async uploadFile(file, uploadType = 'image') {
    if (!this.cloudName) {
      throw new Error('Cloudinary not configured. Please check your environment variables.');
    }

    // Determine resource type based on file type
    let resourceType = 'image'; // default
    if (file.type === 'application/pdf') {
      resourceType = 'raw'; // Use 'raw' for PDFs
    } else if (file.type.startsWith('video/')) {
      resourceType = 'video';
    }

    // For PDFs, use unsigned preset upload (same as other files)
    // The preset should work for PDFs now that we've fixed the ACL issues

    // Use preset upload for all file types (including PDFs)
    const preset = this.presets[uploadType];
    if (!preset) {
      throw new Error(`Invalid upload type: ${uploadType}. Available types: ${Object.keys(this.presets).join(', ')}`);
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', preset);
    formData.append('resource_type', resourceType);
    formData.append('folder', 'assets');
    formData.append('tags', 'universal,public');

    try {
      // Use the correct endpoint based on resource type
      let endpoint;
      if (resourceType === 'raw') {
        endpoint = 'raw/upload';
      } else if (resourceType === 'video') {
        endpoint = 'video/upload';
      } else {
        endpoint = 'image/upload';
      }
      
      const response = await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/${endpoint}`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Cloudinary upload failed: ${errorData.error?.message || 'Unknown error'}`);
      }

      const result = await response.json();
      
      return {
        url: result.secure_url,
        public_id: result.public_id,
        format: result.format,
        size: result.bytes,
        width: result.width,
        height: result.height
      };
    } catch (error) {
      console.error('Upload error:', error);
      throw new Error(`Upload failed: ${error.message}`);
    }
  }


  // Professional certification upload (during registration)
  async uploadCertification(file) {
    return this.uploadFile(file, 'certification');
  }

  // Profile picture upload (for both professionals and students)
  async uploadProfilePicture(file) {
    return this.uploadFile(file, 'profilePicture');
  }

  // Course PDF upload (for professionals)
  async uploadCoursePdf(file) {
    return this.uploadFile(file, 'coursePdf');
  }

  // Course video upload (for professionals)
  async uploadCourseVideo(file) {
    return this.uploadFile(file, 'courseVideo');
  }

  // Course thumbnail upload (for professionals)
  async uploadCourseThumbnail(file) {
    return this.uploadFile(file, 'image');
  }

  // General image upload (for any other image needs)
  async uploadImage(file) {
    return this.uploadFile(file, 'image');
  }

  // Delete file from Cloudinary
  async deleteFile(publicId) {
    if (!this.cloudName || !this.apiKey) {
      throw new Error('Cloudinary not configured. Please check your environment variables.');
    }

    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${this.cloudName}/image/destroy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          public_id: publicId,
          api_key: this.apiKey
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Cloudinary delete failed: ${errorData.error?.message || 'Unknown error'}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Delete error:', error);
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  // Get upload presets info
  getPresetsInfo() {
    return {
      availableTypes: Object.keys(this.presets),
      presets: this.presets,
      cloudName: this.cloudName
    };
  }
}

// Create and export a singleton instance
const uploadService = new UploadService();
export default uploadService;
