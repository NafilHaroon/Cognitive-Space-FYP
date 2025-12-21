const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const http = require('http');
require('dotenv').config();

// Import cron service for email scheduling
const { startEmailScheduler } = require('./services/cronService');

// Import WebSocket controller
const { initializeWebSocketServer } = require('./controllers/websocketController');

// Import controllers
const paymentController = require('./controllers/paymentController');

// Import routes
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');
const chatbotRoutes = require('./routes/chatbot');
const availabilityRoutes = require('./routes/availability');
const fileRoutes = require('./routes/files');
const salesRoutes = require('./routes/sales');
const userRoutes = require('./routes/users');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Import security middleware
const { securityHeaders, authRateLimit, apiRateLimit, corsOptions } = require('./middleware/security');

// Security middleware
app.use(securityHeaders);

// CORS configuration
app.use(cors(corsOptions));

// Rate limiting
app.use('/api/', apiRateLimit);
app.use('/api/auth/login', authRateLimit);
app.use('/api/auth/register', authRateLimit);

// Compression middleware
app.use(compression());

// Raw body for Stripe webhooks - MUST be before JSON parsing
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// Define webhook route BEFORE mounting payment routes
app.post('/api/payments/webhook', paymentController.handleStripeWebhook);

// Body parsing middleware - exclude multipart routes
app.use((req, res, next) => {
  // Skip JSON parsing for multipart routes
  if (req.path.includes('/upload') || 
      req.path.includes('/profile-picture') ||
      req.path.includes('/course-materials') ||
      req.path.includes('/certifications')) {
    return next();
  }
  express.json({ limit: '50mb' })(req, res, next);
});
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/users', userRoutes);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('Global error handler:', error);

  // Handle specific error types
  if (error.name === 'ValidationError') {
    return res.status(400).json({ error: 'Validation error', details: error.message });
  }

  if (error.name === 'MulterError') {
    return res.status(400).json({ error: 'File upload error', details: error.message });
  }

  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File too large', details: 'Maximum file size is 50MB' });
  }

  // Default error response
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Initialize WebSocket server
initializeWebSocketServer(server);

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Cognitive Space Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
  console.log(`🌐 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🔌 WebSocket URL: ws://localhost:${PORT}/ws/chatbot`);
  
  // Start email scheduler
  startEmailScheduler();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

module.exports = app;