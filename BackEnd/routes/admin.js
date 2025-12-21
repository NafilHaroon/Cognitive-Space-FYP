const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { triggerEmailProcessing } = require('../services/cronService');
const { processSimplifiedScheduledEmails } = require('../services/simplifiedEmailScheduler');

// Admin routes - NO AUTHENTICATION FOR NOW (SIMPLIFIED)
// router.use(authenticateToken);
// router.use(requireRole('admin'));

// Existing admin routes
router.get('/dashboard', adminController.getAdminStats);
router.get('/users', adminController.getAllUsers);
router.get('/revenue', adminController.getPlatformRevenue);
router.get('/analytics', adminController.getAdminStats);
router.get('/course-sales', adminController.getPlatformRevenue);

// Professional verification routes
router.get('/verification', adminController.getVerificationQueue);
router.get('/professionals', adminController.getAllProfessionals);
router.get('/verification-logs', adminController.getVerificationLogsBasic);
router.get('/certification-stats', adminController.getCertificationStatsBasic);
router.post('/verification/approve/:professionalId', adminController.approveProfessional);
router.post('/verification/reject/:professionalId', adminController.rejectProfessional);

// PDF proxy route for downloading certifications
router.get('/pdf-proxy/:professionalId', adminController.getCertificationPdf);

// Test endpoint to check Cloudinary URL accessibility
router.get('/test-cloudinary-url/:professionalId', adminController.testCloudinaryUrl);

// Fix PDF access control in Cloudinary
router.post('/fix-pdf-access/:professionalId', adminController.fixPdfAccess);

// Test PDF upload to see what URL format is generated
router.post('/test-pdf-upload', adminController.testPdfUpload);

// Comprehensive test of universal preset with different resource types
router.post('/test-universal-preset', adminController.testUniversalPresetUpload);

// Update PDF URL in database
router.post('/update-pdf-url', adminController.updatePdfUrl);

// Migrate all existing PDFs to use new accessible format
router.post('/migrate-all-pdfs', adminController.migrateAllPdfs);

// Email management routes
router.post('/trigger-email-processing', async (req, res) => {
  try {
    await triggerEmailProcessing();
    res.json({ 
      message: 'Email processing triggered successfully',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error triggering email processing:', error);
    res.status(500).json({ 
      error: 'Failed to trigger email processing',
      details: error.message
    });
  }
});

// Simplified email processing (5-minute reminders only)
router.post('/trigger-simplified-emails', async (req, res) => {
  try {
    await processSimplifiedScheduledEmails();
    res.json({ 
      message: 'Simplified email processing triggered successfully',
      timestamp: new Date().toISOString(),
      note: 'This processes 5-minute reminder emails with Google Meet generation and auto-completion'
    });
  } catch (error) {
    console.error('Error triggering simplified email processing:', error);
    res.status(500).json({ 
      error: 'Failed to trigger simplified email processing',
      details: error.message
    });
  }
});

module.exports = router;