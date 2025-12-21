const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { db } = require('../config/firebase');

// Get user profile by ID
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    console.log('Getting user profile for:', userId);

    // Get user data from Firestore
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    
    // If user is a professional, get additional professional data
    let professionalData = null;
    if (userData.role === 'professional') {
      const professionalDoc = await db.collection('professionals').doc(userId).get();
      if (professionalDoc.exists) {
        professionalData = professionalDoc.data();
      }
    }

    // Combine user data with professional data
    const responseData = {
      ...userData,
      ...(professionalData && { professional: professionalData })
    };

    res.json({
      user: responseData
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

module.exports = router;
