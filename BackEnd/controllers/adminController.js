const { db } = require('../config/firebase');
const { 
  testEmail,
  sendProfessionalApprovalEmail,
  sendProfessionalRejectionEmail
} = require('../utils/email');

// Get verification queue (pending professional verifications)
const getVerificationQueue = async (req, res) => {
  try {
    const professionalsSnapshot = await db.collection('professionals')
      .where('isVerified', '==', false)
      .get();

    const verificationQueue = [];

    for (const doc of professionalsSnapshot.docs) {
      const professionalData = doc.data();
      
      // Only include professionals who have uploaded certifications
      if (!professionalData.certification_url) {
        continue;
      }
      
      // Get user data
      const userDoc = await db.collection('users').doc(doc.id).get();
      const userData = userDoc.exists ? userDoc.data() : null;

      if (userData) {
        verificationQueue.push({
          uid: doc.id,
          name: userData.name,
          email: userData.email,
          bio: professionalData.bio,
          categories: professionalData.categories || [],
          certification_url: professionalData.certification_url,
          certification_uploaded_at: professionalData.certification_uploaded_at,
          createdAt: professionalData.createdAt,
          updatedAt: professionalData.updatedAt
        });
      }
    }

    // Sort by certification upload date (most recent first)
    verificationQueue.sort((a, b) => {
      const dateA = a.certification_uploaded_at?.toDate() || new Date(0);
      const dateB = b.certification_uploaded_at?.toDate() || new Date(0);
      return dateB - dateA;
    });

    res.json({ verificationQueue });

  } catch (error) {
    console.error('Get verification queue error:', error);
    res.status(500).json({ error: 'Failed to get verification queue' });
  }
};

// Get verification logs (basic version)
const getVerificationLogsBasic = async (req, res) => {
  try {
    const { limit = 50 } = req.query;
    
    const logsSnapshot = await db.collection('verification_logs')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const logs = [];
    for (const doc of logsSnapshot.docs) {
      const logData = doc.data();
      logs.push({
        id: doc.id,
        ...logData,
        timestamp: logData.timestamp?.toDate() || new Date()
      });
    }

    res.json({ logs });

  } catch (error) {
    console.error('Get verification logs error:', error);
    res.status(500).json({ error: 'Failed to get verification logs' });
  }
};

// Get certification statistics (basic version)
const getCertificationStatsBasic = async (req, res) => {
  try {
    const [pendingSnapshot, verifiedSnapshot, rejectedSnapshot] = await Promise.all([
      db.collection('professionals').where('isVerified', '==', false).get(),
      db.collection('professionals').where('isVerified', '==', true).get(),
      db.collection('verification_logs').where('action', '==', 'rejected').get()
    ]);

    const stats = {
      totalPending: pendingSnapshot.size,
      totalVerified: verifiedSnapshot.size,
      totalRejected: rejectedSnapshot.size,
      todayApprovals: 0
    };

    // Calculate today's approvals
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Simplified - just get all approved logs and filter in memory
    const allApprovedLogsSnapshot = await db.collection('verification_logs')
      .where('action', '==', 'approved')
      .get();
    
    // Filter for today's approvals in memory
    const todayApprovals = allApprovedLogsSnapshot.docs.filter(doc => {
      const logData = doc.data();
      const logDate = logData.timestamp?.toDate() || new Date();
      return logDate >= today;
    });
    
    stats.todayApprovals = todayApprovals.length;

    res.json(stats);

  } catch (error) {
    console.error('Get certification stats error:', error);
    res.status(500).json({ error: 'Failed to get certification statistics' });
  }
};

// Approve professional verification
const approveProfessional = async (req, res) => {
  try {
    const { professionalId } = req.params;
    const { reason } = req.body;

    console.log(`Starting approval process for professional: ${professionalId}`);

    // Check if professional exists
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    
    if (professionalData.isVerified) {
      return res.status(400).json({ error: 'Professional is already verified' });
    }

    // Get user data for email notification
    const userDoc = await db.collection('users').doc(professionalId).get();
    const userData = userDoc.exists ? userDoc.data() : null;

    if (!userData) {
      return res.status(404).json({ error: 'User data not found' });
    }

    console.log(`User data found for approval: ${userData.email}`);

    // Update verification status
    const updateData = {
      isVerified: true,
      verified_at: new Date(),
      verification_date: new Date(), // Keep for backward compatibility
      verified_by: 'admin', // Simplified - no req.user
      verification_notes: reason || 'Approved by admin',
      verification_rejected: false, // Clear any previous rejection
      rejection_reason: null, // Clear rejection reason
      rejection_date: null, // Clear rejection date
      updatedAt: new Date()
    };

    await db.collection('professionals').doc(professionalId).update(updateData);
    console.log('Professional verification status updated');

    // Also update the user record with verification status
    await db.collection('users').doc(professionalId).update({
      isVerified: true,
      verificationStatus: 'verified',
      verified_at: new Date(),
      updatedAt: new Date()
    });
    console.log('User verification status updated');

    // Create verification log
    const verificationLog = {
      professional_id: professionalId,
      admin_id: 'admin', // Simplified
      action: 'approved',
      notes: reason || 'Approved by admin',
      timestamp: new Date(),
      user_email: userData.email,
      user_name: userData.name
    };

    await db.collection('verification_logs').add(verificationLog);
    console.log('Verification log created');

    // Send approval email
    try {
      await sendProfessionalApprovalEmail({
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email
      });
      console.log('Professional approval email sent');
    } catch (emailError) {
      console.error('Failed to send approval email:', emailError);
    }

    console.log(`Professional ${professionalId} approved successfully`);

    res.json({ 
      message: 'Professional verification approved successfully',
      professional: {
        uid: professionalId,
        email: userData.email,
        name: userData.name,
        verified_at: updateData.verified_at,
        verified_by: 'admin'
      }
    });

  } catch (error) {
    console.error('Approve professional error:', error);
    res.status(500).json({ error: 'Failed to approve professional' });
  }
};

