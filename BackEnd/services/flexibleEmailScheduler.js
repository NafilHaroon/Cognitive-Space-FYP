const { db } = require('../config/firebase');
const { sendBookingNotification } = require('../utils/email');
const moment = require('moment');

// Process scheduled emails with flexible timing for FYP testing
const processFlexibleScheduledEmails = async () => {
  try {
    console.log('🔄 Processing flexible scheduled emails...');
    
    const now = moment();
    
    // Get all pending emails
    const scheduledEmails = await db.collection('scheduled_emails')
      .where('status', '==', 'pending')
      .get();

    console.log(`📧 Found ${scheduledEmails.size} pending emails`);

    for (const doc of scheduledEmails.docs) {
      const emailData = doc.data();
      
      try {
        // Check if email should be sent now (with flexible timing)
        const shouldSend = await shouldSendEmailNow(emailData, now);
        
        if (shouldSend) {
          await sendFlexibleScheduledEmail(emailData);
          
          // Mark as sent
          await doc.ref.update({
            status: 'sent',
            sent_at: new Date(),
            sent_method: 'flexible_scheduler'
          });
          
          console.log(`✅ Email sent: ${emailData.type} for booking ${emailData.booking_id}`);
        } else {
          console.log(`⏰ Email not yet due: ${emailData.type} for booking ${emailData.booking_id}`);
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
    
    console.log('✅ Flexible email processing completed');
  } catch (error) {
    console.error('❌ Error processing flexible scheduled emails:', error);
  }
};

// Determine if email should be sent now (flexible for FYP testing)
const shouldSendEmailNow = async (emailData, now) => {
  const { scheduled_time, type, booking_id } = emailData;
  
  // Get booking details to check appointment time
  try {
    const bookingDoc = await db.collection('bookings').doc(booking_id).get();
    if (!bookingDoc.exists) {
      console.log(`⚠️ Booking ${booking_id} not found, skipping email`);
      return false;
    }
    
    const bookingData = bookingDoc.data();
    const appointmentDateTime = moment(`${bookingData.date} ${bookingData.time}`, 'YYYY-MM-DD HH:mm');
    
    // Calculate flexible timing based on email type
    let flexibleWindow = 0; // minutes
    
    switch (type) {
      case 'meeting_reminder_24h':
        // Send 24h reminder, but allow up to 2 hours late
        flexibleWindow = 120; // 2 hours
        break;
      case 'meeting_reminder_1h':
        // Send 1h reminder, but allow up to 30 minutes late
        flexibleWindow = 30; // 30 minutes
        break;
      default:
        flexibleWindow = 60; // 1 hour default
    }
    
    // Check if we're within the flexible window
    const scheduledTime = moment(scheduled_time);
    const flexibleEndTime = scheduledTime.clone().add(flexibleWindow, 'minutes');
    
    // Don't send if appointment has already passed
    if (appointmentDateTime.isBefore(now)) {
      console.log(`⏰ Appointment ${booking_id} has already passed, skipping email`);
      return false;
    }
    
    // Send if we're within the flexible window
    if (now.isBetween(scheduledTime, flexibleEndTime, null, '[]')) {
      console.log(`✅ Email ${type} for booking ${booking_id} is within flexible window`);
      return true;
    }
    
    // Special case: If backend was started late and we're close to appointment time
    if (type === 'meeting_reminder_1h') {
      const oneHourBefore = appointmentDateTime.clone().subtract(1, 'hour');
      const thirtyMinutesBefore = appointmentDateTime.clone().subtract(30, 'minutes');
      
      // If we're between 1 hour and 30 minutes before appointment, send the 1h reminder
      if (now.isBetween(oneHourBefore, thirtyMinutesBefore, null, '[]')) {
        console.log(`🚀 Late start detected: Sending 1h reminder for booking ${booking_id}`);
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error(`Error checking email timing for booking ${booking_id}:`, error);
    return false;
  }
};

// Send individual scheduled email with flexible content
const sendFlexibleScheduledEmail = async (emailData) => {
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

// Create flexible scheduled emails for a booking
const createFlexibleScheduledEmails = async (bookingId, appointmentDateTime, studentEmail, professionalEmail, userData) => {
  try {
    const { studentName, professionalName, meetLink } = userData;
    
    // Calculate reminder times
    const reminder24h = appointmentDateTime.clone().subtract(24, 'hours');
    const reminder1h = appointmentDateTime.clone().subtract(1, 'hour');
    
    // Only schedule if the appointment is in the future
    if (appointmentDateTime.isAfter(moment())) {
      
      // Schedule 24-hour reminder (flexible)
      if (reminder24h.isAfter(moment())) {
        await db.collection('scheduled_emails').add({
          booking_id: bookingId,
          type: 'meeting_reminder_24h',
          scheduled_time: reminder24h.toDate(),
          student_email: studentEmail,
          professional_email: professionalEmail,
          student_name: studentName,
          professional_name: professionalName,
          appointment_date: appointmentDateTime.format('MMMM Do, YYYY'),
          appointment_time: appointmentDateTime.format('h:mm A'),
          meet_link: meetLink,
          status: 'pending',
          created_at: new Date(),
          flexible_scheduling: true // Flag for flexible processing
        });
      }
      
      // Schedule 1-hour reminder (flexible)
      if (reminder1h.isAfter(moment())) {
        await db.collection('scheduled_emails').add({
          booking_id: bookingId,
          type: 'meeting_reminder_1h',
          scheduled_time: reminder1h.toDate(),
          student_email: studentEmail,
          professional_email: professionalEmail,
          student_name: studentName,
          professional_name: professionalName,
          appointment_date: appointmentDateTime.format('MMMM Do, YYYY'),
          appointment_time: appointmentDateTime.format('h:mm A'),
          meet_link: meetLink,
          status: 'pending',
          created_at: new Date(),
          flexible_scheduling: true // Flag for flexible processing
        });
      }
      
      console.log(`📧 Flexible meeting reminders scheduled for booking ${bookingId}`);
    }
  } catch (error) {
    console.error('Failed to create flexible scheduled emails:', error);
  }
};

module.exports = {
  processFlexibleScheduledEmails,
  sendFlexibleScheduledEmail,
  createFlexibleScheduledEmails,
  shouldSendEmailNow
};
