const { db } = require('../config/firebase');
const { getCourseAnswer, getGlobalAssistantResponse } = require('../utils/chatbot');

// Get course-specific chatbot answer
const getCourseChatbotAnswer = async (req, res) => {
  try {
    const { uid } = req.user;
    const { courseId, userQuery } = req.body;

    // Validate required fields
    if (!courseId || !userQuery) {
      return res.status(400).json({ error: 'Course ID and user query are required' });
    }

    // Check if course exists
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const courseData = courseDoc.data();

    // Check if user has purchased this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    
    if (!userData.purchased_courses.includes(courseId)) {
      return res.status(403).json({ error: 'Course must be purchased to access chatbot' });
    }

    // Check if course has chatbot index
    if (!courseData.chatbot_index) {
      return res.status(400).json({ error: 'Course does not have chatbot functionality' });
    }

    // Get answer from course-specific chatbot
    const chatbotResponse = await getCourseAnswer(userQuery, courseData.chatbot_index);

    // Store course chat message
    const courseChatMessage = {
      courseId,
      userId: uid,
      userQuery,
      botResponse: chatbotResponse.answer,
      source: 'Course-specific Chatbot',
      courseTitle: courseData.title,
      timestamp: new Date()
    };

    await db.collection('course_chat_messages').add(courseChatMessage);

    res.json({
      answer: chatbotResponse.answer,
      source: 'Course-specific Chatbot',
      courseTitle: courseData.title,
      courseId
    });

  } catch (error) {
    console.error('Course chatbot error:', error);
    res.status(500).json({ error: 'Failed to get course chatbot answer' });
  }
};

// Health check for global assistant
const getGlobalAssistantHealth = async (req, res) => {
  try {
    const globalAssistantService = require('../services/globalAssistantService');
    const health = await globalAssistantService.healthCheck();
    
    res.json({
      status: health.status,
      message: health.message,
      serviceAvailable: health.serviceAvailable,
      errorCount: health.errorCount,
      lastError: health.lastError,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Health check failed',
      error: error.message 
    });
  }
};

// Get global mental health assistant answer
const getGlobalAssistantAnswer = async (req, res) => {
  try {
    const { uid } = req.user;
    const { userQuery } = req.body;

    console.log('🤖 Global assistant query from user:', uid, 'Query:', userQuery);

    // Validate required fields
    if (!userQuery) {
      console.log('❌ Missing userQuery in request body');
      return res.status(400).json({ error: 'User query is required' });
    }

    // Get answer from global assistant
    console.log('🔄 Getting response from ChatGPT automation...');
    const assistantResponse = await getGlobalAssistantResponse(userQuery);
    console.log('✅ Got response from ChatGPT automation');

    // Store global chat message
    const globalChatMessage = {
      userId: uid,
      userQuery,
      botResponse: assistantResponse.answer,
      source: 'Global Assistant',
      timestamp: new Date()
    };

    console.log('💾 Storing global chat message...');
    await db.collection('global_chat_messages').add(globalChatMessage);
    console.log('✅ Global chat message stored');

    res.json({
      answer: assistantResponse.answer,
      source: 'Global Assistant'
    });

  } catch (error) {
    console.error('❌ Global assistant error:', error);
    console.error('❌ Error details:', error.message);
    res.status(500).json({ error: 'Failed to get global assistant answer', details: error.message });
  }
};

// Get course chat history for a specific course
const getCourseChatHistory = async (req, res) => {
  try {
    const { uid } = req.user;
    const { courseId, limit = 50 } = req.query;

    // Validate courseId is required for course chat history
    if (!courseId) {
      return res.status(400).json({ error: 'Course ID is required for course chat history' });
    }

    // Verify user has access to this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    
    if (!userData.purchased_courses.includes(courseId)) {
      return res.status(403).json({ error: 'Access denied to course chat history' });
    }

    const snapshot = await db.collection('course_chat_messages')
      .where('userId', '==', uid)
      .where('courseId', '==', courseId)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const courseChatHistory = [];

    for (const doc of snapshot.docs) {
      const chatData = doc.data();
      courseChatHistory.push({
        id: doc.id,
        ...chatData,
        timestamp: chatData.timestamp.toDate()
      });
    }

    res.json({ 
      courseChatHistory,
      courseId,
      totalMessages: courseChatHistory.length
    });

  } catch (error) {
    console.error('Get course chat history error:', error);
    res.status(500).json({ error: 'Failed to get course chat history' });
  }
};