// Reject professional verification (with complete data deletion)
const rejectProfessional = async (req, res) => {
  try {
    const { professionalId } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }

    console.log(`Starting rejection process for professional: ${professionalId}`);

    // Check if professional exists
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();
    
    if (professionalData.isVerified) {
      return res.status(400).json({ error: 'Professional is already verified' });
    }

    // Get user data before deletion for email notification
    const userDoc = await db.collection('users').doc(professionalId).get();
    const userData = userDoc.exists ? userDoc.data() : null;

    if (!userData) {
      return res.status(404).json({ error: 'User data not found' });
    }

    console.log(`User data found for rejection: ${userData.email}`);

    // Create verification log BEFORE deletion
    const verificationLog = {
      professional_id: professionalId,
      admin_id: 'admin', // Simplified
      action: 'rejected',
      notes: reason,
      timestamp: new Date(),
      user_email: userData.email,
      user_name: userData.name
    };

    await db.collection('verification_logs').add(verificationLog);
    console.log('Verification log created');

    // Delete Cloudinary certification file if exists
    if (professionalData.certification_public_id) {
      try {
        const { deletePDFFromCloudinary } = require('../utils/cloudinary');
        await deletePDFFromCloudinary(professionalData.certification_public_id);
        console.log('Certification file deleted from Cloudinary');
      } catch (cloudinaryError) {
        console.error('Failed to delete certification from Cloudinary:', cloudinaryError);
        // Continue with deletion even if Cloudinary fails
      }
    }

    // Delete professional document
    await db.collection('professionals').doc(professionalId).delete();
    console.log('Professional document deleted');

    // Delete user document
    await db.collection('users').doc(professionalId).delete();
    console.log('User document deleted');

    // Delete user from Firebase Auth
    try {
      const { auth } = require('../config/firebase');
      await auth.deleteUser(professionalId);
      console.log('User deleted from Firebase Auth');
    } catch (authError) {
      console.error('Failed to delete user from Firebase Auth:', authError);
      // Continue even if Auth deletion fails
    }

    // Send rejection email
    try {
      await sendProfessionalRejectionEmail({
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email
      }, reason);
      console.log('Professional rejection email sent');
    } catch (emailError) {
      console.error('Failed to send rejection email:', emailError);
    }

    console.log(`Professional ${professionalId} completely removed from system`);

    res.json({ 
      message: 'Professional verification rejected and account permanently deleted',
      deleted: {
        professional: true,
        user: true,
        firebase_auth: true,
        cloudinary_file: professionalData.certification_public_id ? true : false
      }
    });

  } catch (error) {
    console.error('Reject professional error:', error);
    res.status(500).json({ error: 'Failed to reject professional' });
  }
};

// Course moderation functions removed - courses are auto-approved for verified professionals

// Get platform revenue and analytics
const getPlatformRevenue = async (req, res) => {
  try {
    const paymentsSnapshot = await db.collection('payments').get();
    
    let totalRevenue = 0;
    let courseRevenue = 0;
    let appointmentRevenue = 0;
    const monthlyRevenue = {};
    const recentTransactions = [];

    for (const doc of paymentsSnapshot.docs) {
      const paymentData = doc.data();
      const amount = paymentData.amount_paid;
      const platformFee = paymentData.platform_fee;
      
      totalRevenue += platformFee;
      
      if (paymentData.type === 'course_purchase') {
        courseRevenue += platformFee;
      } else if (paymentData.type === 'appointment') {
        appointmentRevenue += platformFee;
      }

      // Monthly revenue breakdown
      const month = new Date(paymentData.timestamp.toDate()).toISOString().slice(0, 7);
      monthlyRevenue[month] = (monthlyRevenue[month] || 0) + platformFee;

      // Recent transactions
      if (recentTransactions.length < 20) {
        recentTransactions.push({
          id: doc.id,
          ...paymentData
        });
      }
    }

    // Get user statistics
    const usersSnapshot = await db.collection('users').get();
    const coursesSnapshot = await db.collection('courses').get();
    const bookingsSnapshot = await db.collection('bookings').get();

    const userStats = {
      total: usersSnapshot.size,
      students: 0,
      professionals: 0,
      admins: 0
    };

    for (const doc of usersSnapshot.docs) {
      const userData = doc.data();
      userStats[userData.role + 's']++;
    }

    res.json({
      revenue: {
        total: totalRevenue,
        course: courseRevenue,
        appointment: appointmentRevenue,
        monthly: monthlyRevenue
      },
      statistics: {
        users: userStats,
        courses: coursesSnapshot.size,
        bookings: bookingsSnapshot.size
      },
      recent_transactions: recentTransactions.sort((a, b) => b.timestamp - a.timestamp)
    });

  } catch (error) {
    console.error('Get platform revenue error:', error);
    res.status(500).json({ error: 'Failed to get platform revenue' });
  }
};

