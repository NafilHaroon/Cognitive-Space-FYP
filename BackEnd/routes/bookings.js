const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Professional listing routes - Public (MUST come first to avoid route conflicts)
router.get('/professionals', bookingController.getAllProfessionals); // Public - no auth required
router.get('/professionals/:professionalId', bookingController.getProfessionalById); // Public - no auth required

// Booking routes
router.post('/', authenticateToken, requireRole('student'), bookingController.createBooking);
router.get('/student/:studentId', bookingController.getStudentBookings); // Public - no auth required
router.get('/professional', authenticateToken, requireRole('professional'), bookingController.getProfessionalBookings);
router.get('/active', authenticateToken, requireRole('student'), bookingController.getActiveBookings);
router.get('/:bookingId', authenticateToken, bookingController.getBookingById);
router.patch('/:bookingId/fix-payment-fields', authenticateToken, bookingController.fixBookingPaymentFields);
router.put('/:bookingId/status', authenticateToken, requireRole('professional'), bookingController.updateBookingStatus);
router.delete('/:bookingId', authenticateToken, requireRole('student'), bookingController.cancelBooking);

// Booking confirmation and management
router.put('/:bookingId/confirm', authenticateToken, bookingController.confirmBooking);
router.post('/send-reminders', authenticateToken, requireRole('admin'), bookingController.sendMeetingReminders);

// Admin maintenance routes
router.post('/cleanup-locks', authenticateToken, requireRole('admin'), bookingController.cleanupExpiredLocks);
router.get('/email-queue-stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { emailQueue } = require('../services/emailQueue');
    const { resilientEmailService } = require('../services/resilientEmailService');
    
    const queueStats = await emailQueue.getQueueStats();
    const serviceStatus = resilientEmailService.getStatus();
    
    res.json({
      queueStats,
      serviceStatus,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Failed to get email queue stats:', error);
    res.status(500).json({ error: 'Failed to get email queue stats' });
  }
});

// Availability routes
router.get('/availability/:professionalId', authenticateToken, bookingController.getProfessionalAvailability);
router.put('/availability', authenticateToken, requireRole('professional'), bookingController.updateAvailability);
router.get('/available-slots/:professionalId', authenticateToken, bookingController.getAvailableSlots);

// Rating routes - Public for viewing and submitting (no auth required)
router.post('/:professionalId/rate', bookingController.submitRating); // Public - no auth required
router.get('/:professionalId/ratings', bookingController.getProfessionalRatings); // Public - no auth required
router.get('/reviews/:professionalId', bookingController.getProfessionalRatings); // Public - no auth required

module.exports = router;