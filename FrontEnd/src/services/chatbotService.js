import api from './api';

export const chatbotService = {
  // Course-specific chatbot
  getCourseChatbotAnswer: (message, courseId) => {
    return api.post('/chatbot/course-answer', { message, courseId });
  },

  getAvailableChatbotCourses: () => {
    return api.get('/chatbot/available-courses');
  },

  // Course chat history
  getCourseChatHistory: (courseId) => {
    return api.get(`/chatbot/course-history?courseId=${courseId}`);
  },

  storeCourseChatMessage: (message, courseId, isUser = true) => {
    return api.post('/chatbot/store-course-message', { message, courseId, isUser });
  },

  // Global assistant
  getGlobalAssistantAnswer: (message) => {
    return api.post('/chatbot/global-answer', { userQuery: message });
  },

  // Global chat history
  getGlobalChatHistory: () => {
    return api.get('/chatbot/global-history');
  },

  storeGlobalChatMessage: (message, isUser = true) => {
    return api.post('/chatbot/store-global-message', { message, isUser });
  },

  // Combined chat history
  getAllChatHistory: () => {
    return api.get('/chatbot/all-history');
  },

  // Admin analytics (admin only)
  getCourseChatbotAnalytics: () => {
    return api.get('/chatbot/course-analytics');
  },

  getGlobalChatbotAnalytics: () => {
    return api.get('/chatbot/global-analytics');
  },

  getComprehensiveChatbotAnalytics: () => {
    return api.get('/chatbot/comprehensive-analytics');
  },
}; 