import api from './api';

export const courseService = {
  // Get all courses (public)
  getAllCourses: (filters = {}) => {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        params.append(key, filters[key]);
      }
    });
    return api.get(`/courses?${params.toString()}`);
  },

  // Get course by ID (requires authentication)
  getCourseById: (courseId) => {
    return api.get(`/courses/${courseId}`);
  },

  // Get course preview (requires authentication)
  getCoursePreview: (courseId) => {
    return api.get(`/courses/${courseId}/preview`);
  },

  // Get purchased courses for student
  getPurchasedCourses: (userId) => {
    return api.get(`/courses/purchased/${userId}`);
  },

  // Get courses by professional
  getProfessionalCourses: (professionalId) => {
    return api.get(`/courses/professional/${professionalId}`);
  },

  // Get professional course statistics
  getProfessionalCourseStats: (professionalId) => {
    return api.get(`/courses/professional/${professionalId}/stats`);
  },

  // Upload new course (professional only)
  uploadCourse: (courseData, file, cloudinaryUrl = null, cloudinaryPublicId = null, thumbnailFile = null) => {
    const formData = new FormData();
    
    // Append individual fields as expected by backend
    formData.append('title', courseData.title);
    formData.append('description', courseData.description);
    formData.append('price', courseData.price);
    formData.append('type', courseData.type);
    formData.append('category', courseData.category);
    
    // Add tags if provided
    if (courseData.tags && courseData.tags.length > 0) {
      formData.append('tags', JSON.stringify(courseData.tags));
    }
    
    // For PDF courses with pre-uploaded Cloudinary files
    if (cloudinaryUrl && cloudinaryPublicId) {
      formData.append('cloudinaryUrl', cloudinaryUrl);
      formData.append('cloudinaryPublicId', cloudinaryPublicId);
    }
    
    if (file) {
      formData.append('courseMaterial', file);
    }
    
    if (thumbnailFile) {
      formData.append('thumbnail', thumbnailFile);
    }
    
    return api.post('/courses/upload', formData, {
      timeout: 30000, // 30 seconds timeout for course uploads
    });
  },

  // Update course (professional only)
  updateCourse: (courseId, updates) => {
    return api.put(`/courses/${courseId}`, updates);
  },

  // Delete course (professional only)
  deleteCourse: (courseId) => {
    return api.delete(`/courses/${courseId}`);
  },

  // Submit chatbot query
  submitChatbotQuery: (userQuery, courseId) => {
    return api.post('/courses/chatbot/query', {
      userQuery,
      courseId
    });
  },
}; 