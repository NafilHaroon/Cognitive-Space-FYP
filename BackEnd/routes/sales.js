const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Professional routes
router.get('/professional', 
  authenticateToken, 
  requireRole('professional'), 
  salesController.getProfessionalCourseSales
);

// Admin routes
router.get('/admin/all', 
  authenticateToken, 
  requireRole('admin'), 
  salesController.getAllCourseSales
);

router.get('/admin/stats', 
  authenticateToken, 
  requireRole('admin'), 
  salesController.getCourseSalesStats
);

module.exports = router;
