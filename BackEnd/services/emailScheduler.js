const { db } = require('../config/firebase');
const { sendBookingNotification } = require('../utils/email');
const moment = require('moment');

// Process scheduled emails
const processScheduledEmails = async () => {
  try {
    console.log('Processing scheduled emails...');
    
    const now = moment();
    const fiveMinutesAgo = now.clone().subtract(5, 'minutes');
    
    // Get emails that are due to be sent (within the last 5 minutes)
    const scheduledEmails = await db.collection('scheduled_emails')
      .where('status', '==', 'pending')
      .where('scheduled_time', '<=', now.toDate())
      .where('scheduled_time', '>=', fiveMinutesAgo.toDate())
      .get();

    console.log(`Found ${scheduledEmails.size} emails to process`);

    for (const doc of scheduledEmails.docs) {
      const emailData = doc.data();
      
      try {
        await sendScheduledEmail(emailData);
        
        // Mark as sent
        await doc.ref.update({
          status: 'sent',
          sent_at: new Date()
        });
        
        console.log(`Email sent successfully: ${emailData.type} for booking ${emailData.booking_id}`);
      } catch (error) {
        console.error(`Failed to send email ${doc.id}:`, error);
        
        // Mark as failed
        await doc.ref.update({
          status: 'failed',
          error: error.message,
          failed_at: new Date()
        });
      }
    }
    
    console.log('Scheduled email processing completed');
  } catch (error) {
    console.error('Error processing scheduled emails:', error);
  }
};

// Send individual scheduled email
const sendScheduledEmail = async (emailData) => {
  const { 
    type, 
    student_email, 
    professional_email, 
    student_name, 
    professional_name,
    appointment_date,
    appointment_time,
    meet_link 
  } = emailData;

  let subject, content;

  switch (type) {
    case 'meeting_reminder_24h':
      subject = 'Meeting Reminder - Tomorrow';
      content = `
        <div style="background-color: #f0f9ff; padding: 20px; border-radius: 12px; margin: 20px 0; border-left: 4px solid #0ea5e9;">
          <h3 style="color: #0c4a6e; margin-top: 0;">📅 Meeting Tomorrow</h3>
          <p style="color: #0c4a6e; margin: 10px 0;">
            Your 1-on-1 session with <strong>${professional_name}</strong> is scheduled for tomorrow.
          </p>
          <div style="background-color: white; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <p style="margin: 5px 0;"><strong>Date:</strong> ${appointment_date}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${appointment_time}</p>
            <p style="margin: 5px 0;"><strong>Duration:</strong> 60 minutes</p>
          </div>
          ${meet_link ? `
            <div style="background-color: #e0f2fe; padding: 15px; border-radius: 8px; border: 1px solid #81d4fa;">
              <p style="margin: 0; color: #0277bd;">
                <strong>Meeting Link:</strong> 
                <a href="${meet_link}" target="_blank" style="color: #0277bd; text-decoration: underline;">Join Meeting</a>
              </p>
            </div>
          ` : ''}
        </div>
        <p style="color: #555; line-height: 1.6;">
          Please ensure you have a stable internet connection and are ready for your session.
        </p>
      `;
      break;

    case 'meeting_reminder_1h':
      subject = 'Meeting Starting Soon - 1 Hour Reminder';
      content = `
        <div style="background-color: #fef3c7; padding: 20px; border-radius: 12px; margin: 20px 0; border-left: 4px solid #f59e0b;">
          <h3 style="color: #92400e; margin-top: 0;">⏰ Meeting Starting Soon</h3>
          <p style="color: #92400e; margin: 10px 0;">
            Your 1-on-1 session with <strong>${professional_name}</strong> starts in 1 hour!
          </p>
          <div style="background-color: white; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <p style="margin: 5px 0;"><strong>Date:</strong> ${appointment_date}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${appointment_time}</p>
            <p style="margin: 5px 0;"><strong>Duration:</strong> 60 minutes</p>
          </div>
          ${meet_link ? `
            <div style="background-color: #e0f2fe; padding: 15px; border-radius: 8px; border: 1px solid #81d4fa;">
              <p style="margin: 0; color: #0277bd;">
                <strong>Meeting Link:</strong> 
                <a href="${meet_link}" target="_blank" style="color: #0277bd; text-decoration: underline;">Join Meeting Now</a>
              </p>
            </div>
          ` : ''}
        </div>
        <p style="color: #555; line-height: 1.6;">
          Please join the meeting a few minutes early to ensure everything is working properly.
        </p>
      `;
      break;

    default:
      throw new Error(`Unknown email type: ${type}`);
  }

  // Send to both student and professional
  await Promise.all([
    sendBookingNotification(student_email, subject, {
      studentName: student_name,
      professionalName: professional_name,
      date: appointment_date,
      time: appointment_time,
      meetLink: meet_link,
      customContent: content
    }),
    sendBookingNotification(professional_email, subject, {
      professionalName: professional_name,
      studentName: student_name,
      date: appointment_date,
      time: appointment_time,
      meetLink: meet_link,
      customContent: content
    })
  ]);
};

// Clean up old scheduled emails (older than 7 days)
const cleanupOldScheduledEmails = async () => {
  try {
    const sevenDaysAgo = moment().subtract(7, 'days').toDate();
    
    const oldEmails = await db.collection('scheduled_emails')
      .where('created_at', '<', sevenDaysAgo)
      .get();

    const batch = db.batch();
    oldEmails.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    if (oldEmails.size > 0) {
      await batch.commit();
      console.log(`Cleaned up ${oldEmails.size} old scheduled emails`);
    }
  } catch (error) {
    console.error('Error cleaning up old scheduled emails:', error);
  }
};

module.exports = {
  processScheduledEmails,
  sendScheduledEmail,
  cleanupOldScheduledEmails
};