// Get all users (for admin management)
const getAllUsers = async (req, res) => {
  try {
    const { role, limit = 50, offset = 0 } = req.query;
    
    let query = db.collection('users');
    
    if (role) {
      query = query.where('role', '==', role);
    }

    const snapshot = await query.limit(parseInt(limit)).offset(parseInt(offset)).get();
    const users = [];

    for (const doc of snapshot.docs) {
      const userData = doc.data();
      
      // Get additional data for professionals
      let professionalData = null;
      if (userData.role === 'professional') {
        const professionalDoc = await db.collection('professionals').doc(doc.id).get();
        if (professionalDoc.exists) {
          professionalData = professionalDoc.data();
        }
      }

      // Convert Firestore timestamps to ISO strings for proper JSON serialization
      const processedUserData = {
        ...userData,
        createdAt: userData.createdAt?.toDate ? userData.createdAt.toDate().toISOString() : userData.createdAt,
        updatedAt: userData.updatedAt?.toDate ? userData.updatedAt.toDate().toISOString() : userData.updatedAt,
        verified_at: userData.verified_at?.toDate ? userData.verified_at.toDate().toISOString() : userData.verified_at,
        lastActiveAt: userData.lastActiveAt?.toDate ? userData.lastActiveAt.toDate().toISOString() : userData.lastActiveAt
      };

      users.push({
        uid: doc.id,
        ...processedUserData,
        professional: professionalData
      });
    }

    res.json({ users });

  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
};

// Get all professionals with certification status
const getAllProfessionals = async (req, res) => {
  try {
    console.log('getAllProfessionals called');
    const { status } = req.query;
    
    let query = db.collection('professionals');
    
    // Filter by verification status if specified
    if (status === 'verified') {
      query = query.where('isVerified', '==', true);
    } else if (status === 'pending') {
      query = query.where('isVerified', '==', false);
    }
    
    const professionalsSnapshot = await query.get();
    const professionals = [];

    for (const doc of professionalsSnapshot.docs) {
      const professionalData = doc.data();
      
      // Get user data
      const userDoc = await db.collection('users').doc(doc.id).get();
      const userData = userDoc.exists ? userDoc.data() : null;

      if (userData) {
        professionals.push({
          uid: doc.id,
          name: userData.name,
          email: userData.email,
          bio: professionalData.bio,
          categories: professionalData.categories || [],
          certification_url: professionalData.certification_url,
          certification_uploaded_at: professionalData.certification_uploaded_at?.toDate ? 
            professionalData.certification_uploaded_at.toDate() : professionalData.certification_uploaded_at,
          isVerified: professionalData.isVerified,
          verified_at: professionalData.verified_at?.toDate ? 
            professionalData.verified_at.toDate() : professionalData.verified_at,
          verified_by: professionalData.verified_by,
          verification_notes: professionalData.verification_notes,
          createdAt: professionalData.createdAt?.toDate ? 
            professionalData.createdAt.toDate() : professionalData.createdAt,
          updatedAt: professionalData.updatedAt?.toDate ? 
            professionalData.updatedAt.toDate() : professionalData.updatedAt
        });
      }
    }

    // Sort by verification date (most recent first)
    professionals.sort((a, b) => {
      const dateA = a.verified_at?.toDate() || new Date(0);
      const dateB = b.verified_at?.toDate() || new Date(0);
      return dateB - dateA;
    });

    console.log(`Found ${professionals.length} professionals with status: ${status || 'all'}`);
    res.json({ professionals });

  } catch (error) {
    console.error('Get all professionals error:', error);
    res.status(500).json({ error: 'Failed to get professionals' });
  }
};

// Get professional details for verification
const getProfessionalDetails = async (req, res) => {
  try {
    const { professionalId } = req.params;

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();

    // Get user data
    const userDoc = await db.collection('users').doc(professionalId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData = userDoc.data();

    res.json({
      professional: {
        uid: professionalId,
        name: userData.name,
        email: userData.email,
        bio: professionalData.bio,
        certification_url: professionalData.certification_url,
        certification_public_id: professionalData.certification_public_id,
        isVerified: professionalData.isVerified,
        certification_uploaded_at: professionalData.certification_uploaded_at,
        createdAt: professionalData.createdAt,
        updatedAt: professionalData.updatedAt
      }
    });

  } catch (error) {
    console.error('Get professional details error:', error);
    res.status(500).json({ error: 'Failed to get professional details' });
  }
};

// Verify professional certification
const verifyProfessional = async (req, res) => {
  try {
    const { professionalId } = req.params;
    const { isVerified, verificationNotes } = req.body;

    // Validate input
    if (typeof isVerified !== 'boolean') {
      return res.status(400).json({ error: 'isVerified must be a boolean value' });
    }

    // Check if professional exists
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }

    const professionalData = professionalDoc.data();

    // Check if certification exists
    if (!professionalData.certification_url) {
      return res.status(400).json({ error: 'Professional has no certification uploaded' });
    }

    // Update verification status
    const updateData = {
      isVerified,
      verification_updated_at: new Date(),
      updatedAt: new Date()
    };

    // Add verification notes if provided
    if (verificationNotes) {
      updateData.verification_notes = verificationNotes;
    }

    // Add verified by admin info
    updateData.verified_by = req.user.uid;
    updateData.verified_at = new Date();

    await db.collection('professionals').doc(professionalId).update(updateData);

    // Create verification log
    const verificationLog = {
      professional_id: professionalId,
      admin_id: req.user.uid,
      action: isVerified ? 'verified' : 'rejected',
      notes: verificationNotes || '',
      timestamp: new Date()
    };

    await db.collection('verification_logs').add(verificationLog);

    res.json({
      message: `Professional ${isVerified ? 'verified' : 'rejected'} successfully`,
      professional: {
        uid: professionalId,
        isVerified,
        verification_updated_at: updateData.verification_updated_at
      }
    });

  } catch (error) {
    console.error('Verify professional error:', error);
    res.status(500).json({ error: 'Failed to verify professional' });
  }
};

// Get verification logs (detailed version with user info)
const getVerificationLogsDetailed = async (req, res) => {
  try {
    const { professionalId, limit = 50 } = req.query;

    let query = db.collection('verification_logs');

    // Filter by professional if provided
    if (professionalId) {
      query = query.where('professional_id', '==', professionalId);
    }

    const snapshot = await query
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const logs = [];

    for (const doc of snapshot.docs) {
      const logData = doc.data();
      
      // Get admin user data
      const adminDoc = await db.collection('users').doc(logData.admin_id).get();
      const adminData = adminDoc.exists ? adminDoc.data() : null;

      // Get professional user data
      const professionalDoc = await db.collection('users').doc(logData.professional_id).get();
      const professionalData = professionalDoc.exists ? professionalDoc.data() : null;

      logs.push({
        id: doc.id,
        professional_id: logData.professional_id,
        professional_name: professionalData?.name || 'Unknown',
        admin_id: logData.admin_id,
        admin_name: adminData?.name || 'Unknown',
        action: logData.action,
        notes: logData.notes,
        timestamp: logData.timestamp
      });
    }

    res.json({ logs });

  } catch (error) {
    console.error('Get verification logs error:', error);
    res.status(500).json({ error: 'Failed to get verification logs' });
  }
};

// Get certification statistics (advanced version with date filters)
const getCertificationStatsAdvanced = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = db.collection('professionals');

    // Apply date filters if provided
    if (startDate) {
      query = query.where('createdAt', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.where('createdAt', '<=', new Date(endDate));
    }

    const snapshot = await query.get();

    const stats = {
      total_professionals: 0,
      verified_professionals: 0,
      pending_verification: 0,
      with_certification: 0,
      without_certification: 0,
      recent_uploads: 0
    };

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const doc of snapshot.docs) {
      const professionalData = doc.data();
      stats.total_professionals++;

      if (professionalData.isVerified) {
        stats.verified_professionals++;
      } else {
        stats.pending_verification++;
      }

      if (professionalData.certification_url) {
        stats.with_certification++;
      } else {
        stats.without_certification++;
      }

      // Count recent uploads (last 30 days)
      if (professionalData.certification_uploaded_at && 
          professionalData.certification_uploaded_at.toDate() > thirtyDaysAgo) {
        stats.recent_uploads++;
      }
    }

    res.json({ stats });

  } catch (error) {
    console.error('Get certification stats error:', error);
    res.status(500).json({ error: 'Failed to get certification statistics' });
  }
};

