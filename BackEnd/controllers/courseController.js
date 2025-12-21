const { db } = require('../config/firebase');
const cloudinary = require('../config/cloudinary');
const { uploadPDF } = require('../utils/chatbot');
const { uploadCourseMaterial, handleMulterError } = require('../middleware/upload');
const { uploadCourseMaterialToCloudinary, uploadCoursePDFToCloudinary } = require('../utils/cloudinary');

// Upload course
const uploadCourse = async (req, res) => {
  try {
    const { uid } = req.user;
    const { title, description, price, type, category, cloudinaryUrl, cloudinaryPublicId } = req.body;
    const file = req.files?.courseMaterial?.[0];
    const thumbnailFile = req.files?.thumbnail?.[0];


    // Validate required fields
    if (!title || !description || !price || !type || !category) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // For PDF courses, either file or cloudinaryUrl must be provided
    if (type === 'pdf' && !file && !cloudinaryUrl) {
      return res.status(400).json({ error: 'PDF file or Cloudinary URL is required' });
    }

    // For video courses, file is required
    if (type === 'video' && !file) {
      return res.status(400).json({ error: 'Video file is required' });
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

    // Check if a course with the same title already exists by this professional
    const existingCoursesQuery = await db.collection('courses')
      .where('author', '==', uid)
      .where('title', '==', title)
      .limit(1)
      .get();
    
    let existingCourseId = null;
    let existingCourseData = null;
    if (!existingCoursesQuery.empty) {
      existingCourseId = existingCoursesQuery.docs[0].id;
      existingCourseData = existingCoursesQuery.docs[0].data();
      console.log(`🔄 Found existing course with same title, will update: ${existingCourseId}`);
    }

    // Handle file upload to Cloudinary
    let uploadResult;
    
    if (type === 'pdf' && cloudinaryUrl && cloudinaryPublicId) {
      // PDF is already uploaded to Cloudinary, use the provided URL and public_id
      uploadResult = {
        secure_url: cloudinaryUrl,
        public_id: cloudinaryPublicId,
        format: 'pdf',
        bytes: 0 // We don't have the file size from the pre-upload
      };
      console.log('✅ Using pre-uploaded PDF from Cloudinary:', cloudinaryUrl);
    } else if (file) {
      // Upload file to Cloudinary using appropriate preset
      if (type === 'pdf') {
        // Use course PDF preset for PDF materials
        uploadResult = await uploadCoursePDFToCloudinary(file, 'course-materials', {
          public_id: `${uid}_${Date.now()}`
        });
      } else {
        // Use course material preset for videos
        uploadResult = await uploadCourseMaterialToCloudinary(file, 'courses', {
          public_id: `${uid}_${Date.now()}`
        });
      }
    } else {
      throw new Error('No file or Cloudinary URL provided');
    }

    // Handle thumbnail upload to Cloudinary
    let thumbnailResult = null;
    if (thumbnailFile) {
      try {
        const { uploadCourseThumbnailToCloudinary } = require('../utils/cloudinary');
        thumbnailResult = await uploadCourseThumbnailToCloudinary(thumbnailFile, 'course-thumbnails', {
          public_id: `thumbnail_${uid}_${Date.now()}`
        });
        console.log('✅ Thumbnail uploaded to Cloudinary:', thumbnailResult.secure_url);
      } catch (thumbnailError) {
        console.error('⚠️ Failed to upload thumbnail:', thumbnailError);
        // Don't fail the request if thumbnail upload fails
      }
    }

    // If it's a PDF, upload to chatbot system (localhost:8000/upload)
    let chatbotUploadResult = null;
    if (type === 'pdf') {
      try {
        // Generate a consistent PDF name for chatbot system (without timestamp for replacement)
        // This allows the same course to be updated and replace the existing PDF in chatbot system
        const pdfName = `${title.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
        
        console.log(`🔄 Uploading PDF to chatbot system: ${pdfName}`);
        console.log(`🔍 PDF Upload Debug - Type: ${type}, Cloudinary URL: ${cloudinaryUrl}, File: ${file ? 'Present' : 'Not present'}`);
        
        // Create FormData for the chatbot upload
        const FormData = require('form-data');
        const formData = new FormData();
        
        if (cloudinaryUrl && cloudinaryPublicId) {
          // PDF is already uploaded to Cloudinary, download it and upload to chatbot
          console.log('📥 Downloading PDF from Cloudinary for chatbot upload');
          
          // Download the PDF from Cloudinary
          const pdfResponse = await fetch(cloudinaryUrl);
          if (!pdfResponse.ok) {
            throw new Error('Failed to download PDF from Cloudinary');
          }
          
          const pdfBuffer = Buffer.from(await pdfResponse.arrayBuffer());
          formData.append('file', pdfBuffer, `${pdfName}.pdf`);
        } else if (file) {
          // Upload the file buffer directly with title as filename
          formData.append('file', file.buffer, `${pdfName}.pdf`);
        }
        
        console.log(`🚀 Sending request to chatbot server: http://127.0.0.1:8000/upload`);
        const axios = require('axios');
        const chatbotResponse = await axios.post('http://127.0.0.1:8000/upload', formData, {
          headers: {
            ...formData.getHeaders()
          }
        });
        
        console.log(`📡 Chatbot server response status: ${chatbotResponse.status}`);
        
        if (chatbotResponse.status === 200) {
          const result = chatbotResponse.data;
          console.log(`📄 Chatbot server response:`, result);
          chatbotUploadResult = {
            index_name: result.pdf_name,
            pdf_name: pdfName, // Store the exact PDF name for chatbot queries
            success: true
          };
          console.log(`✅ PDF uploaded to chatbot system successfully: ${pdfName}`);
        } else {
          console.error('❌ Chatbot upload failed:', chatbotResponse.data);
          console.error('❌ Response status:', chatbotResponse.status);
        }
      } catch (error) {
        console.error('❌ Failed to upload PDF to chatbot system:', error);
        // Continue with course creation even if chatbot upload fails
      }
    }

    // Create or update course document in Firestore
    const courseData = {
      title,
      author: uid,
      type,
      category,
      description,
      price: parseFloat(price),
      storage_url: uploadResult.secure_url,
      public_id: uploadResult.public_id,
      status: 'approved', // Auto-approve for verified professionals
      chatbot_index: chatbotUploadResult ? chatbotUploadResult.index_name : null,
      pdf_name: chatbotUploadResult ? chatbotUploadResult.pdf_name : null, // Store PDF name for chatbot queries
      updatedAt: new Date()
    };

    // Add thumbnail data if uploaded
    if (thumbnailResult) {
      courseData.thumbnail_url = thumbnailResult.secure_url;
      courseData.thumbnail_public_id = thumbnailResult.public_id;
    }

    let courseRef;
    if (existingCourseId) {
      // Update existing course
      courseRef = db.collection('courses').doc(existingCourseId);
      await courseRef.update(courseData);
      console.log(`✅ Updated existing course: ${existingCourseId}`);
      
      // Clean up old Cloudinary file if it exists and is different
      if (existingCourseData.public_id && existingCourseData.public_id !== uploadResult.public_id) {
        try {
          const { deletePDFFromCloudinary } = require('../utils/cloudinary');
          await deletePDFFromCloudinary(existingCourseData.public_id);
          console.log(`🗑️ Deleted old Cloudinary file: ${existingCourseData.public_id}`);
        } catch (cleanupError) {
          console.error('⚠️ Failed to delete old Cloudinary file:', cleanupError);
          // Don't fail the request if cleanup fails
        }
      }
    } else {
      // Create new course
      courseData.sold_count = 0; // Track number of sales (only for new courses)
      courseData.createdAt = new Date();
      courseRef = await db.collection('courses').add(courseData);
      console.log(`✅ Created new course: ${courseRef.id}`);
    }

    res.status(201).json({
      message: 'Course uploaded successfully',
      courseId: courseRef.id,
      course: courseData
    });

  } catch (error) {
    console.error('Course upload error:', error);
    res.status(500).json({ error: 'Failed to upload course' });
  }
};

// Get all courses (with filtering and sorting)
const getAllCourses = async (req, res) => {
  try {
    const { status, type, author, category, search, sortBy, sortOrder } = req.query;
    let query = db.collection('courses');

    // Apply filters
    if (status) query = query.where('status', '==', status);
    if (type) query = query.where('type', '==', type);
    if (author) query = query.where('author', '==', author);
    if (category) query = query.where('category', '==', category);

    const snapshot = await query.get();
    let courses = [];

    for (const doc of snapshot.docs) {
      const courseData = doc.data();
      
      // Get author name
      const authorDoc = await db.collection('users').doc(courseData.author).get();
      const authorName = authorDoc.exists ? authorDoc.data().name : 'Unknown';

      courses.push({
        id: doc.id,
        ...courseData,
        authorName
      });
    }

    // Apply search filter if provided
    if (search) {
      const searchLower = search.toLowerCase();
      courses = courses.filter(course => 
        course.title.toLowerCase().includes(searchLower) ||
        course.description.toLowerCase().includes(searchLower) ||
        course.authorName.toLowerCase().includes(searchLower)
      );
    }

    // Apply sorting
    if (sortBy) {
      const order = sortOrder === 'desc' ? -1 : 1;
      courses.sort((a, b) => {
        let aValue = a[sortBy];
        let bValue = b[sortBy];
        
        // Handle different data types
        if (sortBy === 'price' || sortBy === 'sold_count') {
          aValue = parseFloat(aValue) || 0;
          bValue = parseFloat(bValue) || 0;
        } else if (sortBy === 'createdAt') {
          aValue = new Date(aValue).getTime();
          bValue = new Date(bValue).getTime();
        } else {
          aValue = String(aValue).toLowerCase();
          bValue = String(bValue).toLowerCase();
        }
        
        if (aValue < bValue) return -1 * order;
        if (aValue > bValue) return 1 * order;
        return 0;
      });
    }

    res.json({ courses });

  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ error: 'Failed to get courses' });
  }
};