// Get global chat history for a user
const getGlobalChatHistory = async (req, res) => {
  try {
    const { uid } = req.user;
    const { limit = 50 } = req.query;

    console.log('🔍 Getting global chat history for user:', uid);

    const snapshot = await db.collection('global_chat_messages')
      .where('userId', '==', uid)
      .get();

    console.log('📊 Found', snapshot.docs.length, 'global chat messages');

    const globalChatHistory = [];

    for (const doc of snapshot.docs) {
      const chatData = doc.data();
      globalChatHistory.push({
        id: doc.id,
        ...chatData,
        timestamp: chatData.timestamp ? chatData.timestamp.toDate() : new Date()
      });
    }

    // Sort by timestamp (descending) on the client side
    globalChatHistory.sort((a, b) => b.timestamp - a.timestamp);

    // Limit the results
    const limitedHistory = globalChatHistory.slice(0, parseInt(limit));

    console.log('✅ Returning', limitedHistory.length, 'global chat messages');

    res.json({ 
      globalChatHistory: limitedHistory,
      totalMessages: limitedHistory.length
    });

  } catch (error) {
    console.error('❌ Get global chat history error:', error);
    console.error('❌ Error details:', error.message);
    res.status(500).json({ error: 'Failed to get global chat history', details: error.message });
  }
};

// Get all chat history (both course and global) for a user
const getAllChatHistory = async (req, res) => {
  try {
    const { uid } = req.user;
    const { limit = 50 } = req.query;

    // Get course chat messages
    const courseSnapshot = await db.collection('course_chat_messages')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    // Get global chat messages
    const globalSnapshot = await db.collection('global_chat_messages')
      .where('userId', '==', uid)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .get();

    const allChatHistory = [];

    // Process course messages
    for (const doc of courseSnapshot.docs) {
      const chatData = doc.data();
      allChatHistory.push({
        id: doc.id,
        ...chatData,
        timestamp: chatData.timestamp.toDate(),
        type: 'course'
      });
    }

    // Process global messages
    for (const doc of globalSnapshot.docs) {
      const chatData = doc.data();
      allChatHistory.push({
        id: doc.id,
        ...chatData,
        timestamp: chatData.timestamp.toDate(),
        type: 'global'
      });
    }

    // Sort by timestamp (most recent first)
    allChatHistory.sort((a, b) => b.timestamp - a.timestamp);

    // Limit the combined results
    const limitedHistory = allChatHistory.slice(0, parseInt(limit));

    res.json({ 
      allChatHistory: limitedHistory,
      totalMessages: limitedHistory.length
    });

  } catch (error) {
    console.error('Get all chat history error:', error);
    res.status(500).json({ error: 'Failed to get all chat history' });
  }
};

// Get available courses with chatbot for a user
const getAvailableChatbotCourses = async (req, res) => {
  try {
    const { uid } = req.user;

    // Get user's purchased courses
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();

    const availableCourses = [];

    for (const courseId of userData.purchased_courses) {
      const courseDoc = await db.collection('courses').doc(courseId).get();
      
      if (courseDoc.exists) {
        const courseData = courseDoc.data();
        
        // Only include courses with chatbot functionality
        if (courseData.chatbot_index) {
          availableCourses.push({
            id: courseId,
            title: courseData.title,
            type: courseData.type,
            chatbot_index: courseData.chatbot_index
          });
        }
      }
    }

    res.json({ availableCourses });

  } catch (error) {
    console.error('Get available chatbot courses error:', error);
    res.status(500).json({ error: 'Failed to get available chatbot courses' });
  }
};

