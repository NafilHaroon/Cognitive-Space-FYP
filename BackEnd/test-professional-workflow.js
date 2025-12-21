/**
 * Test script for professional signup and admin approval workflow
 * This script tests the complete flow from professional registration to admin approval
 */

const { db, auth } = require('./config/firebase');
const fetch = require('node-fetch');

// Test configuration
const TEST_CONFIG = {
  BACKEND_URL: 'http://localhost:3000',
  TEST_PROFESSIONAL_EMAIL: 'test-professional@example.com',
  TEST_ADMIN_EMAIL: 'admin@example.com',
  TEST_PASSWORD: 'testpassword123'
};

class ProfessionalWorkflowTest {
  constructor() {
    this.results = [];
    this.testProfessionalUid = null;
    this.testAdminUid = null;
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

      // Delete test admin user
      if (this.testAdminUid) {
        await auth.deleteUser(this.testAdminUid);
        await db.collection('users').doc(this.testAdminUid).delete();
        this.log('Test admin user deleted', 'success');
      }
    } catch (error) {
      this.log(`Cleanup error: ${error.message}`, 'error');
    }
  }

  async testProfessionalRegistration() {
    this.log('Testing professional registration...');
    
    try {
      const registrationData = {
        firstName: 'Test',
        lastName: 'Professional',
        email: TEST_CONFIG.TEST_PROFESSIONAL_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        role: 'professional',
        bio: 'Test professional with expertise in psychology',
        categories: ['psychologist'],
        phone: '+1234567890'
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData)
      });

      if (response.ok) {
        const data = await response.json();
        this.testProfessionalUid = data.uid;
        this.log(`Professional registration successful: ${data.uid}`, 'success');
        return data.token;
      } else {
        const errorData = await response.json();
        this.log(`Professional registration failed: ${errorData.error}`, 'error');
        return null;
      }
    } catch (error) {
      this.log(`Professional registration error: ${error.message}`, 'error');
      return null;
    }
  }

  async testCertificationUpload(token) {
    this.log('Testing certification upload...');
    
    if (!token) {
      this.log('No token available for certification upload', 'warning');
      return false;
    }

    try {
      // Create a dummy PDF file for testing
      const dummyPDFContent = Buffer.from('PDF content for testing');
      
      const formData = new FormData();
      formData.append('certification', new Blob([dummyPDFContent], { type: 'application/pdf' }), 'test-certification.pdf');

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/upload-certification`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Certification upload successful: ${data.certification.url}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Certification upload failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Certification upload error: ${error.message}`, 'error');
      return false;
    }
  }

  async testAdminLogin() {
    this.log('Testing admin login...');
    
    try {
      // First, create a test admin user
      const adminUser = await auth.createUser({
        email: TEST_CONFIG.TEST_ADMIN_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD,
        displayName: 'Test Admin'
      });

      this.testAdminUid = adminUser.uid;

      // Create admin user document
      await db.collection('users').doc(adminUser.uid).set({
        name: 'Test Admin',
        firstName: 'Test',
        lastName: 'Admin',
        email: TEST_CONFIG.TEST_ADMIN_EMAIL,
        role: 'admin',
        createdAt: new Date(),
        updatedAt: new Date()
      });

      // Login as admin
      const loginData = {
        email: TEST_CONFIG.TEST_ADMIN_EMAIL,
        password: TEST_CONFIG.TEST_PASSWORD
      };

      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData)
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Admin login successful: ${data.user.uid}`, 'success');
        return data.token;
      } else {
        const errorData = await response.json();
        this.log(`Admin login failed: ${errorData.error}`, 'error');
        return null;
      }
    } catch (error) {
      this.log(`Admin login error: ${error.message}`, 'error');
      return null;
    }
  }

  async testVerificationQueue(adminToken) {
    this.log('Testing verification queue...');
    
    if (!adminToken) {
      this.log('No admin token available for verification queue test', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/admin/verify-queue`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${adminToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const professionalInQueue = data.verificationQueue.find(p => p.uid === this.testProfessionalUid);
        
        if (professionalInQueue) {
          this.log(`Professional found in verification queue: ${professionalInQueue.name}`, 'success');
          return true;
        } else {
          this.log('Professional not found in verification queue', 'warning');
          return false;
        }
      } else {
        const errorData = await response.json();
        this.log(`Verification queue test failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Verification queue test error: ${error.message}`, 'error');
      return false;
    }
  }

  async testProfessionalApproval(adminToken) {
    this.log('Testing professional approval...');
    
    if (!adminToken || !this.testProfessionalUid) {
      this.log('Missing admin token or professional UID for approval test', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/api/admin/approve-professional/${this.testProfessionalUid}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: 'Test approval' })
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Professional approval successful: ${data.message}`, 'success');
        return true;
      } else {
        const errorData = await response.json();
        this.log(`Professional approval failed: ${errorData.error}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Professional approval error: ${error.message}`, 'error');
      return false;
    }
  }

  async testProfessionalStatus() {
    this.log('Testing professional verification status...');
    
    if (!this.testProfessionalUid) {
      this.log('No professional UID available for status test', 'warning');
      return false;
    }

    try {
      const professionalDoc = await db.collection('professionals').doc(this.testProfessionalUid).get();
      
      if (professionalDoc.exists) {
        const professionalData = professionalDoc.data();
        
        if (professionalData.isVerified) {
          this.log(`Professional verification status confirmed: ${professionalData.isVerified}`, 'success');
          return true;
        } else {
          this.log(`Professional verification status: ${professionalData.isVerified}`, 'warning');
          return false;
        }
      } else {
        this.log('Professional document not found', 'error');
        return false;
      }
    } catch (error) {
      this.log(`Professional status test error: ${error.message}`, 'error');
      return false;
    }
  }

  async runAllTests() {
    this.log('Starting professional workflow tests...', 'info');
    
    const tests = [
      { name: 'Professional Registration', fn: () => this.testProfessionalRegistration() },
      { name: 'Certification Upload', fn: () => this.testCertificationUpload() },
      { name: 'Admin Login', fn: () => this.testAdminLogin() },
      { name: 'Verification Queue', fn: () => this.testVerificationQueue() },
      { name: 'Professional Approval', fn: () => this.testProfessionalApproval() },
      { name: 'Professional Status', fn: () => this.testProfessionalStatus() }
    ];

    const results = {};
    let adminToken = null;
    let professionalToken = null;
    
    for (const test of tests) {
      try {
        let result;
        
        if (test.name === 'Certification Upload') {
          result = await test.fn(professionalToken);
        } else if (test.name === 'Verification Queue' || test.name === 'Professional Approval') {
          result = await test.fn(adminToken);
        } else {
          result = await test.fn();
          
          // Store tokens for subsequent tests
          if (test.name === 'Professional Registration' && result) {
            professionalToken = result;
          } else if (test.name === 'Admin Login' && result) {
            adminToken = result;
          }
        }
        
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
    const reportPath = path.join(__dirname, 'professional-workflow-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.log(`Test report saved to: ${reportPath}`, 'info');
    
    return report;
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new ProfessionalWorkflowTest();
  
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

module.exports = ProfessionalWorkflowTest;
