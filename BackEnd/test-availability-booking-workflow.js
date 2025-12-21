/**
 * Test script for professional availability and student booking workflow
 * This script tests the complete flow from availability setup to booking creation
 */

const { db, auth } = require('./config/firebase');
const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  BACKEND_URL: 'http://localhost:3000',
  TEST_PROFESSIONAL_EMAIL: 'test-professional-avail@example.com',
  TEST_STUDENT_EMAIL: 'test-student-booking@example.com',
  TEST_PASSWORD: 'testpassword123'
};

class AvailabilityBookingTest {
  constructor() {
    this.results = [];
    this.testProfessionalUid = null;
    this.testStudentUid = null;
    this.professionalToken = null;
    this.studentToken = null;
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
    } catch (error) {
      this.log(`Cleanup error: ${error.message}`, 'error');
    }
  }

  async createTestUsers() {
    this.log('Creating test users...');
    
    try {
      // Create professional user
      const professionalUser = await auth.createUser({
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Professional'
      });

      this.testProfessionalUid = professionalUser.uid;

      // Create professional document
      await db.collection('users').doc(professionalUser.uid).set({
        name: 'Test Professional',
        firstName: 'Test',
        lastName: 'Professional',
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        role: 'professional',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      await db.collection('professionals').doc(professionalUser.uid).set({
        bio: 'Test professional for availability testing',
        categories: ['psychologist'],
        isVerified: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Create student user
      const studentUser = await auth.createUser({
        email: TEST_CONFIG.TEST_STUDENT_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Student'
      });

      this.testStudentUid = studentUser.uid;

      // Create student document
      await db.collection('users').doc(studentUser.uid).set({
        name: 'Test Student',
        firstName: 'Test',
        lastName: 'Student',
        email: TEST_CONFIG.TEST_STUDENT_EMAIL,
        role: 'student',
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

  async testSetAvailability() {
    this.log('Testing professional availability setup...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'warning');
      return false;
    }

    try {
      const availabilityData = {
        availability: [
          {
            dayOfWeek: 1, // Monday
            startTime: '09:00',
            endTime: '17:00'
          },
          {
            dayOfWeek: 2, // Tuesday
            startTime: '09:00',
            endTime: '17:00'
          },
          {
            dayOfWeek: 3, // Wednesday
            startTime: '09:00',
            endTime: '17:00'
          }
        ],
        hourlyRate: 100.00
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/availability/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.professionalToken}`
        },
        body: JSON.stringify(availabilityData)
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Availability set successfully: ${data.message}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Availability setup failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Availability setup error: ${error.message}`, 'error');
      return false;
    }
  }

  async testGetAvailability() {
    this.log('Testing availability retrieval...');
    
    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/availability/${this.testProfessionalUid}`);
      
      if (response.ok) {
        const data = await response.json();
        this.log(`Availability retrieved successfully for professional ${this.testProfessionalUid}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Availability retrieval failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Availability retrieval error: ${error.message}`, 'error');
      return false;
    }
  }

  async testGetAvailableSlots() {
    this.log('Testing available slots retrieval...');
    
    try {
      // Test for tomorrow (Monday)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateString = tomorrow.toISOString().split('T')[0];

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/availability/${this.testProfessionalUid}/slots/${dateString}`);
      
      if (response.ok) {
        const data = await response.json();
        this.log(`Available slots retrieved successfully for ${dateString}: ${data.availableSlots.length} slots`, 'success');
        return data.availableSlots.length > 0;
      } else {
        const errorData = await response.json();
        this.log(`Available slots retrieval failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Available slots retrieval error: ${error.message}`, 'error');
      return false;
    }
  }

  async testCreateBooking() {
    this.log('Testing booking creation...');
    
    if (!this.studentToken) {
      this.log('No student token available', 'warning');
      return false;
    }

    try {
      // Test for tomorrow (Monday)
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateString = tomorrow.toISOString().split('T')[0];

      const bookingData = {
        professional_id: this.testProfessionalUid,
        date: dateString,
        time: '09:00',
        duration: 60
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.studentToken}`
        },
        body: JSON.stringify(bookingData)
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Booking created successfully: ${data.message}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Booking creation failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Booking creation error: ${error.message}`, 'error');
      return false;
    }
  }

  async testBookingConflict() {
    this.log('Testing booking conflict prevention...');
    
    if (!this.studentToken) {
      this.log('No student token available', 'warning');
      return false;
    }

    try {
      // Try to book the same slot again
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateString = tomorrow.toISOString().split('T')[0];

      const bookingData = {
        professional_id: this.testProfessionalUid,
        date: dateString,
        time: '09:00',
        duration: 60
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.studentToken}`
        },
        body: JSON.stringify(bookingData)
      });

      if (response.status === 409) {
        this.log('Booking conflict correctly prevented', 'success');
        return true;
      } else {
        this.log('Booking conflict not prevented as expected', 'warning');
        return false;
      }
    } catch (error) {
      this.log(`Booking conflict test error: ${error.message}`, 'error');
      return false;
    }
  }

  async runAllTests() {
    this.log('Starting availability and booking workflow tests...', 'info');
    
    const tests = [
      { name: 'Create Test Users', fn: () => this.createTestUsers() },
      { name: 'Login Users', fn: () => this.loginUsers() },
      { name: 'Set Availability', fn: () => this.testSetAvailability() },
      { name: 'Get Availability', fn: () => this.testGetAvailability() },
      { name: 'Get Available Slots', fn: () => this.testGetAvailableSlots() },
      { name: 'Create Booking', fn: () => this.testCreateBooking() },
      { name: 'Test Booking Conflict', fn: () => this.testBookingConflict() }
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
    
    this.log(`\n=== TEST SUMMARY ===`, 'info');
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
    const reportPath = path.join(__dirname, 'availability-booking-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.log(`Test report saved to: ${reportPath}`, 'info');
    
    return report;
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new AvailabilityBookingTest();
  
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

module.exports = AvailabilityBookingTest;
