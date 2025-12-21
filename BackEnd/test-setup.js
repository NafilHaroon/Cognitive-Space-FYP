const express = require('express');
const cors = require('cors');

// Test basic functionality
console.log('Testing Backend Setup...');

// Check if all required dependencies are installed
try {
  console.log('✅ Express:', require('express').version);
  console.log('✅ CORS:', typeof require('cors'));
  console.log('✅ Firebase Admin:', typeof require('firebase-admin'));
  console.log('✅ Helmet:', typeof require('helmet'));
  console.log('✅ Compression:', typeof require('compression'));
  console.log('✅ Rate Limit:', typeof require('express-rate-limit'));
  console.log('✅ Dotenv:', typeof require('dotenv'));
  console.log('✅ Moment:', typeof require('moment'));
  console.log('✅ Stripe:', typeof require('stripe'));
  console.log('✅ Axios:', typeof require('axios'));
  
  console.log('\n✅ All dependencies are available!');
  
  // Test route imports
  const authRoutes = require('./routes/auth');
  const courseRoutes = require('./routes/courses');
  const bookingRoutes = require('./routes/bookings');
  const paymentRoutes = require('./routes/payments');
  const adminRoutes = require('./routes/admin');
  const chatbotRoutes = require('./routes/chatbot');
  
  console.log('✅ All route files imported successfully!');
  
  // Test controller imports
  const authController = require('./controllers/authController');
  const bookingController = require('./controllers/bookingController');
  
  console.log('✅ All controller files imported successfully!');
  
  // Test middleware import
  const { authenticateToken } = require('./middleware/auth');
  
  console.log('✅ Middleware imported successfully!');
  
  console.log('\n🎉 Backend setup test completed successfully!');
  console.log('🚀 Backend is ready to run!');
  
} catch (error) {
  console.error('❌ Error in backend setup:', error.message);
  process.exit(1);
}
