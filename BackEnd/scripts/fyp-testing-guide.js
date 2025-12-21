/**
 * FYP Testing Guide for Flexible Email Scheduling
 * 
 * This script demonstrates how to test the flexible email system
 * for your FYP scenario: Book at 1:30 PM for 3 PM, start backend at 2:50 PM
 */

const { db } = require('../config/firebase');
const moment = require('moment');

// Test scenario: Book appointment for 3 PM, start backend at 2:50 PM
const testFYPScenario = async () => {
  console.log('🧪 FYP Testing Scenario: Flexible Email Scheduling');
  console.log('================================================');
  
  // Simulate booking at 1:30 PM for 3:00 PM
  const bookingTime = moment().add(1, 'hour').add(30, 'minutes'); // 1:30 PM
  const appointmentTime = moment().add(3, 'hours'); // 3:00 PM
  
  console.log(`📅 Booking Time: ${bookingTime.format('h:mm A')}`);
  console.log(`⏰ Appointment Time: ${appointmentTime.format('h:mm A')}`);
  console.log(`🚀 Backend Start Time: ${moment().add(2, 'hours').add(50, 'minutes').format('h:mm A')} (2:50 PM)`);
  
  // Calculate when emails should be sent
  const reminder24h = appointmentTime.clone().subtract(24, 'hours');
  const reminder1h = appointmentTime.clone().subtract(1, 'hour');
  
  console.log('\n📧 Email Schedule:');
  console.log(`24h Reminder: ${reminder24h.format('MMMM Do, h:mm A')}`);
  console.log(`1h Reminder: ${reminder1h.format('MMMM Do, h:mm A')}`);
  
  // Check if emails would be sent with flexible scheduling
  const now = moment();
  const backendStartTime = moment().add(2, 'hours').add(50, 'minutes');
  
  console.log('\n🔄 Flexible Scheduling Analysis:');
  
  if (now.isBefore(reminder24h)) {
    console.log('✅ 24h reminder: Will be sent on time');
  } else if (now.isBetween(reminder24h, reminder24h.clone().add(2, 'hours'))) {
    console.log('✅ 24h reminder: Will be sent with flexible timing (up to 2h late)');
  } else {
    console.log('❌ 24h reminder: Too late to send');
  }
  
  if (now.isBefore(reminder1h)) {
    console.log('✅ 1h reminder: Will be sent on time');
  } else if (now.isBetween(reminder1h, reminder1h.clone().add(30, 'minutes'))) {
    console.log('✅ 1h reminder: Will be sent with flexible timing (up to 30min late)');
  } else if (now.isBetween(reminder1h, appointmentTime.clone().subtract(30, 'minutes'))) {
    console.log('🚀 1h reminder: Late start detected - will be sent immediately');
  } else {
    console.log('❌ 1h reminder: Too late to send');
  }
  
  console.log('\n📋 Testing Steps:');
  console.log('1. Start backend and frontend at 1:00 PM');
  console.log('2. Book appointment for 3:00 PM at 1:30 PM');
  console.log('3. Complete payment - emails scheduled');
  console.log('4. Stop backend at 2:00 PM');
  console.log('5. Start backend again at 2:50 PM');
  console.log('6. Check logs for flexible email processing');
  console.log('7. Verify emails are sent despite late start');
  
  return {
    bookingTime: bookingTime.format(),
    appointmentTime: appointmentTime.format(),
    reminder24h: reminder24h.format(),
    reminder1h: reminder1h.format(),
    flexibleWindow24h: '2 hours',
    flexibleWindow1h: '30 minutes'
  };
};

// Create a test booking for FYP testing
const createTestBooking = async () => {
  try {
    console.log('\n🧪 Creating test booking for FYP scenario...');
    
    const testBookingData = {
      student_id: 'test-student-id',
      professional_id: 'test-professional-id',
      date: moment().add(1, 'day').format('YYYY-MM-DD'),
      time: '15:00', // 3:00 PM
      duration: 60,
      price: 50.00,
      status: 'pending',
      payment_status: 'paid',
      meeting_link: 'https://meet.google.com/test-meet-link',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Note: This would normally be added to the bookings collection
    // For testing, we'll just log the structure
    console.log('📝 Test booking data structure:');
    console.log(JSON.stringify(testBookingData, null, 2));
    
    return testBookingData;
  } catch (error) {
    console.error('❌ Error creating test booking:', error);
  }
};

// Manual trigger for testing flexible email processing
const triggerFlexibleEmailTest = async () => {
  try {
    console.log('\n🚀 Triggering flexible email processing test...');
    
    // Import the flexible scheduler
    const { processFlexibleScheduledEmails } = require('../services/flexibleEmailScheduler');
    
    // Process emails
    await processFlexibleScheduledEmails();
    
    console.log('✅ Flexible email processing test completed');
  } catch (error) {
    console.error('❌ Error in flexible email test:', error);
  }
};

// Export functions for manual testing
module.exports = {
  testFYPScenario,
  createTestBooking,
  triggerFlexibleEmailTest
};

// Run test if called directly
if (require.main === module) {
  testFYPScenario().then(() => {
    console.log('\n✅ FYP testing scenario completed');
  }).catch(console.error);
}
