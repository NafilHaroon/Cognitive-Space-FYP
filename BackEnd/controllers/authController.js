const { db, auth } = require('../config/firebase');
const { uploadPDFToCloudinary, deletePDFFromCloudinary, uploadProfilePictureToCloudinary, deleteProfilePictureFromCloudinary } = require('../utils/cloudinary');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const crypto = require('crypto');
const { 
  sendWelcomeEmail, 
  sendProfessionalVerificationEmail,
  sendStudentRegistrationConfirmation, 
  sendProfessionalRegistrationWithCertification,
  sendProfessionalRegistrationWithoutCertification,
  sendProfessionalApprovalEmail,
  sendProfessionalRejectionEmail
} = require('../utils/email');

// Register new user
const registerUser = async (req, res) => {
  try {
    const { email, password, firstName, lastName, role, bio, phone, categories, certification_url, certification_public_id, certification_uploaded_at } = req.body;

    // Validate required fields
    if (!email || !password || !firstName || !lastName || !role) {
      return res.status(400).json({ error: 'All required fields are required' });
    }

    // Create full name from firstName and lastName
    const name = `${firstName} ${lastName}`;

    // Validate role
    const validRoles = ['student', 'professional', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role specified' });
    }

    // Validate categories for professionals only
    if (role === 'professional') {
      if (!categories || !Array.isArray(categories) || categories.length === 0) {
        return res.status(400).json({ error: 'At least one professional category is required' });
      }
      
      const validCategories = ['psychologist', 'psychiatrist', 'counselors', 'mental_health_professional'];
      const invalidCategories = categories.filter(cat => !validCategories.includes(cat));
      if (invalidCategories.length > 0) {
        return res.status(400).json({ error: 'Invalid professional categories specified' });
      }
      
      // Validate that Mental Health Professional cannot be combined with others
      if (categories.includes('mental_health_professional') && categories.length > 1) {
        return res.status(400).json({ error: 'Mental Health Professional category cannot be combined with other categories' });
      }
    }
    
    // For students, categories are optional and can be empty
    if (role === 'student') {
      // Students don't need categories, but if provided, validate them
      if (categories && categories.length > 0) {
        const validStudentCategories = ['psychology', 'counseling', 'mental_health'];
        const invalidCategories = categories.filter(cat => !validStudentCategories.includes(cat));
        if (invalidCategories.length > 0) {
          return res.status(400).json({ error: 'Invalid student categories specified' });
        }
      }
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name
    });

    // Create user document in Firestore
    const userData = {
      uid: userRecord.uid,
      name,
      firstName,
      lastName,
      email,
      role,
      phone: phone || '',
      profilePicture: '',
      profilePicture_public_id: '',
      bio: bio || '',
      categories: categories || [],
      specialization: categories && categories.length > 0 ? categories[0] : null,
      isActive: true,
      isVerified: role === 'professional' ? false : true, // Students are auto-verified
      verificationStatus: role === 'professional' ? 'pending' : 'verified',
      purchased_courses: [],
      appointments: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await db.collection('users').doc(userRecord.uid).set(userData);

    // If role is professional, create professional document
    if (role === 'professional') {
      // Validate certification data for professionals
      if (!certification_url || !certification_public_id) {
        return res.status(400).json({ error: 'Professional certification is mandatory for registration' });
      }

      const professionalData = {
        bio: bio || '',
        categories: categories || [],
        certification_url: certification_url,
        certification_public_id: certification_public_id,
        certification_uploaded_at: certification_uploaded_at ? new Date(certification_uploaded_at) : new Date(),
        isVerified: false,
        stripe_account_id: '',
        wallet_balance: 0,
        transaction_history: [],
        // Rating system fields
        ratings: [],
        averageRating: 0,
        totalRatings: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      await db.collection('professionals').doc(userRecord.uid).set(professionalData);
      
      console.log('Professional registered with certification:', {
        uid: userRecord.uid,
        certification_url: certification_url,
        certification_public_id: certification_public_id
      });
    }

    // Send role-specific registration confirmation email
    try {
      if (role === 'student') {
        await sendStudentRegistrationConfirmation({
          firstName,
          lastName,
          email
        });
        console.log('✅ Student registration confirmation email sent');
      } else if (role === 'professional') {
        await sendProfessionalRegistrationWithCertification({
          firstName,
          lastName,
          email,
          professional: {
            bio,
            categories
          }
        });
        console.log('✅ Professional registration with certification email sent');
      }
    } catch (emailError) {
      console.error('❌ Failed to send registration confirmation email:', emailError);
      // Don't fail registration if email fails
    }

    // Note: Admin notification will be sent when professional uploads certification
    // This allows for two-step verification process

    // Generate JWT token for immediate login (consistent with login function)
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'cognitivespace-secret-key-2025';
    
    const token = jwt.sign(
      { 
        uid: userRecord.uid, 
        email: userData.email, 
        role: userData.role 
      },
      JWT_SECRET,
      { 
        expiresIn: '24h',
        algorithm: 'HS256'
      }
    );
    
    res.status(201).json({
      message: 'User registered successfully',
      uid: userRecord.uid,
      user: userData,
      token: token
    });

  } catch (error) {
    console.error('Registration error:', error);
    
    if (error.code === 'auth/email-already-exists') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    
    res.status(500).json({ error: 'Registration failed' });
  }
};


// Get certification status
const getCertificationStatus = async (req, res) => {
  try {
    const { uid } = req.user;
    console.log('Getting certification status for user:', uid);

    // Verify user is a professional
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    console.log('User data:', userData);
    console.log('User role:', userData.role);
    
    // Temporarily allow any authenticated user to access certification status for debugging
    if (userData.role !== 'professional') {
      console.log('User is not a professional, role is:', userData.role);
      console.log('Allowing access for debugging purposes');
      // return res.status(403).json({ error: 'Only professionals can access certification status' });
    }

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists) {
      console.log('Professional document not found for user:', uid);
      // Return default pending status for newly registered professionals
      return res.json({
        certification: {
          url: null,
          isVerified: false,
          uploaded_at: null,
          verified_at: null,
          verification_notes: null,
          verified_by: null,
          verification_status: 'pending',
          rejection_reason: null,
          rejection_date: null,
          verification_rejected: false,
          message: 'Professional profile not found - please complete registration'
        }
      });
    }

    const professionalData = professionalDoc.data();
    console.log('Professional data:', professionalData);

    // Check if certification was uploaded during registration
    const hasCertification = professionalData.certification_url && professionalData.certification_url !== '';
    const isVerified = professionalData.isVerified || false;
    
    console.log('Has certification:', hasCertification, 'Is verified:', isVerified);

    res.json({
      certification: {
        url: professionalData.certification_url || null,
        isVerified: isVerified,
        uploaded_at: professionalData.certification_uploaded_at || null,
        verified_at: professionalData.verified_at || null,
        verification_notes: professionalData.verification_notes || null,
        verified_by: professionalData.verified_by || null,
        verification_status: isVerified ? 'verified' : (hasCertification ? 'pending' : 'no-certification'),
        rejection_reason: professionalData.rejection_reason || null,
        rejection_date: professionalData.rejection_date || null,
        verification_rejected: professionalData.verification_rejected || false
      }
    });

  } catch (error) {
    console.error('Get certification status error:', error);
    res.status(500).json({ error: 'Failed to get certification status' });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    console.log('🔐 Backend: Using email/password flow for:', email);
    
    // Get user by email from Firebase Auth
    const userRecord = await auth.getUserByEmail(email);
    const uid = userRecord.uid;
    
    console.log('✅ Backend: User found in Firebase Auth:', uid);
    
    // Get user data from Firestore
    const userDoc = await db.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      console.log('❌ Backend: User document not found in Firestore:', uid);
      return res.status(404).json({ error: 'User profile not found. Please contact support.' });
    }

    const userData = userDoc.data();
    console.log('✅ Backend: User data retrieved:', { 
      uid, 
      email: userData.email, 
      role: userData.role,
      isVerified: userData.isVerified 
    });

    // Create a simple JWT-like token for backend authentication
    // This is a simplified approach for backend-only authentication
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'cognitivespace-secret-key-2025';
    
    const token = jwt.sign(
      { 
        uid: uid, 
        email: userData.email, 
        role: userData.role 
      },
      JWT_SECRET,
      { 
        expiresIn: '24h',
        algorithm: 'HS256'
      }
    );
    
    res.json({
      message: 'Login successful',
      token: token,
      user: {
        uid: uid,
        email: userData.email,
        name: userData.name,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        profilePicture: userData.profilePicture || '',
        phone: userData.phone || '',
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt
      }
    });

  } catch (error) {
    console.error('Backend login error:', error);
    
    if (error.code === 'auth/user-not-found') {
      return res.status(401).json({ error: 'Invalid email or password' });
    } else if (error.code === 'auth/id-token-expired') {
      return res.status(401).json({ error: 'Token expired. Please login again.' });
    } else if (error.code === 'auth/id-token-revoked') {
      return res.status(401).json({ error: 'Token revoked. Please login again.' });
    } else if (error.code === 'auth/invalid-id-token') {
      return res.status(401).json({ error: 'Invalid token. Please login again.' });
    } else {
      return res.status(500).json({ error: 'Login failed. Please try again.' });
    }
  }
};

