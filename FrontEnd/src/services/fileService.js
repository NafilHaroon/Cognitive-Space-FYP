import api from './api';

export const fileService = {
  // ============================================================================
  // CERTIFICATIONS SERVICE
  // ============================================================================

  // Upload certification (Professional only)
  uploadCertification: (file) => {
    const formData = new FormData();
    formData.append('certification', file);
    
    return api.post('/files/certifications/upload', formData);
  },

  // Get certification by user ID (Owner or Admin only)
  getCertification: (userId) => {
    return api.get(`/files/certifications/${userId}`);
  },

  // Update certification status (Admin only)
  updateCertificationStatus: (userId, status, notes = null, reason = null) => {
    return api.put(`/files/certifications/${userId}/status`, {
      status,
      notes,
      reason
    });
  },

  // Get all certifications (Admin only)
  getAllCertifications: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.status) queryParams.append('status', params.status);
    if (params.limit) queryParams.append('limit', params.limit);
    if (params.offset) queryParams.append('offset', params.offset);
    
    const queryString = queryParams.toString();
    const url = queryString ? `/files/certifications?${queryString}` : '/files/certifications';
    
    return api.get(url);
  },

  // ============================================================================
  // PROFILE PICTURES SERVICE
  // ============================================================================

  // Upload profile picture (All authenticated users)
  uploadProfilePicture: (file) => {
    const formData = new FormData();
    formData.append('profilePicture', file);
    
    return api.post('/files/profile-pictures/upload', formData);
  },

  // Get profile picture by user ID (Owner or Admin only)
  getProfilePicture: (userId) => {
    return api.get(`/files/profile-pictures/${userId}`);
  },

  // Delete profile picture (Owner only)
  deleteProfilePicture: () => {
    return api.delete('/files/profile-pictures');
  },

  // ============================================================================
  // COURSE MATERIALS SERVICE
  // ============================================================================

  // Upload course material (Verified Professional only)
  uploadCourseMaterial: (file, courseData) => {
    const formData = new FormData();
    formData.append('courseMaterial', file);
    formData.append('title', courseData.title);
    formData.append('description', courseData.description);
    formData.append('price', courseData.price);
    formData.append('type', courseData.type);
    formData.append('category', courseData.category);
    
    return api.post('/files/course-materials/upload', formData);
  },

  // Get course material by ID (Author, Admin, or Student if approved)
  getCourseMaterial: (materialId) => {
    return api.get(`/files/course-materials/${materialId}`);
  },

  // Delete course material (Author or Admin only)
  deleteCourseMaterial: (materialId) => {
    return api.delete(`/files/course-materials/${materialId}`);
  },

  // Get all course materials (Admin only)
  getAllCourseMaterials: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.status) queryParams.append('status', params.status);
    if (params.type) queryParams.append('type', params.type);
    if (params.author) queryParams.append('author', params.author);
    if (params.limit) queryParams.append('limit', params.limit);
    if (params.offset) queryParams.append('offset', params.offset);
    
    const queryString = queryParams.toString();
    const url = queryString ? `/files/course-materials?${queryString}` : '/files/course-materials';
    
    return api.get(url);
  },

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  // Get file info from URL
  getFileInfo: (url) => {
    if (!url) return null;
    
    const fileName = url.split('/').pop().split('?')[0];
    const fileExtension = fileName.split('.').pop().toLowerCase();
    
    return {
      fileName,
      fileExtension,
      fileType: getFileType(fileExtension),
      isImage: ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension),
      isPDF: fileExtension === 'pdf',
      isVideo: ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv'].includes(fileExtension)
    };
  },

  // Format file size
  formatFileSize: (bytes) => {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  // Validate file type
  validateFileType: (file, allowedTypes) => {
    return allowedTypes.includes(file.type);
  },

  // Validate file size
  validateFileSize: (file, maxSizeInMB) => {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    return file.size <= maxSizeInBytes;
  }
};

// Helper function to determine file type
const getFileType = (extension) => {
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
  const videoTypes = ['mp4', 'webm', 'ogg', 'avi', 'mov', 'wmv'];
  const documentTypes = ['pdf', 'doc', 'docx', 'txt'];
  
  if (imageTypes.includes(extension)) return 'image';
  if (videoTypes.includes(extension)) return 'video';
  if (documentTypes.includes(extension)) return 'document';
  
  return 'unknown';
};

export default fileService;
