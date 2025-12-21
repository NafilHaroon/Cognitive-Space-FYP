const express = require('express');
const router = express.Router();
const chatbotController = require('../controllers/chatbotController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Course-specific chatbot endpoints
router.post('/course-answer', authenticateToken, chatbotController.getCourseChatbotAnswer);
router.get('/available-courses', authenticateToken, chatbotController.getAvailableChatbotCourses);

// Course chat history endpoints
router.get('/course-history', authenticateToken, chatbotController.getCourseChatHistory);
router.post('/store-course-message', authenticateToken, chatbotController.storeCourseChatMessage);

// Global assistant endpoints
router.post('/global-answer', authenticateToken, chatbotController.getGlobalAssistantAnswer);
router.get('/global-health', chatbotController.getGlobalAssistantHealth);

// Global chat history endpoints
router.get('/global-history', authenticateToken, chatbotController.getGlobalChatHistory);
router.post('/store-global-message', authenticateToken, chatbotController.storeGlobalChatMessage);

// Combined chat history endpoint
router.get('/all-history', authenticateToken, chatbotController.getAllChatHistory);

// Admin analytics endpoints
router.get('/course-analytics', authenticateToken, requireRole('admin'), chatbotController.getCourseChatbotAnalytics);
router.get('/global-analytics', authenticateToken, requireRole('admin'), chatbotController.getGlobalChatbotAnalytics);
router.get('/comprehensive-analytics', authenticateToken, requireRole('admin'), chatbotController.getComprehensiveChatbotAnalytics);

module.exports = router;