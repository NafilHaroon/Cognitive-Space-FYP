const { db } = require('../config/firebase');

// Get course sales for a specific professional
const getProfessionalCourseSales = async (req, res) => {
  try {
    const { uid } = req.user;
    const { timeRange = 'all' } = req.query;

    // Get all courses by this professional
    const coursesSnapshot = await db.collection('courses')
      .where('author', '==', uid)
      .where('status', '==', 'approved')
      .get();

    const courses = [];
    let totalSales = 0;
    let totalRevenue = 0;

    for (const courseDoc of coursesSnapshot.docs) {
      const courseData = courseDoc.data();
      
      // Get sales data from payments collection
      const paymentsSnapshot = await db.collection('payments')
        .where('course_id', '==', courseDoc.id)
        .where('type', '==', 'course_purchase')
        .where('status', '==', 'completed')
        .get();

      let courseSales = 0;
      let courseRevenue = 0;
      const sales = [];

      paymentsSnapshot.forEach(paymentDoc => {
        const paymentData = paymentDoc.data();
        
        // Apply time filter if specified
        if (timeRange !== 'all') {
          const paymentDate = paymentData.timestamp.toDate();
          const now = new Date();
          let startDate;

          switch (timeRange) {
            case 'today':
              startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
              break;
            case 'week':
              startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
              break;
            case 'month':
              startDate = new Date(now.getFullYear(), now.getMonth(), 1);
              break;
            case 'year':
              startDate = new Date(now.getFullYear(), 0, 1);
              break;
            default:
              startDate = new Date(0);
          }

          if (paymentDate < startDate) return;
        }

        courseSales++;
        courseRevenue += paymentData.professional_fee;
        
        sales.push({
          id: paymentDoc.id,
          studentId: paymentData.student_id,
          amount: paymentData.professional_fee,
          timestamp: paymentData.timestamp,
          paymentId: paymentData.payment_intent
        });
      });

      if (courseSales > 0) {
        courses.push({
          id: courseDoc.id,
          title: courseData.title,
          price: courseData.price,
          sold_count: courseData.sold_count || 0,
          sales_count: courseSales,
          revenue: courseRevenue,
          sales: sales
        });

        totalSales += courseSales;
        totalRevenue += courseRevenue;
      }
    }

    res.json({
      courses,
      summary: {
        totalCourses: courses.length,
        totalSales,
        totalRevenue,
        timeRange
      }
    });

  } catch (error) {
    console.error('Get professional course sales error:', error);
    res.status(500).json({ error: 'Failed to get course sales' });
  }
};

// Get all course sales for admin
const getAllCourseSales = async (req, res) => {
  try {
    const { timeRange = 'all', professionalId } = req.query;

    let query = db.collection('payments')
      .where('type', '==', 'course_purchase')
      .where('status', '==', 'completed');

    // Apply time filter
    if (timeRange !== 'all') {
      const now = new Date();
      let startDate;

      switch (timeRange) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(0);
      }

      query = query.where('timestamp', '>=', startDate);
    }

    const paymentsSnapshot = await query.get();
    
    const salesData = {};
    let totalSales = 0;
    let totalRevenue = 0;
    let totalPlatformFee = 0;

    for (const paymentDoc of paymentsSnapshot.docs) {
      const paymentData = paymentDoc.data();
      
      // Filter by professional if specified
      if (professionalId && paymentData.professional_id !== professionalId) {
        continue;
      }

      const courseId = paymentData.course_id;
      
      if (!salesData[courseId]) {
        // Get course data
        const courseDoc = await db.collection('courses').doc(courseId).get();
        const courseData = courseDoc.data();
        
        // Get professional data
        const professionalDoc = await db.collection('users').doc(paymentData.professional_id).get();
        const professionalData = professionalDoc.data();

        salesData[courseId] = {
          courseId,
          courseTitle: courseData.title,
          coursePrice: courseData.price,
          professionalId: paymentData.professional_id,
          professionalName: professionalData.name,
          sales: [],
          totalSales: 0,
          totalRevenue: 0,
          totalPlatformFee: 0
        };
      }

      salesData[courseId].sales.push({
        id: paymentDoc.id,
        studentId: paymentData.student_id,
        amount: paymentData.professional_fee,
        platformFee: paymentData.platform_fee,
        timestamp: paymentData.timestamp,
        paymentId: paymentData.payment_intent
      });

      salesData[courseId].totalSales++;
      salesData[courseId].totalRevenue += paymentData.professional_fee;
      salesData[courseId].totalPlatformFee += paymentData.platform_fee;

      totalSales++;
      totalRevenue += paymentData.professional_fee;
      totalPlatformFee += paymentData.platform_fee;
    }

    const courses = Object.values(salesData);

    res.json({
      courses,
      summary: {
        totalCourses: courses.length,
        totalSales,
        totalRevenue,
        totalPlatformFee,
        timeRange,
        professionalId: professionalId || 'all'
      }
    });

  } catch (error) {
    console.error('Get all course sales error:', error);
    res.status(500).json({ error: 'Failed to get course sales' });
  }
};

// Get course sales statistics
const getCourseSalesStats = async (req, res) => {
  try {
    const { timeRange = 'all' } = req.query;

    // Get platform revenue data
    const revenueDoc = await db.collection('platform_revenue').doc('total').get();
    const revenueData = revenueDoc.exists ? revenueDoc.data() : {};

    // Get total courses
    const coursesSnapshot = await db.collection('courses')
      .where('status', '==', 'approved')
      .get();

    // Get total professionals
    const professionalsSnapshot = await db.collection('professionals')
      .where('isVerified', '==', true)
      .get();

    // Get recent sales (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentSalesSnapshot = await db.collection('payments')
      .where('type', '==', 'course_purchase')
      .where('status', '==', 'completed')
      .where('timestamp', '>=', thirtyDaysAgo)
      .get();

    let recentSales = 0;
    let recentRevenue = 0;

    recentSalesSnapshot.forEach(doc => {
      const data = doc.data();
      recentSales++;
      recentRevenue += data.professional_fee;
    });

    res.json({
      stats: {
        totalCourses: coursesSnapshot.size,
        totalProfessionals: professionalsSnapshot.size,
        totalRevenue: revenueData.total_payments || 0,
        totalPlatformFee: revenueData.platform_commission || 0,
        recentSales,
        recentRevenue,
        timeRange
      }
    });

  } catch (error) {
    console.error('Get course sales stats error:', error);
    res.status(500).json({ error: 'Failed to get course sales stats' });
  }
};

module.exports = {
  getProfessionalCourseSales,
  getAllCourseSales,
  getCourseSalesStats
};