// Get course by ID
const getCourseById = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { uid } = req.user;

    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();

    // Get author name
    const authorDoc = await db.collection('users').doc(courseData.author).get();
    const authorName = authorDoc.exists ? authorDoc.data().name : 'Unknown';

    // Check if user is the author of this course (professional viewing their own course)
    const isAuthor = courseData.author === uid;

    // Check if user has purchased this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const hasPurchased = userData.purchased_courses && userData.purchased_courses.includes(courseId);

    // Determine access level
    let accessLevel = 'none';
    let accessType = 'none';
    
    if (isAuthor || hasPurchased) {
      accessLevel = 'full';
      accessType = isAuthor ? 'author' : 'purchased';
    } else if (courseData.type === 'pdf' || courseData.type === 'video') {
      accessLevel = 'preview';
      accessType = 'preview';
    }

    res.json({
      course: {
        id: courseId,
        ...courseData,
        authorName,
        accessLevel,
        accessType,
        chatbotEnabled: (isAuthor || hasPurchased) && courseData.type === 'pdf' && courseData.pdf_name ? true : false
      }
    });

  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({ error: 'Failed to get course' });
  }
};

// Get purchased courses for user
const getPurchasedCourses = async (req, res) => {
  try {
    const { userId } = req.params;
    const { uid } = req.user;
    
    // Verify that the userId matches the authenticated user's UID
    if (userId !== uid) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const userDoc = await db.collection('users').doc(uid).get();
    
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const userData = userDoc.data();

    const purchasedCourses = [];
    
    // Handle case where purchased_courses might be undefined or null
    const courseIds = userData.purchased_courses || [];
    
    for (const courseId of courseIds) {
      const courseDoc = await db.collection('courses').doc(courseId).get();
      if (courseDoc.exists) {
        const courseData = courseDoc.data();
        
        // Get author name
        const authorDoc = await db.collection('users').doc(courseData.author).get();
        const authorName = authorDoc.exists ? authorDoc.data().name : 'Unknown';

        purchasedCourses.push({
          id: courseId,
          ...courseData,
          authorName
        });
      }
    }

    res.json({ courses: purchasedCourses });

  } catch (error) {
    console.error('Get purchased courses error:', error);
    res.status(500).json({ error: 'Failed to get purchased courses' });
  }
};