// Store course chat message (for additional analytics)
const storeCourseChatMessage = async (req, res) => {
  try {
    const { uid } = req.user;
    const { courseId, userQuery, botResponse, courseTitle } = req.body;

    // Validate required fields
    if (!courseId || !userQuery || !botResponse) {
      return res.status(400).json({ error: 'Course ID, user query, and bot response are required' });
    }

    // Verify user has access to this course
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();
    
    if (!userData.purchased_courses.includes(courseId)) {
      return res.status(403).json({ error: 'Access denied to store course chat message' });
    }

    const courseChatMessage = {
      courseId,
      userId: uid,
      userQuery,
      botResponse,
      courseTitle: courseTitle || null,
      source: 'Course-specific Chatbot',
      timestamp: new Date()
    };

    await db.collection('course_chat_messages').add(courseChatMessage);

    res.json({ message: 'Course chat message stored successfully' });

  } catch (error) {
    console.error('Store course chat message error:', error);
    res.status(500).json({ error: 'Failed to store course chat message' });
  }
};

// Store global chat message (for additional analytics)
const storeGlobalChatMessage = async (req, res) => {
  try {
    const { uid } = req.user;
    const { userQuery, botResponse } = req.body;

    // Validate required fields
    if (!userQuery || !botResponse) {
      return res.status(400).json({ error: 'User query and bot response are required' });
    }

    const globalChatMessage = {
      userId: uid,
      userQuery,
      botResponse,
      source: 'Global Assistant',
      timestamp: new Date()
    };

    await db.collection('global_chat_messages').add(globalChatMessage);

    res.json({ message: 'Global chat message stored successfully' });

  } catch (error) {
    console.error('Store global chat message error:', error);
    res.status(500).json({ error: 'Failed to store global chat message' });
  }
};

// Get course chatbot analytics (admin only)
const getCourseChatbotAnalytics = async (req, res) => {
  try {
    const { startDate, endDate, courseId } = req.query;

    let query = db.collection('course_chat_messages');

    // Apply filters
    if (courseId) {
      query = query.where('courseId', '==', courseId);
    }
    if (startDate) {
      query = query.where('timestamp', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.where('timestamp', '<=', new Date(endDate));
    }

    const snapshot = await query.get();

    const analytics = {
      totalCourseMessages: 0,
      courseUsage: {},
      popularCourseQueries: {},
      dailyCourseUsage: {},
      courseEngagement: {}
    };

    for (const doc of snapshot.docs) {
      const chatData = doc.data();
      analytics.totalCourseMessages++;

      // Count by course
      const courseKey = chatData.courseId;
      analytics.courseUsage[courseKey] = (analytics.courseUsage[courseKey] || 0) + 1;

      // Count popular queries
      const queryKey = chatData.userQuery.toLowerCase().slice(0, 50);
      analytics.popularCourseQueries[queryKey] = (analytics.popularCourseQueries[queryKey] || 0) + 1;

      // Daily usage
      const date = chatData.timestamp.toDate().toISOString().split('T')[0];
      analytics.dailyCourseUsage[date] = (analytics.dailyCourseUsage[date] || 0) + 1;

      // Course engagement (messages per user per course)
      const userCourseKey = `${chatData.userId}_${chatData.courseId}`;
      analytics.courseEngagement[userCourseKey] = (analytics.courseEngagement[userCourseKey] || 0) + 1;
    }

    res.json({ analytics });

  } catch (error) {
    console.error('Get course chatbot analytics error:', error);
    res.status(500).json({ error: 'Failed to get course chatbot analytics' });
  }
};

// Get global chatbot analytics (admin only)
const getGlobalChatbotAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let query = db.collection('global_chat_messages');

    // Apply date filters if provided
    if (startDate) {
      query = query.where('timestamp', '>=', new Date(startDate));
    }
    if (endDate) {
      query = query.where('timestamp', '<=', new Date(endDate));
    }

    const snapshot = await query.get();

    const analytics = {
      totalGlobalMessages: 0,
      popularGlobalQueries: {},
      dailyGlobalUsage: {},
      userEngagement: {}
    };

    for (const doc of snapshot.docs) {
      const chatData = doc.data();
      analytics.totalGlobalMessages++;

      // Count popular queries
      const queryKey = chatData.userQuery.toLowerCase().slice(0, 50);
      analytics.popularGlobalQueries[queryKey] = (analytics.popularGlobalQueries[queryKey] || 0) + 1;

      // Daily usage
      const date = chatData.timestamp.toDate().toISOString().split('T')[0];
      analytics.dailyGlobalUsage[date] = (analytics.dailyGlobalUsage[date] || 0) + 1;

      // User engagement (messages per user)
      analytics.userEngagement[chatData.userId] = (analytics.userEngagement[chatData.userId] || 0) + 1;
    }

    res.json({ analytics });

  } catch (error) {
    console.error('Get global chatbot analytics error:', error);
    res.status(500).json({ error: 'Failed to get global chatbot analytics' });
  }
};