// Get comprehensive admin statistics
const getAdminStats = async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    switch (timeRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get users data
    const usersSnapshot = await db.collection('users').get();
    const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Get courses data
    const coursesSnapshot = await db.collection('courses').get();
    const courses = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Get admin wallet data (commission only) - this is the correct data source
    const adminWalletDoc = await db.collection('admin_wallet').doc('total').get();
    const adminWalletData = adminWalletDoc.exists ? adminWalletDoc.data() : { 
      total_commission: 0, 
      course_commission: 0, 
      appointment_commission: 0
    };

    // Calculate total revenue from admin wallet (commission is 10% of total payments)
    // So total payments = commission / 0.1
    const totalPayments = adminWalletData.total_commission ? adminWalletData.total_commission / 0.1 : 0;
    const coursePayments = adminWalletData.course_commission ? adminWalletData.course_commission / 0.1 : 0;
    const appointmentPayments = adminWalletData.appointment_commission ? adminWalletData.appointment_commission / 0.1 : 0;

    // Get bookings data (all bookings, not filtered by date for active sessions)
    const bookingsSnapshot = await db.collection('bookings').get();
    const bookings = bookingsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    console.log('📊 Total bookings found:', bookings.length);
    console.log('📊 Bookings data:', bookings.map(b => ({ id: b.id, status: b.status, is_paid: b.is_paid, date: b.date, time: b.time })));

    // Get recent verification logs for activity feed
    const verificationLogsSnapshot = await db.collection('verification_logs')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();
    const verificationLogs = verificationLogsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Calculate statistics
    const stats = {
      // User statistics
      totalUsers: users.length,
      students: users.filter(u => u.role === 'student').length,
      professionals: users.filter(u => u.role === 'professional').length,
      admins: users.filter(u => u.role === 'admin').length,
      activeUsers: users.filter(u => u.status === 'active').length,
      pendingUsers: users.filter(u => u.status === 'pending').length,
      suspendedUsers: users.filter(u => u.status === 'suspended').length,
      
      // User percentages
      studentPercentage: users.length > 0 ? Math.round((users.filter(u => u.role === 'student').length / users.length) * 100) : 0,
      professionalPercentage: users.length > 0 ? Math.round((users.filter(u => u.role === 'professional').length / users.length) * 100) : 0,
      adminPercentage: users.length > 0 ? Math.round((users.filter(u => u.role === 'admin').length / users.length) * 100) : 0,
      
      // User activity
      dailyActiveUsers: users.filter(u => u.lastActiveAt && new Date(u.lastActiveAt) > new Date(Date.now() - 24 * 60 * 60 * 1000)).length,
      weeklyActiveUsers: users.filter(u => u.lastActiveAt && new Date(u.lastActiveAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
      monthlyActiveUsers: users.filter(u => u.lastActiveAt && new Date(u.lastActiveAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length,
      
      // Course statistics
      totalCourses: courses.length,
      pdfCourses: courses.filter(c => c.type === 'pdf').length,
      videoCourses: courses.filter(c => c.type === 'video').length,
      publishedCourses: courses.filter(c => c.status === 'published').length,
      pendingCourseModerations: courses.filter(c => c.status === 'pending').length,
      rejectedCourses: courses.filter(c => c.status === 'rejected').length,
      
      // Revenue statistics (calculated from admin wallet commission)
      totalRevenue: totalPayments,
      monthlyRevenue: totalPayments, // For now, using total as monthly
      previousMonthRevenue: 0, // Would need to calculate from previous month
      revenueGrowth: 0, // Would need to calculate from previous month
      
      // Revenue breakdown (calculated from admin wallet commission)
      pdfCourseRevenue: coursePayments, // Simplified - all course revenue
      videoCourseRevenue: 0, // Would need separate tracking for video vs PDF
      totalCourseRevenue: coursePayments,
      appointmentRevenue: appointmentPayments,
      totalAppointmentRevenue: appointmentPayments,
      platformFee: adminWalletData.total_commission || 0,
      
      // Content performance
      totalViews: courses.reduce((sum, c) => sum + (c.views || 0), 0),
      averageRating: courses.length > 0 ? 
        Math.round((courses.reduce((sum, c) => sum + (c.averageRating || 0), 0) / courses.length) * 10) / 10 : 0,
      chatbotQueries: 0, // Would need to track from chatbot system
      
      // Professional verification
      pendingVerifications: users.filter(u => u.role === 'professional' && u.verificationStatus === 'pending').length,
      
      // Active sessions (confirmed bookings)
      activeSessions: bookings.filter(b => b.status === 'confirmed' && b.is_paid).length,
      
      // Recent activity for dashboard
      recentActivity: verificationLogs.map(log => ({
        id: log.id,
        type: 'professional_verification',
        action: log.action,
        description: `Professional ${log.action === 'approved' ? 'Approved' : 'Rejected'}: ${log.user_name || 'Unknown'} (${log.user_email || 'No email'})`,
        timestamp: log.timestamp?.toDate ? log.timestamp.toDate() : log.timestamp,
        status: 'completed',
        details: {
          professional_id: log.professional_id,
          professional_name: log.user_name,
          professional_email: log.user_email,
          admin_id: log.admin_id,
          notes: log.notes
        }
      }))
    };

    // Debug logging
    console.log('📊 Admin Stats - Admin Wallet Data:', adminWalletData);
    console.log('📊 Admin Stats - Calculated Total Revenue:', totalPayments);
    console.log('📊 Admin Stats - Course Revenue:', coursePayments);
    console.log('📊 Admin Stats - Appointment Revenue:', appointmentPayments);
    console.log('📊 Admin Stats - Active Sessions:', bookings.filter(b => b.status === 'confirmed' && b.is_paid).length);

    res.json({ stats });

  } catch (error) {
    console.error('Get admin stats error:', error);
    res.status(500).json({ error: 'Failed to get admin statistics' });
  }
};

// Get user analytics
const getUserAnalytics = async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    switch (timeRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get users created in time range
    const newUsersSnapshot = await db.collection('users')
      .where('createdAt', '>=', startDate)
      .where('createdAt', '<=', endDate)
      .get();
    
    const newUsers = newUsersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Get user activity data
    const activeUsersSnapshot = await db.collection('users')
      .where('lastActiveAt', '>=', startDate)
      .get();
    
    const activeUsers = activeUsersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const analytics = {
      newUsers: newUsers.length,
      activeUsers: activeUsers.length,
      userGrowth: {
        students: newUsers.filter(u => u.role === 'student').length,
        professionals: newUsers.filter(u => u.role === 'professional').length,
        admins: newUsers.filter(u => u.role === 'admin').length
      },
      userActivity: {
        daily: activeUsers.filter(u => new Date(u.lastActiveAt) > new Date(Date.now() - 24 * 60 * 60 * 1000)).length,
        weekly: activeUsers.filter(u => new Date(u.lastActiveAt) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
        monthly: activeUsers.filter(u => new Date(u.lastActiveAt) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length
      },
      timeRange: {
        start: startDate,
        end: endDate
      }
    };

    res.json({ analytics });

  } catch (error) {
    console.error('Get user analytics error:', error);
    res.status(500).json({ error: 'Failed to get user analytics' });
  }
};

// Get content analytics
const getContentAnalytics = async (req, res) => {
  try {
    const { timeRange = '30d' } = req.query;
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    switch (timeRange) {
      case '7d':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(endDate.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(endDate.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate.setDate(endDate.getDate() - 30);
    }

    // Get courses created in time range
    const coursesSnapshot = await db.collection('courses')
      .where('createdAt', '>=', startDate)
      .where('createdAt', '<=', endDate)
      .get();
    
    const courses = coursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // Get all courses for total stats
    const allCoursesSnapshot = await db.collection('courses').get();
    const allCourses = allCoursesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    const analytics = {
      newContent: {
        total: courses.length,
        pdf: courses.filter(c => c.type === 'pdf').length,
        video: courses.filter(c => c.type === 'video').length
      },
      contentPerformance: {
        totalViews: allCourses.reduce((sum, c) => sum + (c.views || 0), 0),
        averageRating: allCourses.length > 0 ? 
          Math.round((allCourses.reduce((sum, c) => sum + (c.averageRating || 0), 0) / allCourses.length) * 10) / 10 : 0,
        totalRatings: allCourses.reduce((sum, c) => sum + (c.totalRatings || 0), 0)
      },
      contentStatus: {
        published: allCourses.filter(c => c.status === 'published').length,
        pending: allCourses.filter(c => c.status === 'pending').length,
        rejected: allCourses.filter(c => c.status === 'rejected').length
      },
      timeRange: {
        start: startDate,
        end: endDate
      }
    };

    res.json({ analytics });

  } catch (error) {
    console.error('Get content analytics error:', error);
    res.status(500).json({ error: 'Failed to get content analytics' });
  }
};

// Test email system functionality
const testEmailSystem = async (req, res) => {
  try {
    const { testEmail: email } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Test email address is required' });
    }

    // Send test email
    await testEmail(email);
    
    res.json({ 
      message: 'Test email sent successfully',
      testEmail: email
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ error: 'Failed to send test email' });
  }
};

// Get verification logs for admin dashboard (comprehensive version)
const getVerificationLogsDashboard = async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const logsSnapshot = await db.collection('verification_logs')
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const logs = [];
    
    for (const doc of logsSnapshot.docs) {
      const logData = doc.data();
      
      // Get professional info
      const professionalDoc = await db.collection('professionals').doc(logData.professional_id).get();
      const professionalData = professionalDoc.exists ? professionalDoc.data() : null;
      
      // Get user info
      const userDoc = await db.collection('users').doc(logData.professional_id).get();
      const userData = userDoc.exists ? userDoc.data() : null;
      
      // Get admin info
      const adminDoc = await db.collection('users').doc(logData.admin_id).get();
      const adminData = adminDoc.exists ? adminDoc.data() : null;

      logs.push({
        id: doc.id,
        professional: {
          id: logData.professional_id,
          name: userData?.name || 'Unknown',
          email: userData?.email || 'Unknown'
        },
        admin: {
          id: logData.admin_id,
          name: adminData?.name || 'Unknown'
        },
        action: logData.action,
        notes: logData.notes,
        timestamp: logData.timestamp,
        professional_categories: professionalData?.categories || []
      });
    }

    res.json({ logs });

  } catch (error) {
    console.error('Get verification logs error:', error);
    res.status(500).json({ error: 'Failed to get verification logs' });
  }
};

// PDF proxy for downloading certifications
const getCertificationPdf = async (req, res) => {
  try {
    console.log('🔍 PDF Proxy Debug - Starting request');
    const { professionalId } = req.params;
    console.log('🔍 PDF Proxy Debug - Professional ID:', professionalId);
    
    // Get professional data
    console.log('🔍 PDF Proxy Debug - Fetching professional document...');
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      console.log('❌ PDF Proxy Debug - Professional document not found');
      return res.status(404).json({ error: 'Professional not found' });
    }
    
    const professionalData = professionalDoc.data();
    console.log('🔍 PDF Proxy Debug - Professional data:', {
      hasCertificationUrl: !!professionalData.certification_url,
      certificationUrl: professionalData.certification_url,
      isVerified: professionalData.isVerified
    });
    
    if (!professionalData.certification_url) {
      console.log('❌ PDF Proxy Debug - No certification URL found');
      return res.status(404).json({ error: 'No certification document found' });
    }
    
    // Get user data for filename
    console.log('🔍 PDF Proxy Debug - Fetching user data...');
    const userDoc = await db.collection('users').doc(professionalId).get();
    const userData = userDoc.exists ? userDoc.data() : { name: 'Unknown' };
    console.log('🔍 PDF Proxy Debug - User data:', { name: userData.name });
    
    // Test the Cloudinary URL accessibility
    console.log('🔍 PDF Proxy Debug - Testing Cloudinary URL accessibility...');
    try {
      const testResponse = await fetch(professionalData.certification_url, { method: 'HEAD' });
      console.log('🔍 PDF Proxy Debug - Cloudinary URL test result:', {
        status: testResponse.status,
        statusText: testResponse.statusText,
        headers: Object.fromEntries(testResponse.headers.entries())
      });
    } catch (testError) {
      console.log('❌ PDF Proxy Debug - Cloudinary URL test failed:', testError.message);
    }
    
    console.log('🔍 PDF Proxy Debug - Fetching REAL PDF from Cloudinary...');
    
    // Extract public ID from the URL
    const urlParts = professionalData.certification_url.split('/');
    const publicIdWithVersion = urlParts[urlParts.length - 1];
    const publicId = publicIdWithVersion.split('/').slice(1).join('/');
    
    console.log('🔍 PDF Proxy Debug - Extracted public ID:', publicId);
    
    // Use Cloudinary Admin API to download the actual PDF
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    
    try {
      // Get the resource info first
      const resourceInfo = await cloudinary.api.resource(publicId, { resource_type: 'raw' });
      console.log('🔍 PDF Proxy Debug - Resource info:', {
        public_id: resourceInfo.public_id,
        secure_url: resourceInfo.secure_url,
        bytes: resourceInfo.bytes
      });
      
      // Download the actual PDF using the Admin API
      const pdfResponse = await fetch(resourceInfo.secure_url, {
        headers: {
          'Authorization': `Basic ${Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString('base64')}`
        }
      });
      
      if (!pdfResponse.ok) {
        console.log('❌ PDF Proxy Debug - Failed to fetch PDF:', pdfResponse.status, pdfResponse.statusText);
        throw new Error(`Failed to fetch PDF: ${pdfResponse.status}`);
      }
      
      const pdfBuffer = await pdfResponse.arrayBuffer();
      console.log('✅ PDF Proxy Debug - Successfully downloaded REAL PDF, size:', pdfBuffer.byteLength, 'bytes');
      
      // Set appropriate headers for PDF viewing
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="certification-${userData.name || 'professional'}.pdf"`);
      res.setHeader('Content-Length', pdfBuffer.byteLength);
      res.setHeader('Cache-Control', 'no-cache');
      
      console.log('✅ PDF Proxy Debug - Sending REAL PDF to client');
      res.send(Buffer.from(pdfBuffer));
      
    } catch (apiError) {
      console.log('❌ PDF Proxy Debug - Admin API failed:', apiError.message);
      
      // Fallback: Try to download using signed URL
      try {
        const signedUrl = cloudinary.url(publicId, {
          resource_type: 'raw',
          type: 'upload',
          sign_url: true,
          expires_at: Math.floor(Date.now() / 1000) + 3600
        });
        
        console.log('🔍 PDF Proxy Debug - Trying signed URL:', signedUrl);
        const signedResponse = await fetch(signedUrl);
        
        if (signedResponse.ok) {
          const pdfBuffer = await signedResponse.arrayBuffer();
          console.log('✅ PDF Proxy Debug - Signed URL worked, size:', pdfBuffer.byteLength, 'bytes');
          
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `inline; filename="certification-${userData.name || 'professional'}.pdf"`);
          res.setHeader('Content-Length', pdfBuffer.byteLength);
          res.setHeader('Cache-Control', 'no-cache');
          
          res.send(Buffer.from(pdfBuffer));
        } else {
          throw new Error(`Signed URL failed: ${signedResponse.status}`);
        }
      } catch (signedError) {
        console.log('❌ PDF Proxy Debug - Signed URL also failed:', signedError.message);
        throw new Error('All methods failed to access PDF');
      }
    }
    
  } catch (error) {
    console.error('❌ PDF Proxy Debug - Error:', error);
    res.status(500).json({ error: 'Failed to retrieve certification document' });
  }
};

// Test Cloudinary URL accessibility
const testCloudinaryUrl = async (req, res) => {
  try {
    console.log('🔍 Cloudinary Test Debug - Starting test');
    const { professionalId } = req.params;
    console.log('🔍 Cloudinary Test Debug - Professional ID:', professionalId);
    
    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }
    
    const professionalData = professionalDoc.data();
    if (!professionalData.certification_url) {
      return res.status(404).json({ error: 'No certification document found' });
    }
    
    console.log('🔍 Cloudinary Test Debug - Testing URL:', professionalData.certification_url);
    
    // Test different methods
    const results = {};
    
    // Test 1: HEAD request
    try {
      const headResponse = await fetch(professionalData.certification_url, { method: 'HEAD' });
      results.headRequest = {
        status: headResponse.status,
        statusText: headResponse.statusText,
        headers: Object.fromEntries(headResponse.headers.entries())
      };
      console.log('🔍 Cloudinary Test Debug - HEAD request result:', results.headRequest);
    } catch (error) {
      results.headRequest = { error: error.message };
      console.log('❌ Cloudinary Test Debug - HEAD request failed:', error.message);
    }
    
    // Test 2: GET request (first 1KB)
    try {
      const getResponse = await fetch(professionalData.certification_url, { 
        method: 'GET',
        headers: { 'Range': 'bytes=0-1023' }
      });
      results.getRequest = {
        status: getResponse.status,
        statusText: getResponse.statusText,
        headers: Object.fromEntries(getResponse.headers.entries())
      };
      console.log('🔍 Cloudinary Test Debug - GET request result:', results.getRequest);
    } catch (error) {
      results.getRequest = { error: error.message };
      console.log('❌ Cloudinary Test Debug - GET request failed:', error.message);
    }
    
    // Test 3: Google Docs Viewer URL
    const googleDocsUrl = `https://docs.google.com/gview?url=${encodeURIComponent(professionalData.certification_url)}&embedded=true`;
    results.googleDocsUrl = googleDocsUrl;
    console.log('🔍 Cloudinary Test Debug - Google Docs URL:', googleDocsUrl);
    
    res.json({
      originalUrl: professionalData.certification_url,
      results
    });
    
  } catch (error) {
    console.error('❌ Cloudinary Test Debug - Error:', error);
    res.status(500).json({ error: 'Failed to test Cloudinary URL' });
  }
};

// Fix PDF access control in Cloudinary
const fixPdfAccess = async (req, res) => {
  try {
    console.log('🔧 PDF Access Fix Debug - Starting fix');
    const { professionalId } = req.params;
    console.log('🔧 PDF Access Fix Debug - Professional ID:', professionalId);
    
    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(professionalId).get();
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional not found' });
    }
    
    const professionalData = professionalDoc.data();
    if (!professionalData.certification_url) {
      return res.status(404).json({ error: 'No certification document found' });
    }
    
    console.log('🔧 PDF Access Fix Debug - Current URL:', professionalData.certification_url);
    
    // Extract public_id and version from Cloudinary URL
    const urlMatch = professionalData.certification_url.match(/\/upload\/v(\d+)\/(.+)$/);
    if (!urlMatch) {
      return res.status(400).json({ error: 'Invalid Cloudinary URL format' });
    }
    
    const version = urlMatch[1];
    const publicId = urlMatch[2];
    console.log('🔧 PDF Access Fix Debug - Extracted version:', version, 'public_id:', publicId);
    
    // Update the resource to be publicly accessible
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
      api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    
    try {
      // Try different resource types to find the correct one
      const resourceTypes = ['image', 'raw', 'video'];
      let correctResourceType = null;
      let resourceDetails = null;
      
      for (const resourceType of resourceTypes) {
        try {
          resourceDetails = await cloudinary.api.resource(publicId, {
            resource_type: resourceType
          });
          console.log(`🔧 PDF Access Fix Debug - Found resource as ${resourceType}:`, resourceDetails);
          correctResourceType = resourceType;
          break;
        } catch (error) {
          console.log(`🔧 PDF Access Fix Debug - Not found as ${resourceType}:`, error.message);
        }
      }
      
      if (!correctResourceType) {
        return res.status(404).json({ error: 'Resource not found in any resource type' });
      }
      
      // Try to make the resource publicly accessible
      const updateResult = await cloudinary.uploader.update_access_mode(publicId, 'public', {
        resource_type: correctResourceType
      });
      
      console.log('🔧 PDF Access Fix Debug - Update result:', updateResult);
      
      // Try to move the resource to the root level (no folder restriction)
      try {
        // Extract just the filename from the public_id
        const filename = publicId.split('/').pop();
        const newPublicId = filename;
        
        const moveResult = await cloudinary.uploader.rename(publicId, newPublicId, {
          resource_type: correctResourceType
        });
        console.log('🔧 PDF Access Fix Debug - Move result:', moveResult);
        
        // Generate the correct URL format using the new public_id
        const accessibleUrl = cloudinary.url(newPublicId, {
          resource_type: correctResourceType,
          secure: true,
          sign_url: false,
          format: 'pdf'
        });
        
        console.log('🔧 PDF Access Fix Debug - Generated accessible URL:', accessibleUrl);
        
        // Update the professional document with the accessible URL and new public_id
        await db.collection('professionals').doc(professionalId).update({
          certification_url: accessibleUrl,
          certification_public_id: newPublicId,
          updatedAt: new Date()
        });
        
        res.json({
          success: true,
          message: 'PDF access fixed successfully - moved to root level',
          oldUrl: professionalData.certification_url,
          newUrl: accessibleUrl,
          oldPublicId: publicId,
          newPublicId: newPublicId,
          resourceType: correctResourceType,
          moveResult: moveResult
        });
        
      } catch (moveError) {
        console.log('🔧 PDF Access Fix Debug - Move failed, trying direct URL generation:', moveError.message);
        
        // If move fails, try to generate URL without moving
        const accessibleUrl = cloudinary.url(publicId, {
          resource_type: correctResourceType,
          secure: true,
          sign_url: false,
          format: 'pdf'
        });
        
        console.log('🔧 PDF Access Fix Debug - Generated accessible URL (no move):', accessibleUrl);
        
        // Update the professional document with the accessible URL
        await db.collection('professionals').doc(professionalId).update({
          certification_url: accessibleUrl,
          updatedAt: new Date()
        });
        
        res.json({
          success: true,
          message: 'PDF access fixed successfully - direct URL generation',
          oldUrl: professionalData.certification_url,
          newUrl: accessibleUrl,
          publicId: publicId,
          resourceType: correctResourceType,
          moveError: moveError.message
        });
      }
      
    } catch (cloudinaryError) {
      console.error('❌ PDF Access Fix Debug - Cloudinary error:', cloudinaryError);
      res.status(500).json({ 
        error: 'Failed to generate new URL',
        details: cloudinaryError.message 
      });
    }
    
  } catch (error) {
    console.error('❌ PDF Access Fix Debug - Error:', error);
    res.status(500).json({ error: 'Failed to fix PDF access' });
  }
};

// Migrate all existing PDFs to use new accessible format
const migrateAllPdfs = async (req, res) => {
  try {
    console.log('🔄 PDF Migration Debug - Starting migration of all PDFs...');
    
    // Initialize Cloudinary
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
      api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    
    // Get all professionals with PDFs
    const professionalsSnapshot = await db.collection('professionals').get();
    const professionals = professionalsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    const results = [];
    
    for (const professional of professionals) {
      if (professional.certification_url && professional.certification_public_id) {
        try {
          console.log(`🔄 Migrating PDF for professional: ${professional.id}`);
          
          // Extract public_id from the URL and determine resource type
          const urlMatch = professional.certification_url.match(/\/upload\/v\d+\/(.+)$/);
          if (!urlMatch) {
            results.push({
              professionalId: professional.id,
              status: 'failed',
              error: 'Invalid URL format'
            });
            continue;
          }
          
          const oldPublicId = urlMatch[1];
          const filename = oldPublicId.split('/').pop();
          const newPublicId = filename; // Remove folder restriction
          
          // Determine resource type from URL
          let resourceType = 'raw'; // Default for PDFs
          if (professional.certification_url.includes('/image/upload/')) {
            resourceType = 'image';
          } else if (professional.certification_url.includes('/video/upload/')) {
            resourceType = 'video';
          }
          
          // Try to rename the resource to remove folder restriction
          try {
            const renameResult = await cloudinary.uploader.rename(oldPublicId, newPublicId, {
              resource_type: resourceType
            });
            
            // Generate new accessible URL
            const newUrl = cloudinary.url(newPublicId, {
              resource_type: resourceType,
              secure: true,
              sign_url: false,
              format: 'pdf'
            });
            
            // Update the professional document
            await db.collection('professionals').doc(professional.id).update({
              certification_url: newUrl,
              certification_public_id: newPublicId,
              updatedAt: new Date()
            });
            
            results.push({
              professionalId: professional.id,
              status: 'success',
              oldUrl: professional.certification_url,
              newUrl: newUrl,
              oldPublicId: oldPublicId,
              newPublicId: newPublicId
            });
            
            console.log(`✅ Migrated PDF for professional: ${professional.id}`);
            
          } catch (renameError) {
            console.log(`⚠️ Rename failed for ${professional.id}, trying direct URL generation:`, renameError.message);
            
            // If rename fails, try to generate a new accessible URL
            const newUrl = cloudinary.url(oldPublicId, {
              resource_type: 'raw',
              secure: true,
              sign_url: false,
              format: 'pdf'
            });
            
            // Update the professional document with new URL
            await db.collection('professionals').doc(professional.id).update({
              certification_url: newUrl,
              updatedAt: new Date()
            });
            
            results.push({
              professionalId: professional.id,
              status: 'partial_success',
              oldUrl: professional.certification_url,
              newUrl: newUrl,
              oldPublicId: oldPublicId,
              newPublicId: oldPublicId,
              note: 'URL updated but resource not moved'
            });
          }
          
        } catch (error) {
          console.error(`❌ Failed to migrate PDF for professional ${professional.id}:`, error);
          results.push({
            professionalId: professional.id,
            status: 'failed',
            error: error.message
          });
        }
      }
    }
    
    const successCount = results.filter(r => r.status === 'success').length;
    const partialCount = results.filter(r => r.status === 'partial_success').length;
    const failedCount = results.filter(r => r.status === 'failed').length;
    
    res.json({
      success: true,
      message: 'PDF migration completed',
      summary: {
        total: results.length,
        successful: successCount,
        partial: partialCount,
        failed: failedCount
      },
      results: results
    });
    
  } catch (error) {
    console.error('❌ PDF Migration Debug - Error:', error);
    res.status(500).json({ error: 'PDF migration failed', details: error.message });
  }
};

// Test upload endpoint to see what URL format is actually generated
const testPdfUpload = async (req, res) => {
  try {
    console.log('🧪 Test Upload Debug - Starting test upload...');
    
    // Create a simple test PDF content (base64 encoded minimal PDF)
    const testPdfContent = 'JVBERi0xLjQKJcOkw7zDtsO8CjIgMCBvYmoKPDwKL0xlbmd0aCAzIDAgUgovVHlwZSAvUGFnZQo+PgpzdHJlYW0KQlQKL0YxIDEyIFRmCjcyIDcyMCBUZAooVGVzdCBQREYpIFRqCkVUCmVuZHN0cmVhbQplbmRvYmoKCjMgMCBvYmoKNDEKZW5kb2JqCgo0IDAgb2JqCjw8Ci9UeXBlIC9QYWdlcwovQ291bnQgMQovS2lkcyBbMiAwIFJdCj4+CmVuZG9iagoKNSAwIG9iago8PAovVHlwZSAvQ2F0YWxvZwovUGFnZXMgNCAwIFIKPj4KZW5kb2JqCgp4cmVmCjAgNgowMDAwMDAwMDAwIDY1NTM1IGYKMDAwMDAwMDAwOSAwMDAwMCBuCjAwMDAwMDAwNTggMDAwMDAgbgowMDAwMDAwMTE1IDAwMDAwIG4KMDAwMDAwMDI3OCAwMDAwMCBuCjAwMDAwMDAzNDcgMDAwMDAgbgp0cmFpbGVyCjw8Ci9TaXplIDYKL1Jvb3QgNSAwIFIKPj4Kc3RhcnR4cmVmCjQ0NQolJUVPRgo=';
    
    // Convert base64 to buffer
    const pdfBuffer = Buffer.from(testPdfContent, 'base64');
    
    // Create form data for upload
    const FormData = require('form-data');
    const formData = new FormData();
    
    formData.append('file', pdfBuffer, {
      filename: 'test-certification.pdf',
      contentType: 'application/pdf'
    });
    formData.append('upload_preset', 'pdf_upload_preset');
    formData.append('resource_type', 'raw');
    
    console.log('🧪 Test Upload Debug - Form data prepared, uploading...');
    
    // Upload to Cloudinary
    const response = await fetch('https://api.cloudinary.com/v1_1/dh33g6wl0/raw/upload', {
      method: 'POST',
      body: formData
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Cloudinary upload failed: ${errorData.error?.message || 'Unknown error'}`);
    }
    
    const result = await response.json();
    
    console.log('🧪 Test Upload Debug - Upload result:', {
      url: result.secure_url,
      public_id: result.public_id,
      access_mode: result.access_mode,
      resource_type: result.resource_type,
      format: result.format,
      version: result.version,
      signature: result.signature,
      fullResult: result
    });
    
    // Test the generated URL
    try {
      const testResponse = await fetch(result.secure_url, { method: 'HEAD' });
      console.log(`🧪 Test Upload Debug - Test URL ${result.secure_url}: ${testResponse.status}`);
      
      res.json({
        success: true,
        message: 'Test upload completed',
        uploadResult: result,
        testStatus: testResponse.status,
        accessible: testResponse.status === 200
      });
    } catch (testError) {
      res.json({
        success: true,
        message: 'Test upload completed but URL not accessible',
        uploadResult: result,
        testError: testError.message,
        accessible: false
      });
    }
    
  } catch (error) {
    console.error('❌ Test Upload Debug - Error:', error);
    res.status(500).json({ error: 'Test upload failed', details: error.message });
  }
};

// Comprehensive test of universal preset with different resource types
const testUniversalPresetUpload = async (req, res) => {
  try {
    console.log('🧪 Testing Universal Preset Upload...');
    
    // Create a sample PDF buffer (minimal PDF content)
    const samplePdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<<
/Length 44
>>
stream
BT
/F1 12 Tf
72 720 Td
(Test PDF) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<<
/Size 5
/Root 1 0 R
>>
startxref
297
%%EOF`;

    const cloudinary = require('cloudinary').v2;
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dh33g6wl0',
      api_key: process.env.CLOUDINARY_API_KEY || '334387595961533',
      api_secret: process.env.CLOUDINARY_API_SECRET
    });

    // Test 1: Upload with explicit raw resource type
    console.log('📤 Test 1: Uploading with explicit raw resource type...');
    const uploadResult1 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        resource_type: 'raw',
        public_id: `test-pdf-raw-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 2: Upload without explicit resource type (let preset decide)
    console.log('📤 Test 2: Uploading without explicit resource type...');
    const uploadResult2 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        public_id: `test-pdf-auto-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 3: Upload with image resource type (what's currently happening)
    console.log('📤 Test 3: Uploading with image resource type...');
    const uploadResult3 = await cloudinary.uploader.upload(
      `data:application/pdf;base64,${Buffer.from(samplePdfContent).toString('base64')}`,
      {
        upload_preset: 'universal_upload_preset',
        resource_type: 'image',
        public_id: `test-pdf-image-${Date.now()}`,
        folder: 'test-uploads'
      }
    );

    // Test 4: Check what the preset actually does
    console.log('📤 Test 4: Checking preset behavior...');
    const presetInfo = await cloudinary.api.upload_preset('universal_upload_preset');

    const results = {
      test1_raw: {
        url: uploadResult1.secure_url,
        public_id: uploadResult1.public_id,
        resource_type: uploadResult1.resource_type,
        format: uploadResult1.format,
        access_mode: uploadResult1.access_mode,
        folder: uploadResult1.folder,
        accessible: await testUrlAccessibility(uploadResult1.secure_url)
      },
      test2_auto: {
        url: uploadResult2.secure_url,
        public_id: uploadResult2.public_id,
        resource_type: uploadResult2.resource_type,
        format: uploadResult2.format,
        access_mode: uploadResult2.access_mode,
        folder: uploadResult2.folder,
        accessible: await testUrlAccessibility(uploadResult2.secure_url)
      },
      test3_image: {
        url: uploadResult3.secure_url,
        public_id: uploadResult3.public_id,
        resource_type: uploadResult3.resource_type,
        format: uploadResult3.format,
        access_mode: uploadResult3.access_mode,
        folder: uploadResult3.folder,
        accessible: await testUrlAccessibility(uploadResult3.secure_url)
      },
      preset_info: {
        name: presetInfo.name,
        unsigned: presetInfo.unsigned,
        settings: presetInfo.settings,
        transformation: presetInfo.transformation
      }
    };

    console.log('🧪 Test Results:', JSON.stringify(results, null, 2));

    res.json({
      success: true,
      message: 'Universal preset test completed',
      results: results,
      recommendation: results.test1_raw.accessible ? 
        'Use explicit raw resource type for PDFs' : 
        'Check preset configuration or use signed uploads'
    });

  } catch (error) {
    console.error('❌ Test upload failed:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error
    });
  }
};

// Helper function to test URL accessibility
const testUrlAccessibility = async (url) => {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    return false;
  }
};

// Update PDF URL in database
const updatePdfUrl = async (req, res) => {
  try {
    const { oldUrl, newUrl, newPublicId } = req.body;
    
    console.log('🔍 Update PDF URL Debug - Starting update');
    console.log('Old URL:', oldUrl);
    console.log('New URL:', newUrl);
    console.log('New Public ID:', newPublicId);
    
    // Find and update all professionals with the old URL
    const professionalsSnapshot = await db.collection('professionals').get();
    let updatedCount = 0;
    
    for (const doc of professionalsSnapshot.docs) {
      const data = doc.data();
      if (data.certification_url === oldUrl) {
        await doc.ref.update({
          certification_url: newUrl,
          certification_public_id: newPublicId
        });
        updatedCount++;
        console.log(`✅ Updated professional: ${data.name || doc.id}`);
      }
    }
    
    console.log(`🎉 Updated ${updatedCount} professionals`);
    
    res.json({
      success: true,
      message: `Updated ${updatedCount} professionals`,
      updatedCount
    });
    
  } catch (error) {
    console.error('❌ Update PDF URL error:', error);
    res.status(500).json({ error: 'Failed to update PDF URL' });
  }
};

module.exports = {
  getVerificationQueue,
  getVerificationLogsBasic,
  getCertificationStatsBasic,
  approveProfessional,
  rejectProfessional,
  getPlatformRevenue,
  getAllUsers,
  getAllProfessionals,
  getProfessionalDetails,
  verifyProfessional,
  getVerificationLogsDetailed,
  getCertificationStatsAdvanced,
  getAdminStats,
  getUserAnalytics,
  getContentAnalytics,
  testEmailSystem,
  getVerificationLogsDashboard,
  getCertificationPdf,
  testCloudinaryUrl,
  fixPdfAccess,
  testPdfUpload,
  testUniversalPresetUpload,
  migrateAllPdfs,
  updatePdfUrl
};