// Update course
const updateCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { uid } = req.user;
    const { title, description, price } = req.body;

    // Check if course exists and user is the author
    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();
    if (courseData.author !== uid) {
      return res.status(403).json({ error: 'Only course author can update course' });
    }

    // Update course data
    const updateData = {
      updatedAt: new Date()
    };

    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (price) updateData.price = parseFloat(price);

    await db.collection('courses').doc(courseId).update(updateData);

    res.json({ message: 'Course updated successfully' });

  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({ error: 'Failed to update course' });
  }
};

// Update course with thumbnail
const updateCourseWithThumbnail = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { uid } = req.user;
    const { title, description, price } = req.body;
    const thumbnailFile = req.file;

    // Check if course exists and user is the author
    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();
    if (courseData.author !== uid) {
      return res.status(403).json({ error: 'Only course author can update course' });
    }

    // Update course data
    const updateData = {
      updatedAt: new Date()
    };

    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (price) updateData.price = parseFloat(price);

    // Handle thumbnail upload to Cloudinary
    if (thumbnailFile) {
      try {
        const { uploadCourseThumbnailToCloudinary, deleteProfilePictureFromCloudinary } = require('../utils/cloudinary');
        const thumbnailResult = await uploadCourseThumbnailToCloudinary(thumbnailFile, 'course-thumbnails', {
          public_id: `thumbnail_${uid}_${Date.now()}`
        });
        
        updateData.thumbnail_url = thumbnailResult.secure_url;
        updateData.thumbnail_public_id = thumbnailResult.public_id;
        
        console.log('✅ Thumbnail updated in Cloudinary:', thumbnailResult.secure_url);
        
        // Clean up old thumbnail if it exists
        if (courseData.thumbnail_public_id) {
          try {
            await deleteProfilePictureFromCloudinary(courseData.thumbnail_public_id);
            console.log(`🗑️ Deleted old thumbnail: ${courseData.thumbnail_public_id}`);
          } catch (cleanupError) {
            console.error('⚠️ Failed to delete old thumbnail:', cleanupError);
            // Don't fail the request if cleanup fails
          }
        }
      } catch (thumbnailError) {
        console.error('⚠️ Failed to upload thumbnail:', thumbnailError);
        return res.status(500).json({ error: 'Failed to upload thumbnail' });
      }
    }

    await db.collection('courses').doc(courseId).update(updateData);

    res.json({ message: 'Course updated successfully' });

  } catch (error) {
    console.error('Update course with thumbnail error:', error);
    res.status(500).json({ error: 'Failed to update course' });
  }
};

