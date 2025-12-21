const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { uploadPDF, uploadImage } = require('../middleware/upload');
const { 
  validateLogin, 
  validateRegistration, 
  validateProfessionalRegistration,
  sanitizeInput 
} = require('../middleware/validation');

// Public routes
router.post('/register', sanitizeInput, validateRegistration, authController.registerUser);
router.post('/login', sanitizeInput, validateLogin, authController.loginUser);
router.post('/exchange-token', sanitizeInput, authController.exchangeToken);

// Protected routes
router.get('/profile', authenticateToken, authController.getUserProfile);
router.put('/profile', authenticateToken, authController.updateUserProfile);

// Professional certification routes (read-only)
router.get('/certification-status', authenticateToken, authController.getCertificationStatus);

// Profile picture routes
router.post('/upload-profile-picture', authenticateToken, uploadImage, authController.uploadProfilePicture);
router.delete('/delete-profile-picture', authenticateToken, authController.deleteProfilePicture);

module.exports = router;