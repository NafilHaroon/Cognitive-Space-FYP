const { db } = require('../config/firebase');
const { sendBookingNotification, sendCoursePurchaseConfirmation, sendAppointmentConfirmation } = require('../utils/email');
const moment = require('moment');

// Email queue management for failed deliveries
class EmailQueue {
  constructor() {
    this.maxRetries = 3;
    this.retryDelays = [5, 15, 60]; // minutes
    this.queueProcessing = false;
  }

  // Add email to queue for retry
  async queueEmail(emailData) {
    try {
      const queueItem = {
        ...emailData,
        status: 'queued',
        attempts: 0,
        max_attempts: this.maxRetries,
        created_at: new Date(),
        next_retry_at: new Date(),
        priority: emailData.priority || 'normal', // high, normal, low
        type: emailData.type || 'general'
      };

      const docRef = await db.collection('email_queue').add(queueItem);
      console.log(`📧 Email queued for retry: ${docRef.id} (${emailData.type})`);
      
      return docRef.id;
    } catch (error) {
      console.error('Failed to queue email:', error);
      throw error;
    }
  }

  // Process queued emails
  async processQueue() {
    if (this.queueProcessing) {
      console.log('📧 Email queue processing already in progress, skipping...');
      return;
    }

    this.queueProcessing = true;
    
    try {
      console.log('🔄 Processing email queue...');
      
      const now = new Date();
      
      // Get emails ready for retry (simplified query to avoid complex index)
      const queuedEmails = await db.collection('email_queue')
        .where('status', 'in', ['queued', 'failed'])
        .orderBy('created_at', 'asc')
        .limit(20) // Process in batches
        .get();

      // Filter by attempts and next_retry_at in memory to avoid complex index
      const readyEmails = queuedEmails.docs.filter(doc => {
        const data = doc.data();
        return data.attempts < this.maxRetries && 
               data.next_retry_at && 
               data.next_retry_at <= now;
      });

      console.log(`📧 Found ${readyEmails.length} emails ready for retry`);

      for (const doc of readyEmails) {
        await this.processQueuedEmail(doc);
      }

      console.log('✅ Email queue processing completed');
    } catch (error) {
      console.error('❌ Error processing email queue:', error);
    } finally {
      this.queueProcessing = false;
    }
  }

  // Process individual queued email
  async processQueuedEmail(doc) {
    const emailData = doc.data();
    const queueId = doc.id;

    try {
      console.log(`📧 Processing queued email ${queueId} (attempt ${emailData.attempts + 1}/${emailData.max_attempts})`);

      // Update attempt count
      await doc.ref.update({
        attempts: emailData.attempts + 1,
        last_attempt_at: new Date(),
        status: 'processing'
      });

      // Send the email based on type
      let result;
      switch (emailData.type) {
        case 'booking_notification':
          result = await sendBookingNotification(
            emailData.to,
            emailData.subject,
            emailData.templateData
          );
          break;
        case 'course_purchase':
          result = await sendCoursePurchaseConfirmation(
            emailData.to,
            emailData.subject,
            emailData.templateData
          );
          break;
        case 'appointment_confirmation':
          result = await sendAppointmentConfirmation(
            emailData.to,
            emailData.subject,
            emailData.templateData
          );
          break;
        default:
          throw new Error(`Unknown email type: ${emailData.type}`);
      }

      // Mark as sent
      await doc.ref.update({
        status: 'sent',
        sent_at: new Date(),
        result: result
      });

      console.log(`✅ Queued email ${queueId} sent successfully`);

    } catch (error) {
      console.error(`❌ Failed to send queued email ${queueId}:`, error);

      const nextAttempt = emailData.attempts + 1;
      const isLastAttempt = nextAttempt >= emailData.max_attempts;

      if (isLastAttempt) {
        // Mark as permanently failed
        await doc.ref.update({
          status: 'permanently_failed',
          failed_at: new Date(),
          final_error: error.message
        });
        console.log(`💀 Email ${queueId} permanently failed after ${emailData.max_attempts} attempts`);
      } else {
        // Schedule next retry
        const delayMinutes = this.retryDelays[Math.min(emailData.attempts, this.retryDelays.length - 1)];
        const nextRetryAt = moment().add(delayMinutes, 'minutes').toDate();

        await doc.ref.update({
          status: 'failed',
          failed_at: new Date(),
          next_retry_at: nextRetryAt,
          last_error: error.message
        });

        console.log(`⏰ Email ${queueId} scheduled for retry in ${delayMinutes} minutes`);
      }
    }
  }

  // Clean up old processed emails
  async cleanupOldEmails() {
    try {
      const cutoffDate = moment().subtract(7, 'days').toDate();
      
      // Get all processed emails and filter in memory to avoid complex index
      const processedEmails = await db.collection('email_queue')
        .where('status', 'in', ['sent', 'permanently_failed'])
        .get();

      // Filter old emails in memory
      const oldEmails = processedEmails.docs.filter(doc => {
        const data = doc.data();
        return data.created_at && data.created_at < cutoffDate;
      });

      if (oldEmails.length > 0) {
        const batch = db.batch();
        oldEmails.forEach(doc => {
          batch.delete(doc.ref);
        });
        await batch.commit();
        
        console.log(`🧹 Cleaned up ${oldEmails.length} old email queue items`);
      }
    } catch (error) {
      console.error('Failed to cleanup old emails:', error);
    }
  }

  // Get queue statistics
  async getQueueStats() {
    try {
      const stats = {
        queued: 0,
        processing: 0,
        failed: 0,
        sent: 0,
        permanently_failed: 0
      };

      const statuses = Object.keys(stats);
      
      for (const status of statuses) {
        const snapshot = await db.collection('email_queue')
          .where('status', '==', status)
          .get();
        stats[status] = snapshot.size;
      }

      return stats;
    } catch (error) {
      console.error('Failed to get queue stats:', error);
      return null;
    }
  }
}

// Create singleton instance
const emailQueue = new EmailQueue();

// Helper functions for easy integration
const queueBookingNotification = async (to, subject, templateData, priority = 'normal') => {
  return await emailQueue.queueEmail({
    type: 'booking_notification',
    to,
    subject,
    templateData,
    priority
  });
};

const queueCoursePurchaseConfirmation = async (to, subject, templateData, priority = 'high') => {
  return await emailQueue.queueEmail({
    type: 'course_purchase',
    to,
    subject,
    templateData,
    priority
  });
};

const queueAppointmentConfirmation = async (to, subject, templateData, priority = 'high') => {
  return await emailQueue.queueEmail({
    type: 'appointment_confirmation',
    to,
    subject,
    templateData,
    priority
  });
};

module.exports = {
  emailQueue,
  queueBookingNotification,
  queueCoursePurchaseConfirmation,
  queueAppointmentConfirmation
};