// Delete course
const deleteCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { uid } = req.user;

    // Check if course exists and user is the author
    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();
    if (courseData.author !== uid) {
      return res.status(403).json({ error: 'Only course author can delete course' });
    }

    // Delete from Cloudinary
    if (courseData.public_id) {
      await cloudinary.uploader.destroy(courseData.public_id);
    }

    // Delete from Firestore
    await db.collection('courses').doc(courseId).delete();

    res.json({ message: 'Course deleted successfully' });

  } catch (error) {
    console.error('Delete course error:', error);
    res.status(500).json({ error: 'Failed to delete course' });
  }
};

// Chatbot query endpoint
const submitChatbotQuery = async (req, res) => {
  try {
    const { userQuery, courseId } = req.body;
    const { uid } = req.user;

    // Validate required fields
    if (!userQuery || !courseId) {
      return res.status(400).json({ error: 'User query and course ID are required' });
    }

    // Get course data first
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();

    // Check if user has access to this course (purchased or is the author)
    const userDoc = await db.collection('users').doc(uid).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const userData = userDoc.data();
    const hasPurchased = userData.purchased_courses && userData.purchased_courses.includes(courseId);
    const isAuthor = courseData.author === uid;
    
    if (!hasPurchased && !isAuthor) {
      return res.status(403).json({ error: 'You must purchase this course to access the chatbot' });
    }
    if (courseData.type !== 'pdf') {
      return res.status(400).json({ error: 'Chatbot is only available for PDF courses' });
    }
    
    if (!courseData.pdf_name) {
      return res.status(400).json({ error: 'This course does not have chatbot functionality enabled' });
    }

    console.log(`🤖 Chatbot query for course ${courseId} (PDF: ${courseData.pdf_name}) by user ${uid}`);

    // Send query to chatbot system using the course's PDF name
    const axios = require('axios');
    const chatbotResponse = await axios.post('http://127.0.0.1:8000/answer', {
      user_query: userQuery,
      pdf_name: courseData.pdf_name
    }, {
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (chatbotResponse.status === 200) {
      const result = chatbotResponse.data;
      
      // Store the chat interaction for analytics
      try {
        await db.collection('course_chat_interactions').add({
          userId: uid,
          courseId: courseId,
          userQuery: userQuery,
          botResponse: result.answer,
          pdfName: courseData.pdf_name,
          timestamp: new Date()
        });
      } catch (storeError) {
        console.error('Failed to store chat interaction:', storeError);
        // Don't fail the request if storing fails
      }
      
      res.json({ 
        answer: result.answer,
        success: true,
        courseTitle: courseData.title,
        pdfName: courseData.pdf_name
      });
    } else {
      console.error('Chatbot query failed:', chatbotResponse.data);
      res.status(500).json({ error: 'Failed to get answer from chatbot. Please try again.' });
    }

  } catch (error) {
    console.error('Chatbot query error:', error);
    res.status(500).json({ error: 'Failed to process chatbot query' });
  }
};

// Get course preview (for PDFs - first 2 pages, for videos - 30 seconds)
const getCoursePreview = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { uid } = req.user;

    const courseDoc = await db.collection('courses').doc(courseId).get();
    
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();

    // Check if user is the author of this course (professional viewing their own course)
    const isAuthor = courseData.author === uid;

    // Check if user has purchased this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    const hasPurchased = userData.purchased_courses && userData.purchased_courses.includes(courseId);

    // If user is the author or has purchased, return full access with chatbot enabled
    if (isAuthor || hasPurchased) {
      return res.json({
        course: {
          id: courseId,
          ...courseData,
          accessLevel: 'full',
          accessType: isAuthor ? 'author' : 'purchased',
          previewUrl: courseData.storage_url,
          chatbotEnabled: courseData.type === 'pdf' && courseData.pdf_name ? true : false,
          previewMetadata: isAuthor ? {
            previewType: courseData.type,
            previewMessage: isAuthor ? 'Your Course - Full Access' : 'Full Access Available',
            isAuthor: true
          } : null
        }
      });
    }

    // For unpurchased courses, return limited preview only
    let previewUrl = courseData.storage_url;
    let previewMetadata = {};
    
    if (courseData.type === 'pdf') {
      // For PDFs, return the full URL but with preview limitations
      // The frontend will handle the visual limitation with overlay
      previewUrl = courseData.storage_url;
      previewMetadata = {
        previewType: 'pdf',
        previewPages: 2,
        previewMessage: 'Preview: First 2 pages only'
      };
    } else if (courseData.type === 'video') {
      // For videos, return preview URL (frontend will handle 30-second preview)
      previewUrl = courseData.storage_url;
      previewMetadata = {
        previewType: 'video',
        previewDuration: 30,
        previewMessage: 'Preview: First 30 seconds only'
      };
    }

    res.json({
      course: {
        id: courseId,
        ...courseData,
        accessLevel: 'preview',
        previewUrl,
        previewMetadata,
        chatbotEnabled: false // Chatbot disabled for preview
      }
    });

  } catch (error) {
    console.error('Get course preview error:', error);
    res.status(500).json({ error: 'Failed to get course preview' });
  }
};

