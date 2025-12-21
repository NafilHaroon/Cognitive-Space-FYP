const express = require('express');
const router = express.Router();
const courseController = require('../controllers/courseController');
const { authenticateToken, requireRole, requireVerifiedProfessional } = require('../middleware/auth');
const { uploadCourseMaterial, uploadCourseWithThumbnail, uploadImage } = require('../middleware/upload');

// Public routes (for browsing)
router.get('/', courseController.getAllCourses);
router.get('/:courseId', authenticateToken, courseController.getCourseById);
router.get('/:courseId/preview', authenticateToken, courseController.getCoursePreview);

// Chatbot query route
router.post('/chatbot/query', authenticateToken, courseController.submitChatbotQuery);

// Utility route to check available PDFs in chatbot system
router.get('/chatbot/pdfs', courseController.checkChatbotPDFs);

// Protected routes
router.get('/purchased/:userId', authenticateToken, courseController.getPurchasedCourses);

// Professional routes - Public viewing, protected management
router.get('/professional/:professionalId', courseController.getProfessionalCourses); // Public - no auth required
router.get('/professional/:professionalId/stats', authenticateToken, requireVerifiedProfessional, courseController.getProfessionalCourseStats); // Protected - stats only for owner
router.post('/upload', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional, 
  uploadCourseWithThumbnail, 
  courseController.uploadCourse
);

router.put('/:courseId', 
  authenticateToken, 
  requireRole('professional'), 
  courseController.updateCourse
);

router.put('/:courseId/thumbnail', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional,
  uploadImage, 
  courseController.updateCourseWithThumbnail
);

router.delete('/:courseId', 
  authenticateToken, 
  requireRole('professional'), 
  courseController.deleteCourse
);

module.exports = router;