// Get user profile
const getUserProfile = async (req, res) => {
  try {
    const { uid } = req.user;

    const userDoc = await db.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();

    // If user is a professional, get professional data
    let professionalData = null;
    if (userData.role === 'professional') {
      const professionalDoc = await db.collection('professionals').doc(uid).get();
      if (professionalDoc.exists) {
        professionalData = professionalDoc.data();
      }
    }

    res.json({
      user: {
        uid,
        email: userData.email,
        name: userData.name,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role,
        profilePicture: userData.profilePicture || '',
        phone: userData.phone || '',
        purchased_courses: userData.purchased_courses,
        appointments: userData.appointments,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
        professional: professionalData
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
};

// Update user profile
const updateUserProfile = async (req, res) => {
  try {
    const { uid } = req.user;
    const { 
      firstName, 
      lastName, 
      phone, 
      bio, 
      categories, 
      education, 
      experience, 
      specializations, 
      languages, 
      location,
      professional 
    } = req.body;

    // Prepare user document updates
    const userUpdateData = {
      updatedAt: new Date()
    };

    if (firstName) userUpdateData.firstName = firstName;
    if (lastName) userUpdateData.lastName = lastName;
    if (phone) userUpdateData.phone = phone;

    // Update user document
    await db.collection('users').doc(uid).update(userUpdateData);

    // Get user data to check role
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    
    // If user is a professional, update professional document
    if (userData.role === 'professional') {
      const professionalUpdateData = {
        updatedAt: new Date()
      };

      // Handle direct professional fields
      if (bio !== undefined) professionalUpdateData.bio = bio;
      if (categories) professionalUpdateData.categories = categories;
      if (education !== undefined) professionalUpdateData.education = education;
      if (experience !== undefined) professionalUpdateData.experience = experience;
      if (specializations) professionalUpdateData.specializations = specializations;
      if (languages) professionalUpdateData.languages = languages;
      if (location !== undefined) professionalUpdateData.location = location;

      // Handle nested professional object (for backward compatibility)
      if (professional) {
        if (professional.bio !== undefined) professionalUpdateData.bio = professional.bio;
        if (professional.categories) professionalUpdateData.categories = professional.categories;
        if (professional.education !== undefined) professionalUpdateData.education = professional.education;
        if (professional.experience !== undefined) professionalUpdateData.experience = professional.experience;
        if (professional.specializations) professionalUpdateData.specializations = professional.specializations;
        if (professional.languages) professionalUpdateData.languages = professional.languages;
        if (professional.location !== undefined) professionalUpdateData.location = professional.location;
      }

      // Update professional document
      await db.collection('professionals').doc(uid).update(professionalUpdateData);
    }

    res.json({ message: 'Profile updated successfully' });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

// Upload profile picture
const uploadProfilePicture = async (req, res) => {
  try {
    const { uid } = req.user;
    console.log('📸 Profile picture upload request:', {
      uid,
      hasFile: !!req.file,
      fileInfo: req.file ? {
        fieldname: req.file.fieldname,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : null
    });

    // Check if file was uploaded
    if (!req.file) {
      console.log('❌ No file uploaded');
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    console.log('🔍 File type validation:', {
      mimetype: req.file.mimetype,
      allowedTypes,
      isValid: allowedTypes.includes(req.file.mimetype)
    });
    
    if (!allowedTypes.includes(req.file.mimetype)) {
      console.log('❌ Invalid file type:', req.file.mimetype);
      return res.status(400).json({ error: 'Invalid file type. Please upload a valid image file (JPEG, PNG, GIF, or WebP)' });
    }

    // Check file size (10MB limit - matching fileController)
    console.log('🔍 File size validation:', {
      size: req.file.size,
      limit: 10 * 1024 * 1024,
      isValid: req.file.size <= 10 * 1024 * 1024
    });
    
    if (req.file.size > 10 * 1024 * 1024) {
      console.log('❌ File too large:', req.file.size);
      return res.status(400).json({ error: 'File size too large. Please upload an image smaller than 10MB' });
    }

    // Get current user data
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    const oldProfilePicturePublicId = userData.profilePicture_public_id;

    // Upload new profile picture to Cloudinary
    const uploadResult = await uploadProfilePictureToCloudinary(req.file, 'profile-pictures');

    // Update user document with new profile picture
    const updateData = {
      profilePicture: uploadResult.secure_url,
      profilePicture_public_id: uploadResult.public_id,
      updatedAt: new Date()
    };

    await db.collection('users').doc(uid).update(updateData);

    // Delete old profile picture from Cloudinary if it exists
    if (oldProfilePicturePublicId) {
      try {
        await deleteProfilePictureFromCloudinary(oldProfilePicturePublicId);
      } catch (deleteError) {
        console.error('Failed to delete old profile picture:', deleteError);
        // Don't fail the request if old picture deletion fails
      }
    }

    res.json({
      message: 'Profile picture uploaded successfully',
      profilePicture: uploadResult.secure_url
    });

  } catch (error) {
    console.error('Upload profile picture error:', error);
    
    if (error.message === 'Failed to upload profile picture to Cloudinary') {
      return res.status(500).json({ error: 'Failed to upload profile picture. Please try again.' });
    }
    
    res.status(500).json({ error: 'Failed to upload profile picture' });
  }
};

// Delete profile picture
const deleteProfilePicture = async (req, res) => {
  try {
    const { uid } = req.user;

    // Get current user data
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    const profilePicturePublicId = userData.profilePicture_public_id;

    if (!profilePicturePublicId) {
      return res.status(404).json({ error: 'No profile picture found' });
    }

    // Delete from Cloudinary
    await deleteProfilePictureFromCloudinary(profilePicturePublicId);

    // Update user document to remove profile picture
    await db.collection('users').doc(uid).update({
      profilePicture: '',
      profilePicture_public_id: '',
      updatedAt: new Date()
    });

    res.json({ message: 'Profile picture deleted successfully' });

  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({ error: 'Failed to delete profile picture' });
  }
};

// Exchange custom token for ID token
const exchangeToken = async (req, res) => {
  try {
    const { customToken } = req.body;

    if (!customToken) {
      return res.status(400).json({ error: 'Custom token is required' });
    }

    // Verify the custom token
    const decodedToken = await auth.verifyIdToken(customToken);
    
    // Get user data from Firestore
    const userDoc = await db.collection('users').doc(decodedToken.uid).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();

    // Create a new ID token (this is what the frontend should use)
    const idToken = await auth.createCustomToken(decodedToken.uid);

    res.json({
      message: 'Token exchange successful',
      idToken: idToken,
      user: {
        uid: decodedToken.uid,
        email: userData.email,
        name: userData.name,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role
      }
    });

  } catch (error) {
    console.error('Token exchange error:', error);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// Signed upload for certifications to bypass preset restrictions
const uploadCertificationSigned = async (req, res) => {
  try {
    console.log('🔍 Signed Upload Debug - Starting signed upload...');
    
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Validate file type
    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Please select a PDF file' });
    }
    
    // Validate file size (max 10MB for certifications)
    if (req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Certification must be less than 10MB' });
    }

    // Configure Cloudinary
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
      api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
      api_secret: process.env.CLOUDINARY_API_SECRET
    });

    // Upload with explicit public access and no folder restriction
    const result = await cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: '', // No folder restriction
        access_mode: 'public', // Explicit public access
        public_id: `certification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      },
      (error, result) => {
        if (error) {
          console.error('❌ Signed Upload Debug - Cloudinary error:', error);
          return res.status(500).json({ error: 'Upload failed', details: error.message });
        }
        
        console.log('🔍 Signed Upload Debug - Upload result:', {
          url: result.secure_url,
          public_id: result.public_id,
          access_mode: result.access_mode,
          resource_type: result.resource_type,
          folder: result.folder,
          access_control: result.access_control,
          fullResult: result
        });
        
        res.json({
          url: result.secure_url,
          public_id: result.public_id,
          format: result.format,
          size: result.bytes,
          access_mode: result.access_mode,
          resource_type: result.resource_type,
          folder: result.folder,
          access_control: result.access_control
        });
      }
    ).end(req.file.buffer);

  } catch (error) {
    console.error('❌ Signed Upload Debug - Error:', error);
    res.status(500).json({ error: 'Upload failed', details: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  getCertificationStatus,
  uploadProfilePicture,
  deleteProfilePicture,
  exchangeToken,
  uploadCertificationSigned
};