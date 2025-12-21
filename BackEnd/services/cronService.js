const cron = require('node-cron');
const { processScheduledEmails, cleanupOldScheduledEmails } = require('./emailScheduler');
const { processSimplifiedScheduledEmails, cleanupOldScheduledEmails: cleanupSimplifiedEmails } = require('./simplifiedEmailScheduler');
const { cleanupExpiredLocks } = require('../controllers/bookingController');
const { emailQueue } = require('./emailQueue');

// Schedule email processing every 5 minutes
const startEmailScheduler = () => {
  console.log('Starting email scheduler...');
  
  // Process simplified scheduled emails every 5 minutes (5-minute reminders only)
  cron.schedule('*/5 * * * *', async () => {
    console.log('🔄 Running simplified scheduled email processing...');
    await processSimplifiedScheduledEmails();
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  // Clean up old emails daily at 2 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('Running scheduled email cleanup...');
    await cleanupSimplifiedEmails();
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  // Clean up expired booking locks every 10 minutes
  cron.schedule('*/10 * * * *', async () => {
    console.log('🔄 Running booking lock cleanup...');
    await cleanupExpiredLocks();
  }, {
    scheduled: true,
    timezone: "UTC"
  });

// Process email queue every 2 minutes
cron.schedule('*/2 * * * *', async () => {
  console.log('🔄 Processing email queue...');
  await emailQueue.processQueue();
}, {
  scheduled: true,
  timezone: "UTC"
});

  // Clean up old email queue items daily at 3 AM
  cron.schedule('0 3 * * *', async () => {
    console.log('🧹 Running email queue cleanup...');
    await emailQueue.cleanupOldEmails();
  }, {
    scheduled: true,
    timezone: "UTC"
  });

  console.log('Email scheduler started successfully');
};

// Manual trigger for testing
const triggerEmailProcessing = async () => {
  console.log('Manually triggering email processing...');
  await processScheduledEmails();
};

module.exports = {
  startEmailScheduler,
  triggerEmailProcessing
};