// Get courses by professional
const getProfessionalCourses = async (req, res) => {
  try {
    const { professionalId } = req.params;
    console.log('Getting courses for professional:', professionalId);

    // Get courses for the specific professional
    const coursesSnapshot = await db.collection('courses')
      .where('author', '==', professionalId)
      .get();

    const courses = [];
    coursesSnapshot.forEach(doc => {
      const courseData = doc.data();
      courses.push({
        id: doc.id,
        ...courseData
      });
    });

    // Sort courses by createdAt (descending) on the client side
    courses.sort((a, b) => {
      const createdAtA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt);
      const createdAtB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt);
      return createdAtB - createdAtA;
    });

    res.json({
      courses: courses
    });

  } catch (error) {
    console.error('Get professional courses error:', error);
    res.status(500).json({ error: 'Failed to get professional courses' });
  }
};

// Get professional course statistics
const getProfessionalCourseStats = async (req, res) => {
  try {
    const { professionalId } = req.params;
    console.log('Getting course statistics for professional:', professionalId);

    // Get all courses for the professional
    const coursesSnapshot = await db.collection('courses')
      .where('author', '==', professionalId)
      .get();

    const courses = [];
    coursesSnapshot.forEach(doc => {
      const courseData = doc.data();
      courses.push({
        id: doc.id,
        ...courseData
      });
    });

    // Calculate statistics
    const stats = {
      totalCourses: courses.length,
      approvedCourses: courses.filter(c => c.status === 'approved').length,
      pendingCourses: courses.filter(c => c.status === 'pending').length,
      rejectedCourses: courses.filter(c => c.status === 'rejected').length,
      pdfCourses: courses.filter(c => c.type === 'pdf').length,
      videoCourses: courses.filter(c => c.type === 'video').length,
      totalSales: courses.reduce((sum, c) => sum + (c.sold_count || 0), 0),
      totalRevenue: 0, // Will be calculated from payments
      recentUploads: 0, // Courses uploaded in last 30 days
      averagePrice: 0,
      totalViews: courses.reduce((sum, c) => sum + (c.views || 0), 0)
    };

    // Calculate average price
    if (courses.length > 0) {
      stats.averagePrice = courses.reduce((sum, c) => sum + c.price, 0) / courses.length;
    }

    // Calculate recent uploads (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    stats.recentUploads = courses.filter(c => {
      const createdAt = c.createdAt?.toDate ? c.createdAt.toDate() : new Date(c.createdAt);
      return createdAt > thirtyDaysAgo;
    }).length;

    // Get revenue data from payments
    const paymentsSnapshot = await db.collection('payments')
      .where('professional_id', '==', professionalId)
      .get();

    let totalRevenue = 0;
    paymentsSnapshot.forEach(doc => {
      const paymentData = doc.data();
      // Only count course purchase payments
      if (paymentData.type === 'course_purchase') {
        totalRevenue += paymentData.professional_fee || 0;
      }
    });

    stats.totalRevenue = totalRevenue;

    // Get monthly revenue breakdown (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(sixMonthsAgo.getDate() - 180);

    const monthlyRevenue = {};
    const monthlyPayments = await db.collection('payments')
      .where('professional_id', '==', professionalId)
      .where('type', '==', 'course_purchase')
      .where('timestamp', '>=', sixMonthsAgo)
      .get();

    monthlyPayments.forEach(doc => {
      const paymentData = doc.data();
      const month = paymentData.timestamp.toDate().toISOString().slice(0, 7); // YYYY-MM format
      monthlyRevenue[month] = (monthlyRevenue[month] || 0) + (paymentData.professional_fee || 0);
    });

    stats.monthlyRevenue = monthlyRevenue;

    // Get top performing courses
    const topCourses = courses
      .sort((a, b) => (b.sold_count || 0) - (a.sold_count || 0))
      .slice(0, 5)
      .map(course => ({
        id: course.id,
        title: course.title,
        type: course.type,
        sales: course.sold_count || 0,
        price: course.price,
        revenue: (course.sold_count || 0) * course.price * 0.9 // 90% to professional
      }));

    stats.topCourses = topCourses;

    res.json({
      stats,
      courses: courses.length,
      success: true
    });

  } catch (error) {
    console.error('Get professional course stats error:', error);
    res.status(500).json({ error: 'Failed to get course statistics' });
  }
};

// Utility function to check available PDFs in chatbot system
const checkChatbotPDFs = async (req, res) => {
  try {
    const axios = require('axios');
    const response = await axios.get('http://127.0.0.1:8000/pdfs');
    if (response.status === 200) {
      const result = response.data;
      res.json({
        available_pdfs: result.pdf_names,
        count: result.pdf_names.length
      });
    } else {
      res.status(500).json({ error: 'Failed to fetch PDFs from chatbot system' });
    }
  } catch (error) {
    console.error('Failed to check chatbot PDFs:', error);
    res.status(500).json({ error: 'Failed to connect to chatbot system' });
  }
};

module.exports = {
  uploadCourse,
  getAllCourses,
  getCourseById,
  getCoursePreview,
  getPurchasedCourses,
  updateCourse,
  updateCourseWithThumbnail,
  deleteCourse,
  submitChatbotQuery,
  getProfessionalCourses,
  getProfessionalCourseStats,
  checkChatbotPDFs
};