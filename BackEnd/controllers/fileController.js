const { db } = require('../config/firebase');
const { 
  uploadPDFToCloudinary, 
  uploadProfilePictureToCloudinary, 
  uploadCourseMaterialToCloudinary,
  uploadCoursePDFToCloudinary,
  deletePDFFromCloudinary,
  deleteProfilePictureFromCloudinary,
  deleteCourseMaterialFromCloudinary,
  deleteCoursePDFFromCloudinary
} = require('../utils/cloudinary');

// ============================================================================
// CERTIFICATIONS COLLECTION MANAGEMENT
// ============================================================================

// Upload certification
const uploadCertification = async (req, res) => {
  try {
    const { uid } = req.user;

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    // Verify user is a professional
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    if (userData.role !== 'professional') {
      return res.status(403).json({ error: 'Only professionals can upload certifications' });
    }

    // Get existing certification info to delete old file if exists
    const existingCertDoc = await db.collection('certifications').doc(uid).get();
    let oldPublicId = null;
    
    if (existingCertDoc.exists) {
      const existingData = existingCertDoc.data();
      if (existingData.public_id) {
        oldPublicId = existingData.public_id;
      }
    }

    // Upload PDF to Cloudinary
    const uploadResult = await uploadPDFToCloudinary(req.file, 'certifications');

    // Create/update certification document in Firestore
    const certificationData = {
      user_id: uid,
      user_name: userData.name,
      user_email: userData.email,
      file_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      file_name: req.file.originalname,
      file_size: uploadResult.bytes,
      file_type: 'pdf',
      status: 'pending', // pending, verified, rejected
      uploaded_at: new Date(),
      verified_at: null,
      verified_by: null,
      verification_notes: null,
      rejection_reason: null,
      rejection_date: null,
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('certifications').doc(uid).set(certificationData);

    // Update professional document with certification reference
    await db.collection('professionals').doc(uid).update({
      certification_url: uploadResult.secure_url,
      certification_public_id: uploadResult.public_id,
      certification_uploaded_at: new Date(),
      isVerified: false,
      updatedAt: new Date()
    });

    // Delete old certification file if it exists
    if (oldPublicId) {
      try {
        await deletePDFFromCloudinary(oldPublicId);
      } catch (deleteError) {
        console.error('Failed to delete old certification:', deleteError);
      }
    }

    res.json({
      message: 'Certification uploaded successfully',
      certification: {
        id: uid,
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        size: uploadResult.bytes,
        uploaded_at: certificationData.uploaded_at
      }
    });

  } catch (error) {
    console.error('Certification upload error:', error);
    res.status(500).json({ error: 'Certification upload failed' });
  }
};

// Get certification by user ID
const getCertification = async (req, res) => {
  try {
    const { userId } = req.params;
    const { uid } = req.user;

    // Check if user can access this certification
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    const canAccess = uid === userId || userData.role === 'admin';

    if (!canAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const certDoc = await db.collection('certifications').doc(userId).get();
    if (!certDoc.exists) {
      return res.status(404).json({ error: 'Certification not found' });
    }

    const certData = certDoc.data();
    res.json({ certification: certData });

  } catch (error) {
    console.error('Get certification error:', error);
    res.status(500).json({ error: 'Failed to get certification' });
  }
};

// Update certification (only for admin approval/rejection)
const updateCertificationStatus = async (req, res) => {
  try {
    const { uid } = req.user;
    const { userId } = req.params;
    const { status, notes, reason } = req.body;

    // Check if user is admin
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Validate status
    const validStatuses = ['verified', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be verified or rejected' });
    }

    // Get certification data
    const certDoc = await db.collection('certifications').doc(userId).get();
    if (!certDoc.exists) {
      return res.status(404).json({ error: 'Certification not found' });
    }

    const updateData = {
      status,
      updated_at: new Date()
    };

    if (status === 'verified') {
      updateData.verified_at = new Date();
      updateData.verified_by = uid;
      updateData.verification_notes = notes || null;
      updateData.rejection_reason = null;
      updateData.rejection_date = null;
    } else if (status === 'rejected') {
      updateData.rejection_reason = reason || null;
      updateData.rejection_date = new Date();
      updateData.verified_at = null;
      updateData.verified_by = null;
      updateData.verification_notes = null;
    }

    // Update certification document
    await db.collection('certifications').doc(userId).update(updateData);

    // Update professional document
    await db.collection('professionals').doc(userId).update({
      isVerified: status === 'verified',
      verification_notes: updateData.verification_notes,
      verified_by: updateData.verified_by,
      verified_at: updateData.verified_at,
      rejection_reason: updateData.rejection_reason,
      rejection_date: updateData.rejection_date,
      updatedAt: new Date()
    });

    res.json({ 
      message: `Certification ${status} successfully`,
      certification: {
        id: userId,
        status,
        updated_at: updateData.updated_at
      }
    });

  } catch (error) {
    console.error('Certification update error:', error);
    res.status(500).json({ error: 'Failed to update certification status' });
  }
};

// ============================================================================
// PROFILE PICTURES COLLECTION MANAGEMENT
// ============================================================================

// Upload profile picture
const uploadProfilePicture = async (req, res) => {
  try {
    const { uid } = req.user;

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ error: 'Invalid file type. Please upload a valid image file (JPEG, PNG, GIF, or WebP)' });
    }

    // Check file size (10MB limit)
    if (req.file.size > 10 * 1024 * 1024) {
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

    // Create/update profile picture document in Firestore
    const profilePictureData = {
      user_id: uid,
      user_name: userData.name,
      user_email: userData.email,
      user_role: userData.role,
      file_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      file_name: req.file.originalname,
      file_size: uploadResult.bytes,
      file_type: req.file.mimetype,
      uploaded_at: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    };

    await db.collection('profile_pictures').doc(uid).set(profilePictureData);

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
      }
    }

    res.json({
      message: 'Profile picture uploaded successfully',
      profilePicture: {
        id: uid,
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        uploaded_at: profilePictureData.uploaded_at
      }
    });

  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({ error: 'Failed to upload profile picture' });
  }
};

