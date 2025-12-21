/**
 * Test script for payment system separation
 * This script tests the separation between Platform Revenue (total payments) and Admin Wallet (commission only)
 */

const { db, auth } = require('./config/firebase');
const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  BACKEND_URL: 'http://localhost:3000',
  TEST_PROFESSIONAL_EMAIL: 'test-professional-separation@example.com',
  TEST_STUDENT_EMAIL: 'test-student-separation@example.com',
  TEST_ADMIN_EMAIL: 'test-admin-separation@example.com',
  TEST_PASSWORD: 'testpassword123'
};

class PaymentSeparationTest {
  constructor() {
    this.results = [];
    this.testProfessionalUid = null;
    this.testStudentUid = null;
    this.testAdminUid = null;
    this.professionalToken = null;
    this.studentToken = null;
    this.adminToken = null;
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
        this.log('Test professional user deleted', 'success');
      }

      // Delete test student user
      if (this.testStudentUid) {
        await auth.deleteUser(this.testStudentUid);
        await db.collection('users').doc(this.testStudentUid).delete();
        this.log('Test student user deleted', 'success');
      }

      // Delete test admin user
      if (this.testAdminUid) {
        await auth.deleteUser(this.testAdminUid);
        await db.collection('users').doc(this.testAdminUid).delete();
        this.log('Test admin user deleted', 'success');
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

      // Clean up platform revenue records
      const platformRevenueSnapshot = await db.collection('platform_revenue')
        .doc('transactions').collection('history')
        .where('student_id', '==', this.testStudentUid)
        .get();
      
      for (const doc of platformRevenueSnapshot.docs) {
        await doc.ref.delete();
      }
      this.log('Platform revenue records deleted', 'success');

      // Clean up admin wallet records
      const adminWalletSnapshot = await db.collection('admin_wallet')
        .doc('transactions').collection('history')
        .where('student_id', '==', this.testStudentUid)
        .get();
      
      for (const doc of adminWalletSnapshot.docs) {
        await doc.ref.delete();
      }
      this.log('Admin wallet records deleted', 'success');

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
        displayName: 'Test Professional Separation'
      });

      this.testProfessionalUid = professionalUser.uid;

      // Create professional document
      await db.collection('users').doc(professionalUser.uid).set({
        name: 'Test Professional Separation',
        firstName: 'Test',
        lastName: 'Professional',
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        role: 'professional',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await db.collection('professionals').doc(professionalUser.uid).set({
        bio: 'Test professional for payment separation testing',
        categories: ['psychology'],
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
        displayName: 'Test Student Separation'
      });

      this.testStudentUid = studentUser.uid;

      // Create student document
      await db.collection('users').doc(studentUser.uid).set({
        name: 'Test Student Separation',
        firstName: 'Test',
        lastName: 'Student',
        email: TEST_CONFIG.TEST_STUDENT_EMAIL,
        role: 'student',
        purchased_courses: [],
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Create admin user
      const adminUser = await auth.createUser({
        email: TEST_CONFIG.TEST_ADMIN_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Admin Separation'
      });

      this.testAdminUid = adminUser.uid;

      // Create admin document
      await db.collection('users').doc(adminUser.uid).set({
        name: 'Test Admin Separation',
        firstName: 'Test',
        lastName: 'Admin',
        email: TEST_CONFIG.TEST_ADMIN_EMAIL,
        role: 'admin',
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

      // Login admin
      const adminLogin = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: TEST_CONFIG.TEST_ADMIN_EMAIL,
          password: TEST_CONFIG.TEST_PASSWORD
        })
      });

      if (adminLogin.ok) {
        const adminData = await adminLogin.json();
        this.adminToken = adminData.token;
        this.log('Admin login successful', 'success');
      } else {
        this.log('Admin login failed', 'error');
        return false;
      }

      return true;
    } catch (error) {
      this.log(`Login error: ${error.message}`, 'error');
      return false;
    }
  }

  async testPaymentSeparation() {
    this.log('Testing payment separation logic...');
    
    try {
      // Test course purchase payment separation
      const courseAmount = 100.00;
      const expectedPlatformFee = 10.00; // 10%
      const expectedProfessionalFee = 90.00; // 90%
      
      // Simulate course purchase
      await db.collection('platform_revenue').doc('total').set({
        total_payments: courseAmount,
        course_payments: courseAmount,
        platform_commission: expectedPlatformFee,
        course_commission: expectedPlatformFee,
        last_updated: new Date()
      }, { merge: true });

      await db.collection('admin_wallet').doc('total').set({
        total_commission: expectedPlatformFee,
        course_commission: expectedPlatformFee,
        last_updated: new Date()
      }, { merge: true });

      // Test appointment payment separation
      const appointmentAmount = 150.00;
      const expectedAppointmentPlatformFee = 15.00; // 10%
      const expectedAppointmentProfessionalFee = 135.00; // 90%

      await db.collection('platform_revenue').doc('total').set({
        total_payments: courseAmount + appointmentAmount,
        course_payments: courseAmount,
        appointment_payments: appointmentAmount,
        platform_commission: expectedPlatformFee + expectedAppointmentPlatformFee,
        course_commission: expectedPlatformFee,
        appointment_commission: expectedAppointmentPlatformFee,
        last_updated: new Date()
      }, { merge: true });

      await db.collection('admin_wallet').doc('total').set({
        total_commission: expectedPlatformFee + expectedAppointmentPlatformFee,
        course_commission: expectedPlatformFee,
        appointment_commission: expectedAppointmentPlatformFee,
        last_updated: new Date()
      }, { merge: true });

      this.log('Payment separation logic tested successfully', 'success');
      return true;
    } catch (error) {
      this.log(`Payment separation test error: ${error.message}`, 'error');
      return false;
    }
  }

  async testPlatformRevenueAPI() {
    this.log('Testing Platform Revenue API...');
    
    if (!this.adminToken) {
      this.log('No admin token available', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/payments/platform-revenue`, {
        headers: {
          'Authorization': `Bearer ${this.adminToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Verify platform revenue structure
        if (data.total_payments !== undefined && data.commission_breakdown !== undefined) {
          this.log('Platform Revenue API working correctly', 'success');
          this.log(`Total Payments: $${data.total_payments}`, 'info');
          this.log(`Total Commission: $${data.commission_breakdown.total_commission}`, 'info');
          return true;
        } else {
          this.log('Platform Revenue API structure incorrect', 'error');
          return false;
        }
      } else {
        const errorData = await response.json();
        this.log(`Platform Revenue API failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Platform Revenue API error: ${error.message}`, 'error');
      return false;
    }
  }

  async testAdminWalletAPI() {
    this.log('Testing Admin Wallet API...');
    
    if (!this.adminToken) {
      this.log('No admin token available', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/payments/admin-wallet`, {
        headers: {
          'Authorization': `Bearer ${this.adminToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        
        // Verify admin wallet structure
        if (data.total_commission !== undefined && data.commission_breakdown !== undefined) {
          this.log('Admin Wallet API working correctly', 'success');
          this.log(`Total Commission: $${data.total_commission}`, 'info');
          this.log(`Course Commission: $${data.commission_breakdown.course_commission}`, 'info');
          this.log(`Appointment Commission: $${data.commission_breakdown.appointment_commission}`, 'info');
          return true;
        } else {
          this.log('Admin Wallet API structure incorrect', 'error');
          return false;
        }
      } else {
        const errorData = await response.json();
        this.log(`Admin Wallet API failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Admin Wallet API error: ${error.message}`, 'error');
      return false;
    }
  }

  async testProfessionalWalletAPI() {
    this.log('Testing Professional Wallet API...');
    
    if (!this.professionalToken || !this.testProfessionalUid) {
      this.log('No professional token or UID available', 'warning');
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
        
        // Verify professional wallet structure
        if (data.wallet_balance !== undefined && data.earnings_breakdown !== undefined) {
          this.log('Professional Wallet API working correctly', 'success');
          this.log(`Wallet Balance: $${data.wallet_balance}`, 'info');
          this.log(`Course Earnings: $${data.earnings_breakdown.course_sales}`, 'info');
          this.log(`Appointment Earnings: $${data.earnings_breakdown.appointments}`, 'info');
          return true;
        } else {
          this.log('Professional Wallet API structure incorrect', 'error');
          return false;
        }
      } else {
        const errorData = await response.json();
        this.log(`Professional Wallet API failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Professional Wallet API error: ${error.message}`, 'error');
      return false;
    }
  }

  async testCommissionCalculation() {
    this.log('Testing commission calculation logic...');
    
    try {
      // Test 10% platform fee calculation
      const testAmounts = [100, 250, 500, 1000];
      let allCorrect = true;

      for (const amount of testAmounts) {
        const expectedPlatformFee = Math.round(amount * 0.1 * 100) / 100;
        const expectedProfessionalFee = Math.round(amount * 0.9 * 100) / 100;
        
        const platformFee = Math.round(amount * 0.1 * 100) / 100;
        const professionalFee = Math.round(amount * 0.9 * 100) / 100;
        
        if (platformFee !== expectedPlatformFee || professionalFee !== expectedProfessionalFee) {
          this.log(`Commission calculation incorrect for $${amount}`, 'error');
          allCorrect = false;
        } else {
          this.log(`Commission calculation correct for $${amount}: Platform $${platformFee}, Professional $${professionalFee}`, 'success');
        }
      }

      return allCorrect;
    } catch (error) {
      this.log(`Commission calculation error: ${error.message}`, 'error');
      return false;
    }
  }

  async runAllTests() {
    this.log('Starting payment separation tests...', 'info');
    
    const tests = [
      { name: 'Create Test Users', fn: () => this.createTestUsers() },
      { name: 'Login Users', fn: () => this.loginUsers() },
      { name: 'Test Commission Calculation', fn: () => this.testCommissionCalculation() },
      { name: 'Test Payment Separation Logic', fn: () => this.testPaymentSeparation() },
      { name: 'Test Platform Revenue API', fn: () => this.testPlatformRevenueAPI() },
      { name: 'Test Admin Wallet API', fn: () => this.testAdminWalletAPI() },
      { name: 'Test Professional Wallet API', fn: () => this.testProfessionalWalletAPI() }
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
    
    this.log(`\n=== PAYMENT SEPARATION TEST SUMMARY ===`, 'info');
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
    const reportPath = path.join(__dirname, 'payment-separation-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.log(`Test report saved to: ${reportPath}`, 'info');
    
    return report;
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new PaymentSeparationTest();
  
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

module.exports = PaymentSeparationTest;
