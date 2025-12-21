const { db } = require('../config/firebase');
const { getCourseAnswer } = require('../utils/chatbot');
const WebSocket = require('ws');

// WebSocket server for real-time chatbot progress
let wss = null;

const initializeWebSocketServer = (server) => {
  wss = new WebSocket.Server({ 
    server,
    path: '/ws/chatbot'
  });

  wss.on('connection', (ws, req) => {
    console.log('New WebSocket connection for chatbot');
    
    // Extract user token from query parameters
    const url = new URL(req.url, `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    if (!token) {
      ws.close(1008, 'Authentication token required');
      return;
    }

    // Verify token and get user info
    let userId = null;
    try {
      // You would verify the token here and get userId
      // For now, we'll assume the token is valid
      userId = 'temp_user_id'; // Replace with actual token verification
    } catch (error) {
      ws.close(1008, 'Invalid authentication token');
      return;
    }

    ws.userId = userId;
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data);
        
        if (message.type === 'chatbot_query') {
          await handleChatbotQuery(ws, message);
        } else if (message.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({
          type: 'error',
          error: 'Invalid message format'
        }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to chatbot WebSocket'
    }));
  });

  // Ping clients to keep connection alive
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        ws.terminate();
        return;
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(interval);
  });

  console.log('WebSocket server initialized for chatbot');
};

const handleChatbotQuery = async (ws, message) => {
  try {
    const { userQuery, courseId, pdfName } = message;
    
    if (!userQuery || !courseId || !pdfName) {
      ws.send(JSON.stringify({
        type: 'error',
        error: 'Missing required fields: userQuery, courseId, pdfName'
      }));
      return;
    }

    // Verify user has access to this course
    const userDoc = await db.collection('users').doc(ws.userId).get();
    if (!userDoc.exists) {
      ws.send(JSON.stringify({
        type: 'error',
        error: 'User not found'
      }));
      return;
    }

    const userData = userDoc.data();
    if (!userData.purchased_courses || !userData.purchased_courses.includes(courseId)) {
      ws.send(JSON.stringify({
        type: 'error',
        error: 'You must purchase this course to access the chatbot'
      }));
      return;
    }

    // Get course data
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      ws.send(JSON.stringify({
        type: 'error',
        error: 'Course not found'
      }));
      return;
    }

    const courseData = courseDoc.data();
    if (courseData.type !== 'pdf') {
      ws.send(JSON.stringify({
        type: 'error',
        error: 'Chatbot is only available for PDF courses'
      }));
      return;
    }

    // Send progress updates
    ws.send(JSON.stringify({
      type: 'progress',
      progress: 'Starting chatbot query...',
      percentage: 5
    }));

    // Get answer from chatbot with progress updates
    const answer = await getCourseAnswerWithProgress(ws, userQuery, pdfName);

    // Store the chat interaction
    try {
      await db.collection('course_chat_interactions').add({
        userId: ws.userId,
        courseId: courseId,
        userQuery: userQuery,
        botResponse: answer.answer,
        pdfName: pdfName,
        timestamp: new Date(),
        method: 'websocket'
      });
    } catch (storeError) {
      console.error('Failed to store chat interaction:', storeError);
    }

    // Send final response
    ws.send(JSON.stringify({
      type: 'complete',
      data: {
        answer: answer.answer,
        success: true,
        courseTitle: courseData.title,
        pdfName: pdfName
      }
    }));

  } catch (error) {
    console.error('Chatbot query error:', error);
    ws.send(JSON.stringify({
      type: 'error',
      error: error.message || 'Failed to process chatbot query'
    }));
  }
};

const getCourseAnswerWithProgress = async (ws, userQuery, pdfName) => {
  return new Promise((resolve, reject) => {
    const { getCourseAnswerWebSocket } = require('../utils/chatbot');
    
    // Use the WebSocket implementation from chatbot.js
    getCourseAnswerWebSocket(userQuery, pdfName)
      .then(resolve)
      .catch(reject);
  });
};

const broadcastToUser = (userId, message) => {
  if (!wss) return;
  
  wss.clients.forEach((ws) => {
    if (ws.userId === userId && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  });
};

const getConnectedUsers = () => {
  if (!wss) return [];
  
  const users = [];
  wss.clients.forEach((ws) => {
    if (ws.userId && ws.readyState === WebSocket.OPEN) {
      users.push(ws.userId);
    }
  });
  return [...new Set(users)]; // Remove duplicates
};

module.exports = {
  initializeWebSocketServer,
  broadcastToUser,
  getConnectedUsers
};
