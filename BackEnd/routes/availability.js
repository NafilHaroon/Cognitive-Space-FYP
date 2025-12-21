const express = require('express');
const router = express.Router();
const availabilityController = require('../controllers/availabilityController');
const { authenticateToken, requireRole, requireVerifiedProfessional } = require('../middleware/auth');

// Professional routes (require verification)
router.post('/set', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional, 
  availabilityController.setAvailability
);

router.put('/update', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional, 
  availabilityController.updateAvailability
);

router.put('/toggle', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional, 
  availabilityController.toggleAvailability
);

// Get current professional's availability
router.get('/current', 
  authenticateToken, 
  requireRole('professional'), 
  requireVerifiedProfessional, 
  availabilityController.getCurrentAvailability
);

// Public routes (for students to view availability)
router.get('/:professionalId', availabilityController.getAvailability);
router.get('/:professionalId/slots/:date', availabilityController.getAvailableSlots);
router.get('/:professionalId/all-slots/:date', availabilityController.getAllSlots);
router.get('/:professionalId/month/:year/:month', availabilityController.getMonthAvailability);

module.exports = router;
