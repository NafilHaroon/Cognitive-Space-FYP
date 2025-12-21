const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticateToken, requireRole, requireVerifiedProfessional } = require('../middleware/auth');

// Course purchase route - available to all authenticated users
router.post('/course-checkout', authenticateToken, paymentController.createCourseCheckoutSession);
router.post('/appointment-checkout', authenticateToken, requireRole('student'), paymentController.createAppointmentCheckoutSession);
router.get('/student/:studentId', authenticateToken, requireRole('student'), paymentController.getStudentPaymentHistory);
router.get('/session/:sessionId', authenticateToken, requireRole('student'), paymentController.getPaymentDetails);

// Professional routes (verified only)
router.get('/professional-wallet/:id', authenticateToken, requireVerifiedProfessional, paymentController.getProfessionalWallet);

// Admin routes
router.get('/platform-revenue', authenticateToken, requireRole('admin'), paymentController.getPlatformRevenue);
router.get('/admin-wallet', authenticateToken, requireRole('admin'), paymentController.getAdminWallet);

module.exports = router;