// Get profile picture by user ID
const getProfilePicture = async (req, res) => {
  try {
    const { userId } = req.params;
    const { uid } = req.user;

    // Check if user can access this profile picture
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    const canAccess = uid === userId || userData.role === 'admin';

    if (!canAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const profileDoc = await db.collection('profile_pictures').doc(userId).get();
    if (!profileDoc.exists) {
      return res.status(404).json({ error: 'Profile picture not found' });
    }

    const profileData = profileDoc.data();
    res.json({ profilePicture: profileData });

  } catch (error) {
    console.error('Get profile picture error:', error);
    res.status(500).json({ error: 'Failed to get profile picture' });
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
    const oldProfilePicturePublicId = userData.profilePicture_public_id;

    if (!oldProfilePicturePublicId) {
      return res.status(404).json({ error: 'No profile picture found to delete' });
    }

    // Delete from Cloudinary
    await deleteProfilePictureFromCloudinary(oldProfilePicturePublicId);

    // Delete from Firestore
    await db.collection('profile_pictures').doc(uid).delete();

    // Update user document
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

// ============================================================================
// COURSE MATERIALS COLLECTION MANAGEMENT
// ============================================================================

// Upload course material
const uploadCourseMaterial = async (req, res) => {
  try {
    const { uid } = req.user;
    const { title, description, price, type, category } = req.body;
    const file = req.file;

    // Validate required fields
    if (!title || !description || !price || !type || !category || !file) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Validate type
    const validTypes = ['pdf', 'video'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid course type' });
    }

    // Validate category
    const validCategories = ['psychology', 'psychiatry'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({ error: 'Invalid course category' });
    }

    // Check if user is a verified professional
    const professionalDoc = await db.collection('professionals').doc(uid).get();
    if (!professionalDoc.exists || !professionalDoc.data().isVerified) {
      return res.status(403).json({ error: 'Only verified professionals can upload courses' });
    }

    // Get user data
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();

    // Upload file to Cloudinary using appropriate preset
    let uploadResult;
    if (type === 'pdf') {
      uploadResult = await uploadCoursePDFToCloudinary(file, 'course-materials', {
        public_id: `${uid}_${Date.now()}`
      });
    } else {
      uploadResult = await uploadCourseMaterialToCloudinary(file, 'courses', {
        public_id: `${uid}_${Date.now()}`
      });
    }

    // Create course material document in Firestore
    const courseMaterialData = {
      course_id: null, // Will be set when course is created
      author_id: uid,
      author_name: userData.name,
      author_email: userData.email,
      title,
      description,
      type,
      category,
      price: parseFloat(price),
      file_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      file_name: file.originalname,
      file_size: uploadResult.bytes,
      file_type: file.mimetype,
      status: 'pending', // pending, approved, rejected
      chatbot_index: null, // Will be set for PDFs
      pdf_name: null, // Will be set for PDFs
      uploaded_at: new Date(),
      approved_at: null,
      approved_by: null,
      rejection_reason: null,
      rejection_date: null,
      created_at: new Date(),
      updated_at: new Date()
    };

    const materialRef = await db.collection('course_materials').add(courseMaterialData);

    // If it's a PDF, upload to chatbot system
    if (type === 'pdf') {
      try {
        const pdfName = `${title.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;
        
        const FormData = require('form-data');
        const formData = new FormData();
        formData.append('file', file.buffer, `${pdfName}.pdf`);
        
        const axios = require('axios');
        const chatbotResponse = await axios.post('http://127.0.0.1:8000/upload', formData, {
          headers: formData.getHeaders()
        });
        
        if (chatbotResponse.status === 200) {
          const result = chatbotResponse.data;
          
          // Update course material with chatbot info
          await db.collection('course_materials').doc(materialRef.id).update({
            chatbot_index: result.pdf_name,
            pdf_name: pdfName,
            updated_at: new Date()
          });
        }
      } catch (error) {
        console.error('Failed to upload PDF to chatbot system:', error);
      }
    }

    // Create course document in Firestore
    const courseData = {
      title,
      author: uid,
      type,
      category,
      description,
      price: parseFloat(price),
      storage_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      status: 'pending',
      chatbot_index: courseMaterialData.chatbot_index,
      pdf_name: courseMaterialData.pdf_name,
      material_id: materialRef.id, // Reference to course_materials collection
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const courseRef = await db.collection('courses').add(courseData);

    // Update course material with course ID
    await db.collection('course_materials').doc(materialRef.id).update({
      course_id: courseRef.id,
      updated_at: new Date()
    });

    res.json({
      message: 'Course material uploaded successfully',
      course: {
        id: courseRef.id,
        material_id: materialRef.id,
        title,
        type,
        category,
        price: parseFloat(price),
        status: 'pending',
        uploaded_at: courseMaterialData.uploaded_at
      }
    });

  } catch (error) {
    console.error('Course material upload error:', error);
    res.status(500).json({ error: 'Failed to upload course material' });
  }
};

// Get course material by ID
const getCourseMaterial = async (req, res) => {
  try {
    const { materialId } = req.params;
    const { uid } = req.user;

    // Check if user can access this course material
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    
    const materialDoc = await db.collection('course_materials').doc(materialId).get();
    if (!materialDoc.exists) {
      return res.status(404).json({ error: 'Course material not found' });
    }

    const materialData = materialDoc.data();
    
    // Check access permissions
    const canAccess = uid === materialData.author_id || 
                     userData.role === 'admin' || 
                     (userData.role === 'student' && materialData.status === 'approved');

    if (!canAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ courseMaterial: materialData });

  } catch (error) {
    console.error('Get course material error:', error);
    res.status(500).json({ error: 'Failed to get course material' });
  }
};

// Delete course material
const deleteCourseMaterial = async (req, res) => {
  try {
    const { materialId } = req.params;
    const { uid } = req.user;

    // Check if user can delete this course material
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();
    
    const materialDoc = await db.collection('course_materials').doc(materialId).get();
    if (!materialDoc.exists) {
      return res.status(404).json({ error: 'Course material not found' });
    }

    const materialData = materialDoc.data();
    
    // Check permissions
    const canDelete = uid === materialData.author_id || userData.role === 'admin';

    if (!canDelete) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Delete from Cloudinary
    const resourceType = materialData.type === 'video' ? 'video' : 'raw';
    await deleteCourseMaterialFromCloudinary(materialData.public_id, resourceType);

    // Delete from Firestore
    await db.collection('course_materials').doc(materialId).delete();

    // Update related course if exists
    if (materialData.course_id) {
      await db.collection('courses').doc(materialData.course_id).delete();
    }

    res.json({ message: 'Course material deleted successfully' });

  } catch (error) {
    console.error('Delete course material error:', error);
    res.status(500).json({ error: 'Failed to delete course material' });
  }
};

// ============================================================================
// ADMIN FUNCTIONS
// ============================================================================

// Get all certifications (admin only)
const getAllCertifications = async (req, res) => {
  try {
    const { uid } = req.user;

    // Check if user is admin
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { status, limit = 50, offset = 0 } = req.query;
    
    let query = db.collection('certifications');
    
    if (status) {
      query = query.where('status', '==', status);
    }

    const snapshot = await query
      .orderBy('uploaded_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const certifications = [];
    snapshot.docs.forEach(doc => {
      certifications.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({ certifications });

  } catch (error) {
    console.error('Get all certifications error:', error);
    res.status(500).json({ error: 'Failed to get certifications' });
  }
};

// Get all course materials (admin only)
const getAllCourseMaterials = async (req, res) => {
  try {
    const { uid } = req.user;

    // Check if user is admin
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists || userDoc.data().role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { status, type, author, limit = 50, offset = 0 } = req.query;
    
    let query = db.collection('course_materials');
    
    if (status) query = query.where('status', '==', status);
    if (type) query = query.where('type', '==', type);
    if (author) query = query.where('author_id', '==', author);

    const snapshot = await query
      .orderBy('uploaded_at', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const courseMaterials = [];
    snapshot.docs.forEach(doc => {
      courseMaterials.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({ courseMaterials });

  } catch (error) {
    console.error('Get all course materials error:', error);
    res.status(500).json({ error: 'Failed to get course materials' });
  }
};

module.exports = {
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
};
