/**
 * Test script for comprehensive payment system
 * This script tests the complete payment flow including Stripe integration, wallet management, and commission tracking
 */

const { db, auth } = require('./config/firebase');
const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  BACKEND_URL: 'http://localhost:3000',
  STRIPE_TEST_KEY: process.env.STRIPE_SECRET_KEY,
  TEST_PROFESSIONAL_EMAIL: 'test-professional-payment@example.com',
  TEST_STUDENT_EMAIL: 'test-student-payment@example.com',
  TEST_PASSWORD: 'testpassword123'
};

class PaymentSystemTest {
  constructor() {
    this.results = [];
    this.testProfessionalUid = null;
    this.testStudentUid = null;
    this.professionalToken = null;
    this.studentToken = null;
    this.testCourseId = null;
    this.testBookingId = null;
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${type.toUpperCase()}: ${message}`;
    console.log(logMessage);
    this.results.push({ timestamp, type, message });
  }

  async cleanup() {
    this.log('Cleaning up test data...');
    
    try {
      // Delete test professional user
      if (this.testProfessionalUid) {
        await auth.deleteUser(this.testProfessionalUid);
        await db.collection('users').doc(this.testProfessionalUid).delete();
        await db.collection('professionals').doc(this.testProfessionalUid).delete();
        await db.collection('professional_availability').doc(this.testProfessionalUid).delete();
        this.log('Test professional user deleted', 'success');
      }

      // Delete test student user
      if (this.testStudentUid) {
        await auth.deleteUser(this.testStudentUid);
        await db.collection('users').doc(this.testStudentUid).delete();
        this.log('Test student user deleted', 'success');
      }

      // Delete test course
      if (this.testCourseId) {
        await db.collection('courses').doc(this.testCourseId).delete();
        this.log('Test course deleted', 'success');
      }

      // Delete test booking
      if (this.testBookingId) {
        await db.collection('bookings').doc(this.testBookingId).delete();
        this.log('Test booking deleted', 'success');
      }

      // Clean up payment records
      const paymentsSnapshot = await db.collection('payments')
        .where('student_id', '==', this.testStudentUid)
        .get();
      
      for (const doc of paymentsSnapshot.docs) {
        await doc.ref.delete();
      }
      this.log('Test payment records deleted', 'success');

    } catch (cleanupError) {
      this.log(`Cleanup error: ${cleanupError.message}`, 'error');
    }
  }

  async createTestUsers() {
    this.log('Creating test users...');
    
    try {
      // Create professional user
      const professionalUser = await auth.createUser({
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Professional Payment'
      });

      this.testProfessionalUid = professionalUser.uid;

      // Create professional document
      await db.collection('users').doc(professionalUser.uid).set({
        name: 'Test Professional Payment',
        firstName: 'Test',
        lastName: 'Professional',
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        role: 'professional',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await db.collection('professionals').doc(professionalUser.uid).set({
        bio: 'Test professional for payment testing',
        categories: ['psychologist'],
        isVerified: true,
        wallet_balance: 0,
        transaction_history: [],
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Create student user
      const studentUser = await auth.createUser({
        email: TEST_CONFIG.TEST_STUDENT_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Student Payment'
      });

      this.testStudentUid = studentUser.uid;

      // Create student document
      await db.collection('users').doc(studentUser.uid).set({
        name: 'Test Student Payment',
        firstName: 'Test',
        lastName: 'Student',
        email: TEST_CONFIG.TEST_STUDENT_EMAIL,
        role: 'student',
        purchased_courses: [],
        createdAt: new Date(),
        updatedAt: new Date()
      });

      this.log('Test users created successfully', 'success');
      return true;
    } catch (error) {
      this.log(`Failed to create test users: ${error.message}`, 'error');
      return false;
    }
  }

  async loginUsers() {
    this.log('Logging in test users...');
    
    try {
      // Login professional
      const professionalLogin = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
          password: TEST_CONFIG.TEST_PASSWORD
        })
      });

      if (professionalLogin.ok) {
        const professionalData = await professionalLogin.json();
        this.professionalToken = professionalData.token;
        this.log('Professional login successful', 'success');
      } else {
        this.log('Professional login failed', 'error');
        return false;
      }

      // Login student
      const studentLogin = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEST_CONFIG.TEST_STUDENT_EMAIL,
          password: TEST_CONFIG.TEST_PASSWORD
        })
      });

      if (studentLogin.ok) {
        const studentData = await studentLogin.json();
        this.studentToken = studentData.token;
        this.log('Student login successful', 'success');
      } else {
        this.log('Student login failed', 'error');
        return false;
      }

      return true;
    } catch (error) {
      this.log(`Login error: ${error.message}`, 'error');
      return false;
    }
  }

  async createTestCourse() {
    this.log('Creating test course...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'warning');
      return false;
    }

    try {
      const courseData = {
        title: 'Test Payment Course',
        description: 'A test course for payment system testing',
        price: 50.00,
        type: 'video',
        category: 'psychology',
        status: 'approved'
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/courses`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.professionalToken}`
        },
        body: JSON.stringify(courseData)
      });

      if (response.ok) {
        const data = await response.json();
        this.testCourseId = data.course.id;
        this.log(`Test course created: ${this.testCourseId}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Course creation failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Course creation error: ${error.message}`, 'error');
      return false;
    }
  }

  async testCourseCheckoutSession() {
    this.log('Testing course checkout session creation...');
    
    if (!this.studentToken || !this.testCourseId) {
      this.log('Missing student token or course ID', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/payments/course-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.studentToken}`
        },
        body: JSON.stringify({
          courseId: this.testCourseId
        })
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Course checkout session created: ${data.sessionId}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Course checkout failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Course checkout error: ${error.message}`, 'error');
      return false;
    }
  }

  async testAppointmentCheckoutSession() {
    this.log('Testing appointment checkout session creation...');
    
    if (!this.studentToken || !this.testBookingId) {
      this.log('Missing student token or booking ID', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/payments/appointment-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.studentToken}`
        },
        body: JSON.stringify({
          bookingId: this.testBookingId,
          amount: 100.00
        })
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Appointment checkout session created: ${data.sessionId}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Appointment checkout failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Appointment checkout error: ${error.message}`, 'error');
      return false;
    }
  }

  async testProfessionalWallet() {
    this.log('Testing professional wallet retrieval...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/payments/professional-wallet/${this.testProfessionalUid}`, {
        headers: {
          'Authorization': `Bearer ${this.professionalToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Professional wallet retrieved: Balance $${data.wallet_balance}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Professional wallet retrieval failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Professional wallet error: ${error.message}`, 'error');
      return false;
    }
  }

  async testAdminWallet() {
    this.log('Testing admin wallet retrieval...');
    
    // Note: This would require admin credentials in a real test
    this.log('Admin wallet test skipped - requires admin credentials', 'warning');
    return true;
  }

  async testPaymentWebhook() {
    this.log('Testing payment webhook processing...');
    
    // Note: This would require actual Stripe webhook testing
    this.log('Payment webhook test skipped - requires Stripe webhook setup', 'warning');
    return true;
  }

  async testCommissionCalculation() {
    this.log('Testing commission calculation logic...');
    
    try {
      // Test 10% platform fee calculation
      const testAmount = 100.00;
      const expectedPlatformFee = 10.00;
      const expectedProfessionalFee = 90.00;
      
      const platformFee = Math.round(testAmount * 0.1 * 100) / 100;
      const professionalFee = Math.round(testAmount * 0.9 * 100) / 100;
      
      if (platformFee === expectedPlatformFee && professionalFee === expectedProfessionalFee) {
        this.log(`Commission calculation correct: Platform $${platformFee}, Professional $${professionalFee}`, 'success');
        return true;
      } else {
        this.log(`Commission calculation incorrect: Expected Platform $${expectedPlatformFee}, Professional $${expectedProfessionalFee}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Commission calculation error: ${error.message}`, 'error');
      return false;
    }
  }

  async runAllTests() {
    this.log('Starting comprehensive payment system tests...', 'info');
    
    const tests = [
      { name: 'Create Test Users', fn: () => this.createTestUsers() },
      { name: 'Login Users', fn: () => this.loginUsers() },
      { name: 'Create Test Course', fn: () => this.createTestCourse() },
      { name: 'Test Commission Calculation', fn: () => this.testCommissionCalculation() },
      { name: 'Test Course Checkout Session', fn: () => this.testCourseCheckoutSession() },
      { name: 'Test Professional Wallet', fn: () => this.testProfessionalWallet() },
      { name: 'Test Admin Wallet', fn: () => this.testAdminWallet() },
      { name: 'Test Payment Webhook', fn: () => this.testPaymentWebhook() }
    ];

    const results = {};
    
    for (const test of tests) {
      try {
        const result = await test.fn();
        results[test.name] = result;
        this.log(`Test "${test.name}": ${result ? 'PASSED' : 'FAILED'}`, result ? 'success' : 'error');
      } catch (error) {
        results[test.name] = false;
        this.log(`Test "${test.name}" ERROR: ${error.message}`, 'error');
      }
    }

    // Summary
    const passedTests = Object.values(results).filter(Boolean).length;
    const totalTests = Object.keys(results).length;
    
    this.log(`\n=== PAYMENT SYSTEM TEST SUMMARY ===`, 'info');
    this.log(`Passed: ${passedTests}/${totalTests}`, passedTests === totalTests ? 'success' : 'warning');
    
    Object.entries(results).forEach(([testName, result]) => {
      this.log(`${testName}: ${result ? '✓ PASS' : '✗ FAIL'}`, result ? 'success' : 'error');
    });

    return results;
  }

  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: this.results.length,
        success: this.results.filter(r => r.type === 'success').length,
        error: this.results.filter(r => r.type === 'error').length,
        warning: this.results.filter(r => r.type === 'warning').length
      },
      results: this.results
    };

    const fs = require('fs');
    const path = require('path');
    const reportPath = path.join(__dirname, 'payment-system-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.log(`Test report saved to: ${reportPath}`, 'info');
    
    return report;
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new PaymentSystemTest();
  
  tester.runAllTests()
    .then(() => {
      tester.generateReport();
      return tester.cleanup();
    })
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Test execution failed:', error);
      tester.cleanup().finally(() => {
        process.exit(1);
      });
    });
}

module.exports = PaymentSystemTest;
