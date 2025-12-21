const { db } = require('../config/firebase');
const { sendBookingNotification } = require('../utils/email');
const { createGoogleMeet } = require('../config/google');
const moment = require('moment');

// Process simplified scheduled emails (5-minute reminder only)
const processSimplifiedScheduledEmails = async () => {
  try {
    console.log('🔄 Processing simplified scheduled emails...');
    
    const now = moment();
    
    // Get all pending 5-minute reminder emails
    const scheduledEmails = await db.collection('scheduled_emails')
      .where('status', '==', 'pending')
      .where('type', '==', 'meeting_reminder_5min')
      .get();

    console.log(`📧 Found ${scheduledEmails.size} pending 5-minute reminder emails`);

    for (const doc of scheduledEmails.docs) {
      const emailData = doc.data();
      
      try {
        // Check if email should be sent now (5 minutes before appointment)
        const shouldSend = await shouldSendEmailNow(emailData, now);
        
        if (shouldSend) {
          await sendSimplifiedScheduledEmail(emailData);
          
          // Mark as sent
          await doc.ref.update({
            status: 'sent',
            sent_at: new Date(),
            sent_method: 'simplified_scheduler'
          });
          
          console.log(`✅ 5-minute reminder email sent for booking ${emailData.booking_id}`);
        } else {
          console.log(`⏰ 5-minute reminder not yet due for booking ${emailData.booking_id}`);
        }
      } catch (error) {
        console.error(`❌ Failed to process email ${doc.id}:`, error);
        
        // Mark as failed
        await doc.ref.update({
          status: 'failed',
          error: error.message,
          failed_at: new Date()
        });
      }
    }
    
    console.log('✅ Simplified email processing completed');
  } catch (error) {
    console.error('❌ Error processing simplified scheduled emails:', error);
  }
};

// Determine if 5-minute reminder email should be sent now
const shouldSendEmailNow = async (emailData, now) => {
  const { scheduled_time, booking_id } = emailData;
  
  // Get booking details to check appointment time
  try {
    const bookingDoc = await db.collection('bookings').doc(booking_id).get();
    if (!bookingDoc.exists) {
      console.log(`⚠️ Booking ${booking_id} not found, skipping email`);
      return false;
    }
    
    const bookingData = bookingDoc.data();
    const appointmentDateTime = moment(`${bookingData.date} ${bookingData.time}`, 'YYYY-MM-DD HH:mm');
    
    // Check if we're within 5 minutes of the appointment
    const fiveMinutesBefore = appointmentDateTime.clone().subtract(5, 'minutes');
    const appointmentTime = appointmentDateTime.clone();
    
    // Don't send if appointment has already passed
    if (appointmentDateTime.isBefore(now)) {
      console.log(`⏰ Appointment ${booking_id} has already passed, skipping email`);
      return false;
    }
    
    // Send if we're within 5 minutes before appointment (with 2-minute window for flexibility)
    const twoMinutesAfter = fiveMinutesBefore.clone().add(2, 'minutes');
    
    if (now.isBetween(fiveMinutesBefore, twoMinutesAfter, null, '[]')) {
      console.log(`✅ 5-minute reminder for booking ${booking_id} is due now`);
      return true;
    }
    
    return false;
  } catch (error) {
    console.error(`Error checking email timing for booking ${booking_id}:`, error);
    return false;
  }
};

