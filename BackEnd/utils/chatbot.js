const axios = require('axios');
const WebSocket = require('ws');
require('dotenv').config();

const CHATBOT_API_URL = process.env.CHATBOT_API_URL || 'http://127.0.0.1:8000';
const CHATBOT_WS_URL = process.env.CHATBOT_WS_URL || 'ws://127.0.0.1:8000';

// Import caching utilities
const { 
  getCachedChatbotAnswer, 
  setCachedChatbotAnswer, 
  clearChatbotCache 
} = require('./cache');

// Create axios instance with timeout configuration
const chatbotClient = axios.create({
  baseURL: CHATBOT_API_URL,
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json'
  }
});

// Upload PDF to chatbot system
const uploadPDF = async (pdfBuffer, pdfName) => {
  try {
    const formData = new FormData();
    formData.append('file', pdfBuffer, {
      filename: pdfName,
      contentType: 'application/pdf'
    });

    const response = await axios.post(`${CHATBOT_API_URL}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    console.log('PDF uploaded to chatbot system:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error uploading PDF to chatbot:', error);
    throw error;
  }
};

// Get answer from course-specific chatbot with WebSocket and caching
const getCourseAnswer = async (userQuery, pdfName, useWebSocket = true) => {
  try {
    // Check cache first
    const cachedAnswer = getCachedChatbotAnswer(userQuery, pdfName);
    if (cachedAnswer) {
      console.log('Returning cached chatbot response');
      return cachedAnswer;
    }

    if (useWebSocket) {
      // Use WebSocket for real-time progress updates
      return await getCourseAnswerWebSocket(userQuery, pdfName);
    } else {
      // Fallback to HTTP request
      return await getCourseAnswerHTTP(userQuery, pdfName);
    }
  } catch (error) {
    console.error('Error getting course answer:', error);
    throw error;
  }
};

// WebSocket implementation for real-time responses
const getCourseAnswerWebSocket = (userQuery, pdfName) => {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`${CHATBOT_WS_URL}/ws/answer`);
    let progressUpdates = [];
    
    const timeout = setTimeout(() => {
      ws.close();
      reject(new Error('WebSocket request timeout after 30 seconds'));
    }, 30000);
    
    ws.on('open', () => {
      console.log('WebSocket connected for chatbot query');
      ws.send(JSON.stringify({
        user_query: userQuery,
        pdf_name: pdfName,
        top_k: 15
      }));
    });
    
    ws.on('message', (data) => {
      try {
        const response = JSON.parse(data);
        
        if (response.type === 'progress') {
          progressUpdates.push(response);
          console.log(`Progress: ${response.progress} (${response.percentage}%)`);
        } else if (response.type === 'complete') {
          clearTimeout(timeout);
          ws.close();
          
          // Cache the response
          setCachedChatbotAnswer(userQuery, pdfName, response.data);
          
          console.log('Course chatbot WebSocket response:', response.data);
          resolve(response.data);
        } else if (response.type === 'error') {
          clearTimeout(timeout);
          ws.close();
          reject(new Error(response.error));
        }
      } catch (parseError) {
        console.error('Error parsing WebSocket message:', parseError);
        reject(parseError);
      }
    });
    
    ws.on('error', (error) => {
      clearTimeout(timeout);
      console.error('WebSocket error:', error);
      reject(new Error('WebSocket connection failed. Falling back to HTTP request.'));
    });
    
    ws.on('close', () => {
      clearTimeout(timeout);
    });
  });
};

// HTTP fallback implementation
const getCourseAnswerHTTP = async (userQuery, pdfName) => {
  try {
    const response = await chatbotClient.post('/answer', {
      user_query: userQuery,
      pdf_name: pdfName
    });

    // Cache the response
    setCachedChatbotAnswer(userQuery, pdfName, response.data);
    
    console.log('Course chatbot HTTP response:', response.data);
    return response.data;
  } catch (error) {
    console.error('HTTP chatbot request failed:', error);
    
    // Handle timeout specifically
    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout - the chatbot is taking too long to respond. Please try again.');
    }
    
    // Handle other errors
    if (error.response) {
      throw new Error(`Chatbot server error: ${error.response.data?.error || error.response.statusText}`);
    } else if (error.request) {
      throw new Error('Unable to connect to chatbot server. Please check if the Python server is running.');
    } else {
      throw new Error('An unexpected error occurred while processing your request.');
    }
  }
};

// Get list of available PDFs
const getAvailablePDFs = async () => {
  try {
    const response = await chatbotClient.get('/pdfs');
    console.log('Available PDFs:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error getting available PDFs:', error);
    
    // Handle timeout specifically
    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout - unable to fetch available PDFs');
    }
    
    throw error;
  }
};

// Get global mental health assistant response (ChatGPT Automation)
const getGlobalAssistantResponse = async (userQuery) => {
  try {
    const globalAssistantService = require('../services/globalAssistantService');
    
    // Get response from ChatGPT automation
    const response = await globalAssistantService.getResponse(userQuery);
    
    console.log('Global assistant response:', response);
    return response;
  } catch (error) {
    console.error('Error getting global assistant response:', error);
    
    // Fallback response if ChatGPT automation fails
    const fallbackResponse = {
      answer: `I apologize, but I'm experiencing technical difficulties right now. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed.`,
      source: 'Fallback Assistant',
      error: error.message
    };
    
    console.log('Using fallback response:', fallbackResponse);
    return fallbackResponse;
  }
};

module.exports = {
  uploadPDF,
  getCourseAnswer,
  getAvailablePDFs,
  getGlobalAssistantResponse
};