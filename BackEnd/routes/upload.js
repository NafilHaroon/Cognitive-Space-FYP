const express = require('express');
const router = express.Router();
const cloudinary = require('cloudinary').v2;
const crypto = require('crypto');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
  api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Generate signed upload parameters for PDFs
router.post('/signature', (req, res) => {
  try {
    const { folder = 'certifications', resource_type = 'raw' } = req.body;
    
    // Generate timestamp
    const timestamp = Math.round(new Date().getTime() / 1000);
    
    // Generate signature
    const params = {
      folder,
      resource_type,
      access_mode: 'public',
      timestamp
    };
    
    // Create signature string
    const signatureString = Object.keys(params)
      .sort()
      .map(key => `${key}=${params[key]}`)
      .join('&');
    
    const signature = crypto
      .createHash('sha1')
      .update(signatureString + process.env.CLOUDINARY_API_SECRET)
      .digest('hex');
    
    res.json({
      signature,
      timestamp,
      api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0'
    });
    
  } catch (error) {
    console.error('Error generating upload signature:', error);
    res.status(500).json({ error: 'Failed to generate upload signature' });
  }
});

module.exports = router;