// Get comprehensive chatbot analytics (admin only)
const getComprehensiveChatbotAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // Get course chat messages
    let courseQuery = db.collection('course_chat_messages');
    if (startDate) courseQuery = courseQuery.where('timestamp', '>=', new Date(startDate));
    if (endDate) courseQuery = courseQuery.where('timestamp', '<=', new Date(endDate));
    const courseSnapshot = await courseQuery.get();

    // Get global chat messages
    let globalQuery = db.collection('global_chat_messages');
    if (startDate) globalQuery = globalQuery.where('timestamp', '>=', new Date(startDate));
    if (endDate) globalQuery = globalQuery.where('timestamp', '<=', new Date(endDate));
    const globalSnapshot = await globalQuery.get();

    const analytics = {
      totalMessages: 0,
      courseMessages: 0,
      globalMessages: 0,
      popularCourses: {},
      popularQueries: {},
      dailyUsage: {},
      userEngagement: {}
    };

    // Process course messages
    for (const doc of courseSnapshot.docs) {
      const chatData = doc.data();
      analytics.totalMessages++;
      analytics.courseMessages++;

      // Count by course
      analytics.popularCourses[chatData.courseId] = (analytics.popularCourses[chatData.courseId] || 0) + 1;

      // Count popular queries
      const queryKey = chatData.userQuery.toLowerCase().slice(0, 50);
      analytics.popularQueries[queryKey] = (analytics.popularQueries[queryKey] || 0) + 1;

      // Daily usage
      const date = chatData.timestamp.toDate().toISOString().split('T')[0];
      analytics.dailyUsage[date] = (analytics.dailyUsage[date] || 0) + 1;

      // User engagement
      analytics.userEngagement[chatData.userId] = (analytics.userEngagement[chatData.userId] || 0) + 1;
    }

    // Process global messages
    for (const doc of globalSnapshot.docs) {
      const chatData = doc.data();
      analytics.totalMessages++;
      analytics.globalMessages++;

      // Count popular queries
      const queryKey = chatData.userQuery.toLowerCase().slice(0, 50);
      analytics.popularQueries[queryKey] = (analytics.popularQueries[queryKey] || 0) + 1;

      // Daily usage
      const date = chatData.timestamp.toDate().toISOString().split('T')[0];
      analytics.dailyUsage[date] = (analytics.dailyUsage[date] || 0) + 1;

      // User engagement
      analytics.userEngagement[chatData.userId] = (analytics.userEngagement[chatData.userId] || 0) + 1;
    }

    res.json({ analytics });

  } catch (error) {
    console.error('Get comprehensive chatbot analytics error:', error);
    res.status(500).json({ error: 'Failed to get comprehensive chatbot analytics' });
  }
};

module.exports = {
  getCourseChatbotAnswer,
  getGlobalAssistantAnswer,
  getGlobalAssistantHealth,
  getCourseChatHistory,
  getGlobalChatHistory,
  getAllChatHistory,
  getAvailableChatbotCourses,
  storeCourseChatMessage,
  storeGlobalChatMessage,
  getCourseChatbotAnalytics,
  getGlobalChatbotAnalytics,
  getComprehensiveChatbotAnalytics
};