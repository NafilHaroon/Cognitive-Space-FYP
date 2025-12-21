# 📧 Email & Notification System Guide

## Overview
The Cognitive Space platform includes a comprehensive email notification system built with Nodemailer and Gmail SMTP. This system handles all user communications including appointment confirmations, course purchases, payment receipts, and professional verification status updates.

## 🚀 Features

### Email Types Supported
- **Appointment Confirmations**: Detailed session details with Google Meet links
- **Course Purchase Confirmations**: Course details and access instructions
- **Payment Receipts**: Detailed transaction records with platform fee breakdown
- **Professional Verification Status**: Approval/rejection notifications with next steps
- **Welcome Emails**: Personalized onboarding for new users
- **Booking Notifications**: General booking updates and reminders

### Design Features
- **Responsive HTML Templates**: Mobile-friendly email design
- **Branded Styling**: Consistent Cognitive Space branding
- **Action Buttons**: Direct links to relevant dashboard sections
- **Professional Layout**: Clean, modern email design

## ⚙️ Configuration

### Environment Variables Required
```bash
# Gmail SMTP Configuration
EMAIL_USER=your-gmail-address@gmail.com
EMAIL_PASS=your-gmail-app-password

# Frontend URL (for email links)
FRONTEND_URL=http://localhost:3000
```

### Gmail App Password Setup
1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account Settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
3. Use the generated password as `EMAIL_PASS`

## 📧 Email Functions

### Core Email Functions
```javascript
// Appointment confirmation
await sendAppointmentConfirmation(studentEmail, professionalEmail, {
  date: '2024-01-15',
  time: '2:00 PM',
  meetLink: 'https://meet.google.com/abc-defg-hij',
  courseTitle: 'Advanced Psychology',
  duration: 60
});

// Course purchase confirmation
await sendCoursePurchaseConfirmation(studentEmail, {
  title: 'Cognitive Psychology Fundamentals',
  price: 49.99,
  purchaseDate: 'January 15, 2024',
  type: 'pdf',
  authorName: 'Dr. Sarah Johnson'
});

// Payment receipt
await sendPaymentReceipt(userEmail, {
  type: 'appointment_booking',
  itemName: '1-on-1 Session with Dr. Johnson',
  amount: 75.00,
  date: 'January 15, 2024 at 2:00 PM',
  transactionId: 'pi_1234567890',
  platformFee: 7.50,
  professionalName: 'Dr. Sarah Johnson'
});

// Professional verification status
await sendVerificationStatus(professionalEmail, true); // Approved
await sendVerificationStatus(professionalEmail, false, 'Additional documentation required'); // Rejected

// Welcome email
await sendWelcomeEmail(userEmail, {
  firstName: 'John',
  role: 'student'
});
```

## 🧪 Testing

### Test Email Function
Administrators can test the email system using the admin API:

```bash
POST /admin/test-email
Content-Type: application/json

{
  "testEmail": "test@example.com"
}
```

### Manual Testing
```javascript
const { testEmail } = require('./utils/email');

// Test email functionality
try {
  await testEmail('your-test-email@gmail.com');
  console.log('Test email sent successfully');
} catch (error) {
  console.error('Test email failed:', error);
}
```

## 🔧 Customization

### Email Template Structure
All emails use the `createEmailTemplate` wrapper function:

```javascript
const content = `
  <h2>Your Custom Content</h2>
  <p>Custom HTML content here</p>
`;

const emailHtml = createEmailTemplate('Email Title', content, {
  url: 'https://example.com/action',
  text: 'Action Button Text'
});
```

### Template Features
- **Header**: Gradient background with platform name
- **Content Area**: Customizable HTML content
- **Action Button**: Optional call-to-action button
- **Footer**: Copyright and legal information

### Styling Classes
- **Color Scheme**: Blue gradient theme (#667eea to #764ba2)
- **Typography**: Segoe UI font family
- **Spacing**: Consistent padding and margins
- **Responsive**: Mobile-first design approach

## 📱 Email Templates

### Appointment Confirmation
- Session details (date, time, duration)
- Google Meet link
- Important reminders
- Professional information

### Course Purchase
- Course details and pricing
- Author information
- Access instructions
- AI assistant information (for PDF courses)

### Payment Receipt
- Transaction details
- Platform fee breakdown
- Professional information
- Payment summary

### Verification Status
- Approval/rejection status
- Next steps guidance
- Professional dashboard access

## 🚨 Error Handling

### Email Failure Handling
```javascript
try {
  await sendEmailFunction(userEmail, data);
} catch (error) {
  console.error('Email failed:', error);
  // Don't fail the main operation if email fails
  // Log error for monitoring
}
```

### Common Issues
1. **Gmail Authentication**: Ensure app password is correct
2. **Rate Limiting**: Gmail has daily sending limits
3. **Spam Filters**: Use proper authentication and content
4. **Network Issues**: Handle connection timeouts gracefully

## 📊 Monitoring

### Email Delivery Tracking
- All emails log message IDs for tracking
- Failed emails are logged with error details
- Success/failure rates can be monitored

### Log Examples
```javascript
console.log('Appointment confirmation email sent:', result.messageId);
console.error('Error sending course purchase email:', error);
```

## 🔒 Security Considerations

### Email Security
- Use Gmail App Passwords (not regular passwords)
- Implement rate limiting for email sending
- Validate email addresses before sending
- Monitor for suspicious email patterns

### Data Privacy
- Only send necessary information in emails
- Avoid sensitive data in email content
- Use secure links for dashboard access
- Implement unsubscribe mechanisms if needed

## 📈 Performance Optimization

### Email Sending Best Practices
- Send emails asynchronously when possible
- Batch email operations when appropriate
- Use email templates to reduce processing time
- Implement retry logic for failed emails

### Template Optimization
- Minimize HTML complexity
- Use inline CSS for better email client compatibility
- Optimize images and media content
- Test across different email clients

## 🆘 Troubleshooting

### Common Problems
1. **Emails not sending**: Check Gmail credentials and app password
2. **Template rendering issues**: Verify HTML syntax and CSS compatibility
3. **Delivery delays**: Check Gmail sending limits and network connectivity
4. **Spam folder placement**: Ensure proper authentication and content

### Debug Steps
1. Check environment variables are set correctly
2. Verify Gmail app password is valid
3. Test with simple email content first
4. Monitor console logs for error messages
5. Check Gmail account for sending restrictions

## 📚 Additional Resources

### Nodemailer Documentation
- [Nodemailer Official Docs](https://nodemailer.com/)
- [Gmail SMTP Configuration](https://nodemailer.com/smtp/gmail/)
- [Email Template Best Practices](https://nodemailer.com/message/)

### Email Testing Tools
- [Mailtrap](https://mailtrap.io/) - Safe email testing
- [Email on Acid](https://www.emailonacid.com/) - Email client testing
- [Litmus](https://www.litmus.com/) - Email testing and analytics

---

**Note**: This email system is designed to be reliable and user-friendly. Always test email functionality in development before deploying to production.
