const nodemailer = require('nodemailer');
const { emailQueue } = require('./emailQueue');
require('dotenv').config();

// Environment-specific email configuration
class ResilientEmailService {
  constructor() {
    this.isProduction = process.env.NODE_ENV === 'production';
    this.isDevelopment = process.env.NODE_ENV === 'development';
    this.isTesting = process.env.NODE_ENV === 'test';
    
    this.transporter = null;
    this.isEmailServiceAvailable = false;
    this.lastHealthCheck = null;
    this.healthCheckInterval = 5 * 60 * 1000; // 5 minutes
    
    this.initializeTransporter();
  }

  // Initialize email transporter with environment-specific settings
  initializeTransporter() {
    try {
      if (this.isTesting) {
        // Mock transporter for testing
        this.transporter = {
          sendMail: async (mailOptions) => {
            console.log('🧪 TEST MODE: Email would be sent:', {
              to: mailOptions.to,
              subject: mailOptions.subject,
              type: mailOptions.type || 'unknown'
            });
            return { messageId: 'test-' + Date.now() };
          },
          verify: async () => true
        };
        this.isEmailServiceAvailable = true;
        console.log('🧪 Email service initialized in TEST mode');
        return;
      }

      if (this.isDevelopment && !process.env.EMAIL_USER) {
        // Development mode without email credentials
        console.log('⚠️ DEVELOPMENT MODE: No email credentials found, using queue-only mode');
        this.isEmailServiceAvailable = false;
        return;
      }

      // Production or development with credentials
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        },
        // Enhanced configuration for reliability
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        rateDelta: 20000, // 20 seconds
        rateLimit: 5, // 5 emails per rateDelta
        // Connection timeout settings
        connectionTimeout: 60000, // 60 seconds
        greetingTimeout: 30000, // 30 seconds
        socketTimeout: 60000, // 60 seconds
        // Retry settings
        retryDelay: 5000, // 5 seconds
        retryAttempts: 3
      });

      // Test connection
      this.verifyConnection();
      
    } catch (error) {
      console.error('Failed to initialize email transporter:', error);
      this.isEmailServiceAvailable = false;
    }
  }

  // Verify email service connection
  async verifyConnection() {
    try {
      if (!this.transporter) {
        this.isEmailServiceAvailable = false;
        return false;
      }

      await this.transporter.verify();
      this.isEmailServiceAvailable = true;
      this.lastHealthCheck = new Date();
      console.log('✅ Email service connection verified');
      return true;
    } catch (error) {
      console.error('❌ Email service connection failed:', error.message);
      this.isEmailServiceAvailable = false;
      this.lastHealthCheck = new Date();
      return false;
    }
  }

  // Check if email service is healthy
  async isHealthy() {
    const now = new Date();
    
    // If we haven't checked recently, verify connection
    if (!this.lastHealthCheck || (now - this.lastHealthCheck) > this.healthCheckInterval) {
      await this.verifyConnection();
    }
    
    return this.isEmailServiceAvailable;
  }

  // Send email with fallback to queue
  async sendEmail(mailOptions, fallbackToQueue = true) {
    try {
      // Check if email service is available
      const isHealthy = await this.isHealthy();
      
      if (!isHealthy) {
        if (fallbackToQueue) {
          console.log('📧 Email service unavailable, queuing email for later delivery');
          return await this.queueEmail(mailOptions);
        } else {
          throw new Error('Email service unavailable and queue fallback disabled');
        }
      }

      // Add environment-specific headers
      if (this.isDevelopment) {
        mailOptions.headers = {
          ...mailOptions.headers,
          'X-Environment': 'development',
          'X-Server': 'localhost'
        };
      }

      // Send email
      const result = await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully: ${result.messageId}`);
      return result;

    } catch (error) {
      console.error('❌ Failed to send email:', error.message);
      
      if (fallbackToQueue) {
        console.log('📧 Queuing failed email for retry');
        return await this.queueEmail(mailOptions);
      } else {
        throw error;
      }
    }
  }

  // Queue email for later delivery
  async queueEmail(mailOptions) {
    try {
      // Extract email type from headers or subject
      const emailType = mailOptions.headers?.['X-Email-Type'] || 'general';
      const priority = mailOptions.headers?.['X-Priority'] || 'normal';
      
      const queueData = {
        type: emailType,
        to: mailOptions.to,
        subject: mailOptions.subject,
        html: mailOptions.html,
        text: mailOptions.text,
        templateData: mailOptions.templateData || {},
        priority: priority,
        originalMailOptions: mailOptions
      };

      const queueId = await emailQueue.queueEmail(queueData);
      console.log(`📧 Email queued successfully: ${queueId}`);
      
      return { queued: true, queueId, messageId: `queued-${queueId}` };
    } catch (error) {
      console.error('❌ Failed to queue email:', error);
      throw error;
    }
  }

  // Send booking notification with resilience
  async sendBookingNotification(to, subject, templateData, priority = 'normal') {
    const mailOptions = {
      to,
      subject,
      html: this.generateBookingNotificationHTML(templateData),
      headers: {
        'X-Email-Type': 'booking_notification',
        'X-Priority': priority
      },
      templateData
    };

    return await this.sendEmail(mailOptions);
  }

  // Send course purchase confirmation with resilience
  async sendCoursePurchaseConfirmation(to, subject, templateData, priority = 'high') {
    const mailOptions = {
      to,
      subject,
      html: this.generateCoursePurchaseHTML(templateData),
      headers: {
        'X-Email-Type': 'course_purchase',
        'X-Priority': priority
      },
      templateData
    };

    return await this.sendEmail(mailOptions);
  }

  // Send appointment confirmation with resilience
  async sendAppointmentConfirmation(to, subject, templateData, priority = 'high') {
    const mailOptions = {
      to,
      subject,
      html: this.generateAppointmentConfirmationHTML(templateData),
      headers: {
        'X-Email-Type': 'appointment_confirmation',
        'X-Priority': priority
      },
      templateData
    };

    return await this.sendEmail(mailOptions);
  }

  // Generate HTML templates (simplified versions)
  generateBookingNotificationHTML(templateData) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Booking Notification</h2>
        <p>Hello ${templateData.studentName || 'User'},</p>
        <p>Your booking has been ${templateData.status || 'created'}.</p>
        ${templateData.meetingLink ? `<p>Meeting Link: <a href="${templateData.meetingLink}">Join Meeting</a></p>` : ''}
        <p>Best regards,<br>Cognitive Space Team</p>
      </div>
    `;
  }

  generateCoursePurchaseHTML(templateData) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Course Purchase Confirmation</h2>
        <p>Hello ${templateData.studentName || 'User'},</p>
        <p>Thank you for purchasing "${templateData.courseTitle || 'the course'}".</p>
        <p>Amount: $${templateData.amount || '0.00'}</p>
        <p>Best regards,<br>Cognitive Space Team</p>
      </div>
    `;
  }

  generateAppointmentConfirmationHTML(templateData) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Appointment Confirmation</h2>
        <p>Hello ${templateData.studentName || 'User'},</p>
        <p>Your appointment has been confirmed.</p>
        <p>Date: ${templateData.date || 'TBD'}</p>
        <p>Time: ${templateData.time || 'TBD'}</p>
        ${templateData.meetingLink ? `<p>Meeting Link: <a href="${templateData.meetingLink}">Join Meeting</a></p>` : ''}
        <p>Best regards,<br>Cognitive Space Team</p>
      </div>
    `;
  }

  // Get service status
  getStatus() {
    return {
      isAvailable: this.isEmailServiceAvailable,
      environment: process.env.NODE_ENV,
      lastHealthCheck: this.lastHealthCheck,
      isProduction: this.isProduction,
      isDevelopment: this.isDevelopment,
      isTesting: this.isTesting
    };
  }
}

// Create singleton instance
const resilientEmailService = new ResilientEmailService();

module.exports = {
  resilientEmailService,
  ResilientEmailService
};
