const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { uploadPDF, uploadImage, uploadCourseMaterial: uploadCourseMaterialMiddleware, uploadCertification: uploadCertificationMiddleware } = require('../middleware/upload');
const {
  // Certifications
  uploadCertification,
  getCertification,
  updateCertificationStatus,
  getAllCertifications,
  
  // Profile Pictures
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
  
  // Course Materials
  uploadCourseMaterial,
  getCourseMaterial,
  deleteCourseMaterial,
  getAllCourseMaterials
} = require('../controllers/fileController');

// ============================================================================
// CERTIFICATIONS ROUTES
// ============================================================================

// Upload certification (Professional only)
router.post('/certifications/upload', authenticateToken, uploadCertificationMiddleware, uploadCertification);

// Get certification by user ID (Owner or Admin only)
router.get('/certifications/:userId', authenticateToken, getCertification);

// Update certification status (Admin only)
router.put('/certifications/:userId/status', authenticateToken, updateCertificationStatus);

// Get all certifications (Admin only)
router.get('/certifications', authenticateToken, getAllCertifications);

// ============================================================================
// PROFILE PICTURES ROUTES
// ============================================================================

// Upload profile picture (All authenticated users)
router.post('/profile-pictures/upload', authenticateToken, uploadImage, uploadProfilePicture);

// Get profile picture by user ID (Owner or Admin only)
router.get('/profile-pictures/:userId', authenticateToken, getProfilePicture);

// Delete profile picture (Owner only)
router.delete('/profile-pictures', authenticateToken, deleteProfilePicture);

// ============================================================================
// COURSE MATERIALS ROUTES
// ============================================================================

// Upload course material (Verified Professional only)
router.post('/course-materials/upload', authenticateToken, uploadCourseMaterialMiddleware, uploadCourseMaterial);

// Get course material by ID (Author, Admin, or Student if approved)
router.get('/course-materials/:materialId', authenticateToken, getCourseMaterial);

// Delete course material (Author or Admin only)
router.delete('/course-materials/:materialId', authenticateToken, deleteCourseMaterial);

// Get all course materials (Admin only)
router.get('/course-materials', authenticateToken, getAllCourseMaterials);

module.exports = router;
