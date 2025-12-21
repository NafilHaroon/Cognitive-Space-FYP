const nodemailer = require('nodemailer');
require('dotenv').config();

// Create transporter for Gmail
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Enhanced email template wrapper
const createEmailTemplate = (title, content, actionButton = null) => {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f4;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 300;">Cognitive Space</h1>
          <p style="color: #ffffff; margin: 10px 0 0 0; opacity: 0.9;">${title}</p>
        </div>
        
        <!-- Content -->
        <div style="padding: 40px 30px;">
          ${content}
          
          ${actionButton ? `
            <div style="text-align: center; margin: 30px 0;">
              <a href="${actionButton.url}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; font-weight: 500;">
                ${actionButton.text}
              </a>
            </div>
          ` : ''}
        </div>
        
        <!-- Footer -->
        <div style="background-color: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #e9ecef;">
          <p style="margin: 0; color: #6c757d; font-size: 14px;">
            © 2024 Cognitive Space. All rights reserved.
          </p>
          <p style="margin: 5px 0 0 0; color: #6c757d; font-size: 12px;">
            This email was sent to you as part of your Cognitive Space account.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Send appointment confirmation email
const sendAppointmentConfirmation = async (studentEmail, professionalEmail, appointmentData) => {
  try {
    const { date, time, meetLink, courseTitle, duration = 60 } = appointmentData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Appointment Confirmation</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Your appointment has been successfully scheduled! We're excited to help you on your learning journey.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #667eea;">
        <h3 style="color: #2c3e50; margin-top: 0;">Appointment Details</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Date:</strong> ${date}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Time:</strong> ${time}</p>
          </div>
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Duration:</strong> ${duration} minutes</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Course:</strong> ${courseTitle || 'General Session'}</p>
          </div>
        </div>
        
        <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; border: 1px solid #bbdefb;">
          <p style="margin: 0; color: #1976d2;">
            <strong>Google Meet Link:</strong> 
            <a href="${meetLink}" target="_blank" style="color: #1976d2; text-decoration: underline;">${meetLink}</a>
          </p>
        </div>
      </div>
      
      <div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #856404;">Important Reminders</h4>
        <ul style="margin: 0; padding-left: 20px; color: #856404;">
          <li>Please join the meeting 5 minutes before the scheduled time</li>
          <li>Ensure you have a stable internet connection</li>
          <li>Test your microphone and camera beforehand</li>
          <li>If you need to reschedule, contact us at least 24 hours in advance</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We look forward to our session! If you have any questions, please don't hesitate to reach out.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: [studentEmail, professionalEmail],
      subject: 'Appointment Confirmation - Cognitive Space',
      html: createEmailTemplate('Appointment Confirmation', content, {
        url: meetLink,
        text: 'Join Meeting'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Appointment confirmation email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending appointment confirmation email:', error);
    throw error;
  }
};

// Send course purchase confirmation
const sendCoursePurchaseConfirmation = async (studentEmail, courseData) => {
  try {
    const { title, price, purchaseDate, type, authorName } = courseData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Course Purchase Confirmation</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Thank you for your purchase! You're now ready to start your learning journey with this comprehensive course.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #28a745;">
        <h3 style="color: #2c3e50; margin-top: 0;">Course Details</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Course Title:</strong> ${title}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Author:</strong> ${authorName || 'Professional Instructor'}</p>
          </div>
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Price:</strong> $${price}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Purchase Date:</strong> ${purchaseDate}</p>
          </div>
        </div>
        
        <div style="background-color: #d4edda; padding: 15px; border-radius: 8px; border: 1px solid #c3e6cb; margin-top: 20px;">
          <p style="margin: 0; color: #155724;">
            <strong>Course Type:</strong> ${type === 'pdf' ? 'PDF Course with AI Assistant' : 'Video Course'}
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">What's Next?</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Access your course content immediately from your dashboard</li>
          ${type === 'pdf' ? '<li>Use the AI-powered chatbot for personalized assistance</li>' : ''}
          <li>Track your progress and learning achievements</li>
          <li>Connect with other learners in the community</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        Happy learning! We're excited to see your progress and achievements.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: studentEmail,
      subject: 'Course Purchase Confirmation - Cognitive Space',
      html: createEmailTemplate('Course Purchase Confirmation', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/student/dashboard`,
        text: 'Access My Courses'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Course purchase confirmation email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending course purchase confirmation email:', error);
    throw error;
  }
};

// Send payment receipt
const sendPaymentReceipt = async (userEmail, paymentData) => {
  try {
    const { type, itemName, amount, date, transactionId, platformFee = 0, professionalName } = paymentData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Payment Receipt</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Thank you for your payment! Here's your detailed receipt for your records.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #17a2b8;">
        <h3 style="color: #2c3e50; margin-top: 0;">Transaction Details</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Item:</strong> ${itemName}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Type:</strong> ${type.replace('_', ' ').toUpperCase()}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Date:</strong> ${date}</p>
          </div>
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Amount Paid:</strong> $${amount}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Platform Fee:</strong> $${platformFee}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Transaction ID:</strong> ${transactionId}</p>
          </div>
        </div>
        
        ${professionalName ? `
          <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border: 1px solid #ffeaa7;">
            <p style="margin: 0; color: #856404;">
              <strong>Professional:</strong> ${professionalName}
            </p>
          </div>
        ` : ''}
      </div>
      
      <div style="background-color: #d1ecf1; padding: 20px; border-radius: 8px; border: 1px solid #bee5eb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #0c5460;">Payment Summary</h4>
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 15px 0;">
          <span style="color: #0c5460;">Subtotal:</span>
          <span style="color: #0c5460; font-weight: bold;">$${(amount - platformFee).toFixed(2)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 15px 0;">
          <span style="color: #0c5460;">Platform Fee:</span>
          <span style="color: #0c5460; font-weight: bold;">$${platformFee}</span>
        </div>
        <hr style="border: none; border-top: 1px solid #bee5eb; margin: 15px 0;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 15px 0;">
          <span style="color: #0c5460; font-weight: bold;">Total:</span>
          <span style="color: #0c5460; font-weight: bold; font-size: 18px;">$${amount}</span>
        </div>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        Your payment has been processed successfully. You can view your purchase history in your dashboard.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: `Payment Receipt - ${itemName} - Cognitive Space`,
      html: createEmailTemplate('Payment Receipt', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/student/dashboard`,
        text: 'View Dashboard'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Payment receipt email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending payment receipt email:', error);
    throw error;
  }
};

// Send professional verification status
const sendVerificationStatus = async (professionalEmail, isApproved, reason = '') => {
  try {
    const subject = isApproved ? 'Professional Verification Approved' : 'Professional Verification Update';
    const statusText = isApproved ? 'approved' : 'requires additional review';
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">
        Professional Verification ${isApproved ? 'Approved' : 'Update'}
      </h2>
      
      <div style="background-color: ${isApproved ? '#d4edda' : '#f8d7da'}; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid ${isApproved ? '#28a745' : '#dc3545'};">
        <h3 style="color: ${isApproved ? '#155724' : '#721c24'}; margin-top: 0;">
          Status: ${statusText.charAt(0).toUpperCase() + statusText.slice(1)}
        </h3>
        ${!isApproved && reason ? `
          <p style="color: #721c24; margin-bottom: 0;">
            <strong>Reason:</strong> ${reason}
          </p>
        ` : ''}
      </div>
      
      ${isApproved ? `
        <div style="background-color: #d1ecf1; padding: 20px; border-radius: 8px; border: 1px solid #bee5eb; margin: 20px 0;">
          <h4 style="margin-top: 0; color: #0c5460;">Congratulations! 🎉</h4>
          <p style="color: #0c5460; margin-bottom: 0;">
            You can now upload courses, accept appointments, and start helping students on their learning journey.
          </p>
        </div>
        
        <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
          <h4 style="margin-top: 0; color: #1976d2;">Next Steps</h4>
          <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
            <li>Complete your professional profile</li>
            <li>Upload your first course</li>
            <li>Set your availability for appointments</li>
            <li>Start connecting with students</li>
          </ul>
        </div>
      ` : `
        <div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin: 20px 0;">
          <h4 style="margin-top: 0; color: #856404;">What's Next?</h4>
          <p style="color: #856404; margin-bottom: 0;">
            Please review the feedback provided and resubmit your application with the necessary improvements.
          </p>
        </div>
      `}
      
      <p style="color: #555; line-height: 1.6;">
        If you have any questions about your verification status, please don't hesitate to contact our support team.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: professionalEmail,
      subject: `${subject} - Cognitive Space`,
      html: createEmailTemplate(subject, content, isApproved ? {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/professional/dashboard`,
        text: 'Access Dashboard'
      } : null)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Verification status email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending verification status email:', error);
    throw error;
  }
};

// Send welcome email for new users
const sendWelcomeEmail = async (userData) => {
  try {
    const { firstName, role, email } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Welcome to Cognitive Space! 🚀</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName || 'there'}! We're thrilled to have you join our learning community. 
        You're now part of a platform that connects passionate learners with expert professionals.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #667eea;">
        <h3 style="color: #2c3e50; margin-top: 0;">Getting Started</h3>
        ${role === 'student' ? `
          <ul style="margin: 0; padding-left: 20px; color: #555;">
            <li>Explore our course catalog</li>
            <li>Connect with verified professionals</li>
            <li>Book personalized learning sessions</li>
            <li>Track your learning progress</li>
          </ul>
        ` : role === 'professional' ? `
          <ul style="margin: 0; padding-left: 20px; color: #555;">
            <li>Complete your professional profile</li>
            <li>Upload your expertise as courses</li>
            <li>Set your availability for sessions</li>
            <li>Start helping students learn</li>
          </ul>
        ` : `
          <ul style="margin: 0; padding-left: 20px; color: #555;">
            <li>Access your admin dashboard</li>
            <li>Monitor platform performance</li>
            <li>Manage user verifications</li>
            <li>Oversee content quality</li>
          </ul>
        `}
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">Why Cognitive Space?</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>AI-powered learning assistance</li>
          <li>Personalized learning experiences</li>
          <li>Verified professional instructors</li>
          <li>Flexible learning formats</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We're here to support your learning journey every step of the way. 
        If you have any questions, our support team is always ready to help.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Cognitive Space!',
      html: createEmailTemplate('Welcome to Cognitive Space', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard`,
        text: 'Get Started'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending welcome email:', error);
    throw error;
  }
};

// Send a transcript of a purchase to the user
const sendPurchaseTranscript = async (userEmail, purchaseDetails) => {
  try {
    const { type, itemName, amount, date, transactionId } = purchaseDetails;

    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Purchase Receipt</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Thank you for your purchase from Cognitive Space. Here are the details of your transaction for your records.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #17a2b8;">
        <h3 style="color: #2c3e50; margin-top: 0;">Transaction Details</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Item:</strong> ${itemName}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Type:</strong> ${type.replace('_', ' ').toUpperCase()}</p>
          </div>
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Amount Paid:</strong> $${amount}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Date:</strong> ${date}</p>
          </div>
        </div>
        
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border: 1px solid #ffeaa7; margin-top: 20px;">
          <p style="margin: 0; color: #856404;">
            <strong>Transaction ID:</strong> ${transactionId}
          </p>
        </div>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        You can view your purchased courses and appointments in your dashboard. 
        Happy learning!
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: `Your Cognitive Space Purchase Receipt - ${itemName}`,
      html: createEmailTemplate('Purchase Receipt', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/student/dashboard`,
        text: 'View Dashboard'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`Purchase transcript for ${type} sent to ${userEmail}:`, result.messageId);
    return result;
  } catch (error) {
    console.error(`Error sending purchase transcript to ${userEmail}:`, error);
    throw error;
  }
};

// Send booking notification
const sendBookingNotification = async (recipientEmail, subject, bookingData) => {
  try {
    const { professionalName, studentName, date, time, bookingId, meetLink, customContent } = bookingData;
    
    // Use custom content if provided, otherwise use default
    const content = customContent || `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">${subject}</h2>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #667eea;">
        <h3 style="color: #2c3e50; margin-top: 0;">Appointment Details</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px;">
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Date:</strong> ${date}</p>
            <p style="margin: 5px 0;"><strong style="color: #555;">Time:</strong> ${time}</p>
          </div>
          <div>
            <p style="margin: 5px 0;"><strong style="color: #555;">Booking ID:</strong> ${bookingId}</p>
            ${professionalName ? `<p style="margin: 5px 0;"><strong style="color: #555;">Professional:</strong> ${professionalName}</p>` : ''}
            ${studentName ? `<p style="margin: 5px 0;"><strong style="color: #555;">Student:</strong> ${studentName}</p>` : ''}
          </div>
        </div>
        
        ${meetLink ? `
          <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; border: 1px solid #bbdefb;">
            <p style="margin: 0; color: #1976d2;">
              <strong>Meeting Link:</strong> 
              <a href="${meetLink}" target="_blank" style="color: #1976d2; text-decoration: underline;">${meetLink}</a>
            </p>
          </div>
        ` : ''}
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        Please log in to your dashboard to manage this appointment and view additional details.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `${subject} - Cognitive Space`,
      html: createEmailTemplate(subject, content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard`,
        text: 'View Dashboard'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`Booking notification sent to ${recipientEmail}:`, result.messageId);
    return result;
  } catch (error) {
    console.error(`Error sending booking notification to ${recipientEmail}:`, error);
    throw error;
  }
};

// Test email functionality
const testEmail = async (testEmail) => {
  try {
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Email System Test</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        This is a test email to verify that the Cognitive Space email system is working correctly.
      </p>
      
      <div style="background-color: #d4edda; padding: 20px; border-radius: 8px; border: 1px solid #c3e6cb;">
        <p style="margin: 0; color: #155724;">
          <strong>Status:</strong> Email system is operational ✅
        </p>
        <p style="margin: 10px 0 0 0; color: #155724;">
          <strong>Timestamp:</strong> ${new Date().toLocaleString()}
        </p>
      </div>
      
      <p style="color: #555; line-height: 1.6; margin-top: 20px;">
        If you received this email, the email system is working properly and ready to send notifications to users.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: testEmail,
      subject: 'Cognitive Space Email System Test',
      html: createEmailTemplate('Email System Test', content)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Test email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending test email:', error);
    throw error;
  }
};

// Send student registration confirmation
const sendStudentRegistrationConfirmation = async (userData) => {
  try {
    const { firstName, lastName, email } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Welcome to Cognitive Space! 🎉</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName}! Thank you for joining Cognitive Space as a student. 
        You're now part of a community dedicated to personalized learning and growth.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #28a745;">
        <h3 style="color: #2c3e50; margin-top: 0;">Your Account is Ready!</h3>
        <p style="color: #555; margin-bottom: 15px;">
          Your student account has been successfully created and is ready to use.
        </p>
        <div style="background-color: #d4edda; padding: 15px; border-radius: 8px; border: 1px solid #c3e6cb;">
          <p style="margin: 0; color: #155724;">
            <strong>Account Status:</strong> Active ✅
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">What You Can Do Now</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Browse our extensive course catalog</li>
          <li>Connect with verified professional instructors</li>
          <li>Book personalized learning sessions</li>
          <li>Track your learning progress and achievements</li>
          <li>Access AI-powered learning assistance</li>
        </ul>
      </div>
      
      <div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #856404;">Getting Started Tips</h4>
        <ul style="margin: 0; padding-left: 20px; color: #856404;">
          <li>Complete your profile to get personalized recommendations</li>
          <li>Explore different course categories to find your interests</li>
          <li>Book a session with a professional to discuss your learning goals</li>
          <li>Use the AI assistant for instant help with course content</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We're excited to be part of your learning journey! If you have any questions, 
        our support team is here to help you succeed.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Cognitive Space - Your Learning Journey Starts Now!',
      html: createEmailTemplate('Welcome to Cognitive Space', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/student/dashboard`,
        text: 'Start Learning'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Student registration confirmation email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending student registration confirmation email:', error);
    throw error;
  }
};

// Send professional registration confirmation with certification uploaded
const sendProfessionalRegistrationWithCertification = async (userData) => {
  try {
    const { firstName, lastName, email, professional } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Welcome to Cognitive Space! 🎓</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName}! Thank you for joining Cognitive Space as a professional. 
        We're excited to have you share your expertise with our learning community.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #ffc107;">
        <h3 style="color: #2c3e50; margin-top: 0;">Your Application Has Been Submitted for Review</h3>
        <p style="color: #555; margin-bottom: 15px;">
          Your professional account has been created and your certification has been submitted for review by our administration team.
        </p>
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border: 1px solid #ffeaa7;">
          <p style="margin: 0; color: #856404;">
            <strong>Status:</strong> Application Submitted for Review ⏳
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">What Happens Next?</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Our administration team will review your professional credentials</li>
          <li>Your uploaded certification will be verified</li>
          <li>You'll receive an email notification once verification is complete</li>
          <li>Once approved, you can start creating courses and accepting students</li>
        </ul>
      </div>
      
      <div style="background-color: #d1ecf1; padding: 20px; border-radius: 8px; border: 1px solid #bee5eb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #0c5460;">While You Wait</h4>
        <ul style="margin: 0; padding-left: 20px; color: #0c5460;">
          <li>Complete your professional profile with additional details</li>
          <li>Explore the platform to understand how it works</li>
          <li>Prepare course materials for when you're approved</li>
          <li>Review our professional guidelines and best practices</li>
        </ul>
      </div>
      
      <div style="background-color: #f8d7da; padding: 20px; border-radius: 8px; border: 1px solid #f5c6cb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #721c24;">Important Note</h4>
        <p style="margin: 0; color: #721c24;">
          You won't be able to access professional features (create courses, accept bookings) 
          until your account is verified. This typically takes 1-3 business days.
        </p>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We appreciate your patience during the verification process. If you have any questions, 
        please don't hesitate to contact our support team.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Cognitive Space - Application Submitted for Review',
      html: createEmailTemplate('Application Submitted for Review', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/professional/waiting`,
        text: 'Check Status'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Professional registration with certification email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending professional registration with certification email:', error);
    throw error;
  }
};

// Send professional registration confirmation without certification
const sendProfessionalRegistrationWithoutCertification = async (userData) => {
  try {
    const { firstName, lastName, email, professional } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Welcome to Cognitive Space! 🎓</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName}! Thank you for joining Cognitive Space as a professional. 
        We're excited to have you share your expertise with our learning community.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #ffc107;">
        <h3 style="color: #2c3e50; margin-top: 0;">Account Created Successfully</h3>
        <p style="color: #555; margin-bottom: 15px;">
          Your professional account has been created successfully. However, you will be unable to upload courses and set availability until your verification application is submitted.
        </p>
        <div style="background-color: #fff3cd; padding: 15px; border-radius: 8px; border: 1px solid #ffeaa7;">
          <p style="margin: 0; color: #856404;">
            <strong>Status:</strong> Account Created - Verification Required ⚠️
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">To Submit Your Verification Application</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Upload your professional certification PDF from the professional profile page</li>
          <li>Ensure your certification is clear and valid</li>
          <li>Complete your professional profile with all required information</li>
          <li>Our admin team will review your application once submitted</li>
        </ul>
      </div>
      
      <div style="background-color: #d1ecf1; padding: 20px; border-radius: 8px; border: 1px solid #bee5eb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #0c5460;">What You Can Do Now</h4>
        <ul style="margin: 0; padding-left: 20px; color: #0c5460;">
          <li>Complete your professional profile with additional details</li>
          <li>Upload your professional certification document</li>
          <li>Explore the platform to understand how it works</li>
          <li>Prepare course materials for when you're approved</li>
        </ul>
      </div>
      
      <div style="background-color: #f8d7da; padding: 20px; border-radius: 8px; border: 1px solid #f5c6cb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #721c24;">Restricted Features</h4>
        <p style="margin: 0; color: #721c24;">
          Until your verification application is submitted and approved, you cannot:
        </p>
        <ul style="margin: 10px 0 0 20px; color: #721c24;">
          <li>Upload courses for selling</li>
          <li>Set availability for Google Meet sessions</li>
          <li>Accept bookings from students</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We're here to help you get started! If you have any questions about the verification process, 
        please don't hesitate to contact our support team.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Welcome to Cognitive Space - Verification Required',
      html: createEmailTemplate('Verification Required', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/professional/profile/edit`,
        text: 'Upload Certification'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Professional registration without certification email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending professional registration without certification email:', error);
    throw error;
  }
};

// Send professional verification approval email
const sendProfessionalApprovalEmail = async (userData) => {
  try {
    const { firstName, lastName, email } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Congratulations! Your Account is Verified! 🎉</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName}! Great news - your professional account has been verified and approved. 
        You can now start sharing your expertise with students on Cognitive Space.
      </p>
      
      <div style="background-color: #d4edda; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #28a745;">
        <h3 style="color: #2c3e50; margin-top: 0;">Verification Complete! ✅</h3>
        <p style="color: #555; margin-bottom: 15px;">
          Your professional credentials have been verified and your account is now fully active.
        </p>
        <div style="background-color: #c3e6cb; padding: 15px; border-radius: 8px; border: 1px solid #b8dacc;">
          <p style="margin: 0; color: #155724;">
            <strong>Account Status:</strong> Verified Professional ✅
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">What You Can Do Now</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Create and upload courses to share your knowledge</li>
          <li>Set your availability for one-on-one sessions</li>
          <li>Accept bookings from students</li>
          <li>Build your professional reputation through reviews</li>
          <li>Earn money by helping students learn</li>
        </ul>
      </div>
      
      <div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #856404;">Getting Started as a Professional</h4>
        <ul style="margin: 0; padding-left: 20px; color: #856404;">
          <li>Complete your professional profile with all details</li>
          <li>Upload your first course to showcase your expertise</li>
          <li>Set your hourly rate and availability schedule</li>
          <li>Respond to student inquiries and booking requests</li>
          <li>Use our tools to track your earnings and performance</li>
        </ul>
      </div>
      
      <div style="background-color: #d1ecf1; padding: 20px; border-radius: 8px; border: 1px solid #bee5eb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #0c5460;">Pro Tips for Success</h4>
        <ul style="margin: 0; padding-left: 20px; color: #0c5460;">
          <li>Create engaging course descriptions and previews</li>
          <li>Be responsive to student messages and questions</li>
          <li>Maintain high-quality content and teaching standards</li>
          <li>Encourage students to leave reviews after sessions</li>
          <li>Stay updated with platform features and best practices</li>
        </ul>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        Welcome to the Cognitive Space professional community! We're excited to see the impact 
        you'll make on students' learning journeys.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Congratulations! Your Professional Account is Verified - Cognitive Space',
      html: createEmailTemplate('Professional Account Verified', content, {
        url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/professional/dashboard`,
        text: 'Access Dashboard'
      })
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Professional approval email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending professional approval email:', error);
    throw error;
  }
};

// Send professional verification rejection email
const sendProfessionalRejectionEmail = async (userData, rejectionReason) => {
  try {
    const { firstName, lastName, email } = userData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">Professional Application Update</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        Hi ${firstName}, thank you for your interest in joining Cognitive Space as a professional. 
        After reviewing your application, we need to provide you with some feedback.
      </p>
      
      <div style="background-color: #f8d7da; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #dc3545;">
        <h3 style="color: #2c3e50; margin-top: 0;">Application Status Update</h3>
        <p style="color: #555; margin-bottom: 15px;">
          Unfortunately, we cannot approve your professional application at this time.
        </p>
        <div style="background-color: #f5c6cb; padding: 15px; border-radius: 8px; border: 1px solid #f1b0b7;">
          <p style="margin: 0; color: #721c24;">
            <strong>Status:</strong> Not Approved ❌
          </p>
        </div>
      </div>
      
      <div style="background-color: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #856404;">Reason for Rejection</h4>
        <p style="margin: 0; color: #856404; font-style: italic;">
          "${rejectionReason}"
        </p>
      </div>
      
      <div style="background-color: #f8d7da; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #dc3545;">
        <h3 style="color: #721c24; margin-top: 0;">⚠️ Important Notice</h3>
        <p style="color: #721c24; margin-bottom: 15px; font-weight: 500;">
          Due to uncertainty in the authenticity of your uploaded certification, your application has been rejected.
        </p>
        <div style="background-color: #f5c6cb; padding: 15px; border-radius: 8px; border: 1px solid #f1b0b7;">
          <p style="margin: 0; color: #721c24; font-weight: bold;">
            Your email address (${email}) cannot be used for future registrations on this platform.
          </p>
        </div>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">What This Means</h4>
        <ul style="margin: 0; padding-left: 20px; color: #1976d2;">
          <li>Your professional account has been permanently deleted</li>
          <li>All your data has been removed from our system</li>
          <li>Your certification file has been deleted</li>
          <li>This email address is now blocked from future registrations</li>
          <li>You cannot reapply using this email address</li>
        </ul>
      </div>
      
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #6c757d;">Contact Information</h4>
        <p style="margin: 0; color: #6c757d;">
          If you believe this decision was made in error, please contact our support team immediately. 
          However, please note that this email address will remain blocked from our platform.
        </p>
      </div>
      
      <p style="color: #555; line-height: 1.6;">
        We appreciate your understanding and wish you the best in your professional endeavors.
      </p>
    `;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Professional Application Rejected - Cognitive Space',
      html: createEmailTemplate('Professional Application Rejected', content)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Professional rejection email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending professional rejection email:', error);
    throw error;
  }
};

// Send professional verification email to admin
const sendProfessionalVerificationEmail = async (professionalData) => {
  try {
    const { firstName, lastName, email, categories, bio } = professionalData;
    
    const content = `
      <h2 style="color: #2c3e50; margin-bottom: 20px;">New Professional Registration 🎓</h2>
      <p style="color: #555; line-height: 1.6; margin-bottom: 25px;">
        A new professional has registered and is waiting for verification.
      </p>
      
      <div style="background-color: #f8f9fa; padding: 25px; border-radius: 12px; margin: 25px 0; border-left: 4px solid #667eea;">
        <h3 style="color: #2c3e50; margin-top: 0;">Professional Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #555;">Name:</td>
            <td style="padding: 8px 0; color: #333;">${firstName} ${lastName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #555;">Email:</td>
            <td style="padding: 8px 0; color: #333;">${email}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #555;">Categories:</td>
            <td style="padding: 8px 0; color: #333;">${categories.join(', ')}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: bold; color: #555;">Bio:</td>
            <td style="padding: 8px 0; color: #333;">${bio}</td>
          </tr>
        </table>
      </div>
      
      <div style="background-color: #e3f2fd; padding: 20px; border-radius: 8px; border: 1px solid #bbdefb; margin: 20px 0;">
        <h4 style="margin-top: 0; color: #1976d2;">Action Required</h4>
        <p style="margin: 0; color: #1976d2;">
          Please review this professional's credentials and verify their account in the admin panel.
        </p>
      </div>
      
      <div style="text-align: center; margin-top: 30px;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/admin/verification" 
           style="background-color: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Review Professional
        </a>
      </div>
      
      <p style="color: #888; font-size: 12px; margin-top: 30px; text-align: center;">
        This is an automated notification from Cognitive Space.
      </p>
    `;

    const mailOptions = {
      from: `"Cognitive Space" <${process.env.EMAIL_USER}>`,
      to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
      subject: `New Professional Registration: ${firstName} ${lastName}`,
      html: createEmailTemplate(content)
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Professional verification email sent:', result.messageId);
    return result;
  } catch (error) {
    console.error('Error sending professional verification email:', error);
    throw error;
  }
};

// Send course purchase receipt to student
const sendCoursePurchaseReceiptToStudent = async ({ studentEmail, studentName, courseTitle, coursePrice, courseAuthor, transactionId, purchaseDate }) => {
  const content = `
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="background-color: #d4edda; border: 1px solid #c3e6cb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h2 style="color: #155724; margin: 0 0 10px 0;">🎉 Purchase Successful!</h2>
        <p style="color: #155724; margin: 0;">Your course has been added to your learning dashboard.</p>
      </div>
    </div>
    
    <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #333; margin: 0 0 15px 0;">Course Details</h3>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Course:</span>
        <span style="font-weight: 500;">${courseTitle}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Instructor:</span>
        <span style="font-weight: 500;">${courseAuthor}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Price:</span>
        <span style="font-weight: 500; color: #28a745;">$${coursePrice}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Transaction ID:</span>
        <span style="font-family: monospace; font-size: 12px;">${transactionId}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="color: #666;">Purchase Date:</span>
        <span style="font-weight: 500;">${purchaseDate}</span>
      </div>
    </div>
    
    <div style="background-color: #e3f2fd; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #1976d2; margin: 0 0 15px 0;">What's Next?</h3>
      <ul style="color: #1976d2; margin: 0; padding-left: 20px;">
        <li>Access your course from your learning dashboard</li>
        <li>Download course materials for offline viewing</li>
        <li>Use the AI chatbot for course-related questions (PDF courses)</li>
        <li>Track your learning progress</li>
      </ul>
    </div>
    
    <p style="color: #666; line-height: 1.6; margin: 0;">
      Thank you for choosing Cognitive Space for your learning journey. We're excited to support your educational goals!
    </p>
  `;

  const actionButton = {
    text: 'View My Courses',
    url: `${process.env.FRONTEND_URL}/student/bought-courses`
  };

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: studentEmail,
    subject: `Course Purchase Confirmation - ${courseTitle}`,
    html: createEmailTemplate('Course Purchase Confirmation', content, actionButton)
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Course purchase receipt sent to student: ${studentEmail}`);
  } catch (error) {
    console.error('Error sending course purchase receipt to student:', error);
    throw error;
  }
};

// Send course sale notification to professional
const sendCourseSaleNotificationToProfessional = async ({ professionalEmail, professionalName, courseTitle, coursePrice, studentName, transactionId, saleDate, professionalEarnings }) => {
  const content = `
    <div style="text-align: center; margin-bottom: 30px;">
      <div style="background-color: #d1ecf1; border: 1px solid #bee5eb; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
        <h2 style="color: #0c5460; margin: 0 0 10px 0;">💰 New Course Sale!</h2>
        <p style="color: #0c5460; margin: 0;">Congratulations! Your course has been purchased.</p>
      </div>
    </div>
    
    <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #333; margin: 0 0 15px 0;">Sale Details</h3>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Course:</span>
        <span style="font-weight: 500;">${courseTitle}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Student:</span>
        <span style="font-weight: 500;">${studentName}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Course Price:</span>
        <span style="font-weight: 500;">$${coursePrice}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Your Earnings (90%):</span>
        <span style="font-weight: 500; color: #28a745;">$${professionalEarnings}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Platform Fee (10%):</span>
        <span style="font-weight: 500; color: #6c757d;">$${(coursePrice * 0.1).toFixed(2)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
        <span style="color: #666;">Transaction ID:</span>
        <span style="font-family: monospace; font-size: 12px;">${transactionId}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span style="color: #666;">Sale Date:</span>
        <span style="font-weight: 500;">${saleDate}</span>
      </div>
    </div>
    
    <div style="background-color: #fff3cd; border-radius: 8px; padding: 20px; margin-bottom: 20px;">
      <h3 style="color: #856404; margin: 0 0 15px 0;">Earnings Information</h3>
      <p style="color: #856404; margin: 0 0 10px 0;">
        Your earnings have been automatically added to your professional wallet. You can withdraw your earnings at any time from your dashboard.
      </p>
      <p style="color: #856404; margin: 0;">
        <strong>Current Wallet Balance:</strong> Check your professional dashboard for the latest balance.
      </p>
    </div>
    
    <p style="color: #666; line-height: 1.6; margin: 0;">
      Thank you for contributing to the Cognitive Space learning community. Your expertise helps students achieve their educational goals!
    </p>
  `;

  const actionButton = {
    text: 'View My Earnings',
    url: `${process.env.FRONTEND_URL}/professional/earnings`
  };

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: professionalEmail,
    subject: `New Course Sale - ${courseTitle}`,
    html: createEmailTemplate('Course Sale Notification', content, actionButton)
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Course sale notification sent to professional: ${professionalEmail}`);
  } catch (error) {
    console.error('Error sending course sale notification to professional:', error);
    throw error;
  }
};

module.exports = {
  sendAppointmentConfirmation,
  sendCoursePurchaseConfirmation,
  sendPaymentReceipt,
  sendVerificationStatus,
  sendWelcomeEmail,
  sendProfessionalVerificationEmail,
  sendPurchaseTranscript,
  sendBookingNotification,
  testEmail,
  sendStudentRegistrationConfirmation,
  sendProfessionalRegistrationWithCertification,
  sendProfessionalRegistrationWithoutCertification,
  sendProfessionalApprovalEmail,
  sendProfessionalRejectionEmail,
  sendCoursePurchaseReceiptToStudent,
  sendCourseSaleNotificationToProfessional
};