// Send 5-minute reminder email with Google Meet generation
const sendSimplifiedScheduledEmail = async (emailData) => {
  const { 
    student_email, 
    professional_email, 
    student_name, 
    professional_name,
    appointment_date,
    appointment_time,
    booking_id
  } = emailData;

  try {
    // Generate Google Meet link at the time of sending (5 minutes before)
    console.log(`🔗 Generating Google Meet link for booking ${booking_id}`);
    const appointmentDateTime = moment(`${appointment_date} ${appointment_time}`, 'YYYY-MM-DD HH:mm');
    const startTime = appointmentDateTime.toISOString();
    const endTime = appointmentDateTime.clone().add(1, 'hour').toISOString();
    
    const meetResult = await createGoogleMeet(
      `1-on-1 Session: ${student_name} & ${professional_name}`,
      startTime,
      endTime,
      [student_email, professional_email]
    );
    
    const meetLink = meetResult.meetLink;
    
    // Update booking with the Google Meet link
    await db.collection('bookings').doc(booking_id).update({
      meeting_link: meetLink,
      meet_link_generated_at: new Date()
    });

    const subject = 'Meeting Starting in 5 Minutes - Join Now!';
    const content = `
      <div style="background-color: #fef2f2; padding: 20px; border-radius: 12px; margin: 20px 0; border-left: 4px solid #ef4444;">
        <h3 style="color: #dc2626; margin-top: 0;">🚨 Meeting Starting Soon!</h3>
        <p style="color: #dc2626; margin: 10px 0; font-size: 18px;">
          Your 1-on-1 session with <strong>${professional_name}</strong> starts in 5 minutes!
        </p>
        <div style="background-color: white; padding: 15px; border-radius: 8px; margin: 15px 0;">
          <p style="margin: 5px 0; font-size: 16px;"><strong>Date:</strong> ${appointment_date}</p>
          <p style="margin: 5px 0; font-size: 16px;"><strong>Time:</strong> ${appointment_time}</p>
          <p style="margin: 5px 0; font-size: 16px;"><strong>Duration:</strong> 60 minutes</p>
        </div>
        <div style="background-color: #e0f2fe; padding: 20px; border-radius: 8px; border: 2px solid #0ea5e9; text-align: center; margin: 20px 0;">
          <h4 style="margin: 0 0 15px 0; color: #0c4a6e;">🔗 Join Your Meeting</h4>
          <a href="${meetLink}" target="_blank" style="background-color: #0ea5e9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
            Join Meeting Now
          </a>
          <p style="margin: 10px 0 0 0; color: #0c4a6e; font-size: 14px;">
            Click the button above or copy this link: <br>
            <code style="background-color: #f1f5f9; padding: 4px 8px; border-radius: 4px; word-break: break-all;">${meetLink}</code>
          </p>
        </div>
      </div>
      <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
        <h4 style="color: #0c4a6e; margin-top: 0;">📋 Meeting Instructions:</h4>
        <ul style="color: #0c4a6e; margin: 10px 0; padding-left: 20px;">
          <li>Join the meeting a few minutes early to test your connection</li>
          <li>Ensure you have a stable internet connection</li>
          <li>Have your camera and microphone ready</li>
          <li>Find a quiet, well-lit space for your session</li>
        </ul>
      </div>
      <p style="color: #555; line-height: 1.6; font-size: 14px;">
        If you have any technical issues, please contact support immediately.
      </p>
    `;

    // Send to both student and professional
    await Promise.all([
      sendBookingNotification(student_email, subject, {
        studentName: student_name,
        professionalName: professional_name,
        date: appointment_date,
        time: appointment_time,
        meetLink: meetLink,
        customContent: content
      }),
      sendBookingNotification(professional_email, subject, {
        professionalName: professional_name,
        studentName: student_name,
        date: appointment_date,
        time: appointment_time,
        meetLink: meetLink,
        customContent: content
      })
    ]);

    // Auto-complete the booking when 5-minute email is sent
    await db.collection('bookings').doc(booking_id).update({
      status: 'completed',
      completed_at: new Date(),
      auto_completed: true,
      completion_reason: '5_minute_reminder_sent'
    });

    console.log(`✅ Booking ${booking_id} auto-completed after sending 5-minute reminder`);

  } catch (error) {
    console.error(`❌ Failed to send 5-minute reminder for booking ${booking_id}:`, error);
    throw error;
  }
};

// Create simplified scheduled email (5-minute reminder only)
const createSimplifiedScheduledEmails = async (bookingId, appointmentDateTime, studentEmail, professionalEmail, userData) => {
  try {
    const { studentName, professionalName } = userData;
    
    // Calculate 5-minute reminder time
    const reminder5min = appointmentDateTime.clone().subtract(5, 'minutes');
    
    // Only schedule if the appointment is in the future and 5-minute reminder is in the future
    if (appointmentDateTime.isAfter(moment()) && reminder5min.isAfter(moment())) {
      
      // Schedule 5-minute reminder
      await db.collection('scheduled_emails').add({
        booking_id: bookingId,
        type: 'meeting_reminder_5min',
        scheduled_time: reminder5min.toDate(),
        student_email: studentEmail,
        professional_email: professionalEmail,
        student_name: studentName,
        professional_name: professionalName,
        appointment_date: appointmentDateTime.format('MMMM Do, YYYY'),
        appointment_time: appointmentDateTime.format('h:mm A'),
        status: 'pending',
        created_at: new Date(),
        simplified_scheduling: true // Flag for simplified processing
      });
      
      console.log(`📧 5-minute reminder scheduled for booking ${bookingId} at ${reminder5min.format('YYYY-MM-DD HH:mm')}`);
    } else {
      console.log(`⚠️ Cannot schedule 5-minute reminder for booking ${bookingId} - appointment time has passed or is too soon`);
    }
  } catch (error) {
    console.error('Failed to create simplified scheduled email:', error);
  }
};

// Cleanup old scheduled emails (keep for 7 days)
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
      console.log(`🧹 Cleaned up ${oldEmails.size} old scheduled emails`);
    }
  } catch (error) {
    console.error('Error cleaning up old scheduled emails:', error);
  }
};

module.exports = {
  processSimplifiedScheduledEmails,
  sendSimplifiedScheduledEmail,
  createSimplifiedScheduledEmails,
  shouldSendEmailNow,
  cleanupOldScheduledEmails
};
