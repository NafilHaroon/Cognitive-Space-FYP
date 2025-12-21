const NodeCache = require('node-cache');

// Create cache instances for different types of data
const chatbotCache = new NodeCache({ 
  stdTTL: 3600, // 1 hour cache for chatbot responses
  checkperiod: 600, // Check for expired keys every 10 minutes
  useClones: false // Don't clone objects for better performance
});

const courseCache = new NodeCache({
  stdTTL: 1800, // 30 minutes cache for course data
  checkperiod: 300 // Check for expired keys every 5 minutes
});

// Chatbot response caching
const getCachedChatbotAnswer = (userQuery, pdfName) => {
  const cacheKey = `chatbot:${pdfName}:${userQuery.toLowerCase().trim()}`;
  return chatbotCache.get(cacheKey);
};

const setCachedChatbotAnswer = (userQuery, pdfName, answer) => {
  const cacheKey = `chatbot:${pdfName}:${userQuery.toLowerCase().trim()}`;
  chatbotCache.set(cacheKey, answer);
  console.log(`Cached chatbot response for: ${pdfName}`);
};

const clearChatbotCache = (pdfName = null) => {
  if (pdfName) {
    // Clear cache for specific PDF
    const keys = chatbotCache.keys();
    const pdfKeys = keys.filter(key => key.includes(`chatbot:${pdfName}:`));
    chatbotCache.del(pdfKeys);
    console.log(`Cleared chatbot cache for PDF: ${pdfName}`);
  } else {
    // Clear all chatbot cache
    chatbotCache.flushAll();
    console.log('Cleared all chatbot cache');
  }
};

// Course data caching
const getCachedCourseData = (courseId) => {
  return courseCache.get(`course:${courseId}`);
};

const setCachedCourseData = (courseId, courseData) => {
  courseCache.set(`course:${courseId}`, courseData);
};

const clearCourseCache = (courseId = null) => {
  if (courseId) {
    courseCache.del(`course:${courseId}`);
  } else {
    courseCache.flushAll();
  }
};

// Cache statistics
const getCacheStats = () => {
  return {
    chatbot: {
      keys: chatbotCache.keys().length,
      hits: chatbotCache.getStats().hits,
      misses: chatbotCache.getStats().misses,
      ksize: chatbotCache.getStats().ksize,
      vsize: chatbotCache.getStats().vsize
    },
    course: {
      keys: courseCache.keys().length,
      hits: courseCache.getStats().hits,
      misses: courseCache.getStats().misses,
      ksize: courseCache.getStats().ksize,
      vsize: courseCache.getStats().vsize
    }
  };
};

// Cache warming for frequently accessed data
const warmCache = async (courseId, pdfName) => {
  try {
    // Pre-cache common queries for this course
    const commonQueries = [
      "What is this course about?",
      "What are the main topics covered?",
      "Can you summarize the key concepts?",
      "What should I focus on in this course?"
    ];
    
    console.log(`Warming cache for course: ${courseId}, PDF: ${pdfName}`);
    // Note: This would require the chatbot service to be available
    // Implementation would depend on your specific needs
  } catch (error) {
    console.error('Cache warming failed:', error);
  }
};

module.exports = {
  // Chatbot caching
  getCachedChatbotAnswer,
  setCachedChatbotAnswer,
  clearChatbotCache,
  
  // Course caching
  getCachedCourseData,
  setCachedCourseData,
  clearCourseCache,
  
  // Cache management
  getCacheStats,
  warmCache
};
