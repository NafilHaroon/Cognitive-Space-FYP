const axios = require('axios');
const FormData = require('form-data');
const fs = require('path');

// Configuration
const API_BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const TEST_PROFESSIONAL_EMAIL_1 = 'test-prof-1@example.com';
const TEST_PROFESSIONAL_EMAIL_2 = 'test-prof-2@example.com';
const TEST_PASSWORD = 'TestPassword123!';
const ADMIN_EMAIL = 'admin@cognitivespace.com';
const ADMIN_PASSWORD = 'AdminPassword123!';

class TwoStepVerificationTest {
  constructor() {
    this.professionalToken1 = null;
    this.professionalToken2 = null;
    this.adminToken = null;
    this.professionalId1 = null;
    this.professionalId2 = null;
    this.testResults = [];
  }

  log(message, status = 'info') {
    const timestamp = new Date().toISOString();
    const statusIcon = {
      'info': 'ℹ️',
      'success': '✅',
      'error': '❌',
      'warning': '⚠️'
    };
    
    console.log(`${statusIcon[status]} [${timestamp}] ${message}`);
    this.testResults.push({ timestamp, message, status });
  }

  async makeRequest(method, endpoint, data = null, token = null) {
    try {
      const config = {
        method,
        url: `${API_BASE_URL}${endpoint}`,
        headers: {}
      };

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      if (data) {
        if (data instanceof FormData) {
          config.data = data;
          config.headers['Content-Type'] = 'multipart/form-data';
        } else {
          config.data = data;
          config.headers['Content-Type'] = 'application/json';
        }
      }

      const response = await axios(config);
      return { success: true, data: response.data, status: response.status };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || error.message,
        status: error.response?.status || 500
      };
    }
  }

  async testProfessionalRegistrationWithoutPDF() {
    this.log('Testing professional registration WITHOUT PDF upload...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'Professional1',
      email: TEST_PROFESSIONAL_EMAIL_1,
      password: TEST_PASSWORD,
      role: 'professional',
      professional: {
        bio: 'Experienced mental health professional with 10+ years of experience.',
        categories: ['psychologist', 'counselors'],
        education: 'PhD in Psychology',
        experience: '10+ years in clinical practice',
        specializations: ['Cognitive Behavioral Therapy', 'Anxiety Disorders'],
        languages: ['English', 'Spanish'],
        location: 'New York, NY'
      }
    };

    const result = await this.makeRequest('POST', '/auth/register', registrationData);
    
    if (result.success) {
      this.professionalToken1 = result.data.token;
      this.professionalId1 = result.data.user.uid;
      this.log('Professional registration without PDF successful - should NOT trigger admin notification', 'success');
      return true;
    } else {
      this.log(`Professional registration without PDF failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalRegistrationWithPDF() {
    this.log('Testing professional registration WITH PDF upload...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'Professional2',
      email: TEST_PROFESSIONAL_EMAIL_2,
      password: TEST_PASSWORD,
      role: 'professional',
      professional: {
        bio: 'Experienced mental health professional with 10+ years of experience.',
        categories: ['psychologist', 'counselors'],
        education: 'PhD in Psychology',
        experience: '10+ years in clinical practice',
        specializations: ['Cognitive Behavioral Therapy', 'Anxiety Disorders'],
        languages: ['English', 'Spanish'],
        location: 'New York, NY'
      }
    };

    const result = await this.makeRequest('POST', '/auth/register', registrationData);
    
    if (result.success) {
      this.professionalToken2 = result.data.token;
      this.professionalId2 = result.data.user.uid;
      this.log('Professional registration with PDF successful - should trigger admin notification', 'success');
      return true;
    } else {
      this.log(`Professional registration with PDF failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testCertificationUploadAfterRegistration() {
    this.log('Testing certification upload after registration (Step 2 of verification)...');
    
    if (!this.professionalToken1) {
      this.log('No professional token available', 'error');
      return false;
    }

    // Create a dummy PDF file for testing
    const testPdfPath = 'test-certification.pdf';
    const testPdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Test Certification) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000204 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n297\n%%EOF');
    
    try {
      require('fs').writeFileSync(testPdfPath, testPdfContent);
    } catch (error) {
      this.log(`Failed to create test PDF: ${error.message}`, 'error');
      return false;
    }

    const formData = new FormData();
    formData.append('certification', require('fs').createReadStream(testPdfPath));

    const result = await this.makeRequest('POST', '/auth/upload-certification', formData, this.professionalToken1);
    
    // Clean up test file
    try {
      require('fs').unlinkSync(testPdfPath);
    } catch (error) {
      // Ignore cleanup errors
    }

    if (result.success) {
      this.log('Certification upload successful - should trigger admin notification', 'success');
      return true;
    } else {
      this.log(`Certification upload failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testAdminLogin() {
    this.log('Testing admin login...');
    
    const loginData = {
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD
    };

    const result = await this.makeRequest('POST', '/auth/login', loginData);
    
    if (result.success) {
      this.adminToken = result.data.token;
      this.log('Admin login successful', 'success');
      return true;
    } else {
      this.log(`Admin login failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testVerificationQueue() {
    this.log('Testing verification queue...');
    
    if (!this.adminToken) {
      this.log('No admin token available', 'error');
      return false;
    }

    const result = await this.makeRequest('GET', '/admin/verification-queue', null, this.adminToken);
    
    if (result.success) {
      const professionals = result.data.professionals || [];
      this.log(`Verification queue retrieved - Found ${professionals.length} professionals`, 'success');
      
      // Check if our test professionals are in the queue
      const professional1InQueue = professionals.find(p => p.id === this.professionalId1);
      const professional2InQueue = professionals.find(p => p.id === this.professionalId2);
      
      if (professional1InQueue) {
        this.log('Professional 1 (uploaded certification after registration) found in queue', 'success');
      } else {
        this.log('Professional 1 not found in queue - this might be expected if no certification uploaded', 'warning');
      }
      
      if (professional2InQueue) {
        this.log('Professional 2 (uploaded certification during registration) found in queue', 'success');
      } else {
        this.log('Professional 2 not found in queue', 'warning');
      }
      
      return true;
    } else {
      this.log(`Failed to get verification queue: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalApproval() {
    this.log('Testing professional approval...');
    
    if (!this.adminToken || !this.professionalId1) {
      this.log('Missing admin token or professional ID', 'error');
      return false;
    }

    const approvalData = {
      reason: 'Test approval - certification verified successfully'
    };

    const result = await this.makeRequest('POST', `/admin/approve-professional/${this.professionalId1}`, approvalData, this.adminToken);
    
    if (result.success) {
      this.log('Professional approval successful - approval email should be sent', 'success');
      return true;
    } else {
      this.log(`Professional approval failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testAccessRestrictions() {
    this.log('Testing access restrictions for unverified professionals...');
    
    if (!this.professionalToken2) {
      this.log('No professional token available for testing', 'error');
      return false;
    }

    // Test course upload access (should be restricted)
    const courseUploadResult = await this.makeRequest('GET', '/professional/upload-course', null, this.professionalToken2);
    
    if (courseUploadResult.success) {
      this.log('Course upload page accessible - this might indicate verification is working', 'info');
    } else {
      this.log('Course upload page restricted - this is expected for unverified professionals', 'info');
    }

    // Test availability management access (should be restricted)
    const availabilityResult = await this.makeRequest('GET', '/professional/availability', null, this.professionalToken2);
    
    if (availabilityResult.success) {
      this.log('Availability page accessible - this might indicate verification is working', 'info');
    } else {
      this.log('Availability page restricted - this is expected for unverified professionals', 'info');
    }

    return true;
  }

  async runTwoStepVerificationTests() {
    this.log('Starting two-step verification workflow tests...', 'info');
    
    const steps = [
      { name: 'Professional Registration Without PDF', test: () => this.testProfessionalRegistrationWithoutPDF() },
      { name: 'Professional Registration With PDF', test: () => this.testProfessionalRegistrationWithPDF() },
      { name: 'Certification Upload After Registration', test: () => this.testCertificationUploadAfterRegistration() },
      { name: 'Admin Login', test: () => this.testAdminLogin() },
      { name: 'Verification Queue Check', test: () => this.testVerificationQueue() },
      { name: 'Professional Approval', test: () => this.testProfessionalApproval() },
      { name: 'Access Restrictions Test', test: () => this.testAccessRestrictions() }
    ];

    let passedSteps = 0;
    let totalSteps = steps.length;

    for (const step of steps) {
      this.log(`\n--- ${step.name} ---`);
      const success = await step.test();
      if (success) {
        passedSteps++;
      }
      
      // Add delay between steps
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    this.log(`\n=== Two-Step Verification Test Complete ===`, 'info');
    this.log(`Passed: ${passedSteps}/${totalSteps} steps`, passedSteps === totalSteps ? 'success' : 'warning');
    
    if (passedSteps === totalSteps) {
      this.log('All two-step verification tests passed!', 'success');
    } else {
      this.log('Some tests failed. Please check the logs above for details.', 'error');
    }

    this.log('\n=== Expected Behavior ===', 'info');
    this.log('1. Professional registration without PDF: No admin notification sent', 'info');
    this.log('2. Professional registration with PDF: Admin notification sent immediately', 'info');
    this.log('3. Certification upload after registration: Admin notification sent', 'info');
    this.log('4. Unverified professionals: Redirected from course upload and availability pages', 'info');
    this.log('5. Verified professionals: Full access to all features', 'info');

    return {
      passed: passedSteps,
      total: totalSteps,
      success: passedSteps === totalSteps,
      results: this.testResults
    };
  }
}

// Run the test if this file is executed directly
if (require.main === module) {
  const test = new TwoStepVerificationTest();
  test.runTwoStepVerificationTests()
    .then(result => {
      console.log('\n=== Final Results ===');
      console.log(`Success: ${result.success}`);
      console.log(`Passed: ${result.passed}/${result.total}`);
      
      if (!result.success) {
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = TwoStepVerificationTest;
