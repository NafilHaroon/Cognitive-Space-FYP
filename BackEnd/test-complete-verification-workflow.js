const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Configuration
const API_BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const TEST_EMAIL = 'test-professional@example.com';
const TEST_PASSWORD = 'TestPassword123!';
const ADMIN_EMAIL = 'admin@cognitivespace.com';
const ADMIN_PASSWORD = 'AdminPassword123!';

class VerificationWorkflowTest {
  constructor() {
    this.professionalToken = null;
    this.adminToken = null;
    this.professionalId = null;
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

  async testProfessionalRegistration() {
    this.log('Testing professional registration...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'Professional',
      email: TEST_EMAIL,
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
      this.professionalToken = result.data.token;
      this.professionalId = result.data.user.uid;
      this.log('Professional registration successful', 'success');
      return true;
    } else {
      this.log(`Professional registration failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testCertificationUpload() {
    this.log('Testing certification upload...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'error');
      return false;
    }

    // Create a dummy PDF file for testing
    const testPdfPath = path.join(__dirname, 'test-certification.pdf');
    const testPdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Test Certification) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000204 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n297\n%%EOF');
    
    try {
      fs.writeFileSync(testPdfPath, testPdfContent);
    } catch (error) {
      this.log(`Failed to create test PDF: ${error.message}`, 'error');
      return false;
    }

    const formData = new FormData();
    formData.append('certification', fs.createReadStream(testPdfPath));

    const result = await this.makeRequest('POST', '/auth/upload-certification', formData, this.professionalToken);
    
    // Clean up test file
    try {
      fs.unlinkSync(testPdfPath);
    } catch (error) {
      // Ignore cleanup errors
    }

    if (result.success) {
      this.log('Certification upload successful', 'success');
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

  async testGetVerificationQueue() {
    this.log('Testing get verification queue...');
    
    if (!this.adminToken) {
      this.log('No admin token available', 'error');
      return false;
    }

    const result = await this.makeRequest('GET', '/admin/verify-queue', null, this.adminToken);
    
    if (result.success) {
      const queue = result.data.verificationQueue || [];
      const professionalInQueue = queue.find(p => p.uid === this.professionalId);
      
      if (professionalInQueue) {
        this.log(`Professional found in verification queue: ${professionalInQueue.name}`, 'success');
        return true;
      } else {
        this.log('Professional not found in verification queue', 'warning');
        return false;
      }
    } else {
      this.log(`Get verification queue failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testApproveProfessional() {
    this.log('Testing professional approval...');
    
    if (!this.adminToken || !this.professionalId) {
      this.log('Missing admin token or professional ID', 'error');
      return false;
    }

    const approvalData = {
      reason: 'Test approval - certification verified successfully'
    };

    const result = await this.makeRequest('POST', `/admin/approve-professional/${this.professionalId}`, approvalData, this.adminToken);
    
    if (result.success) {
      this.log('Professional approval successful', 'success');
      return true;
    } else {
      this.log(`Professional approval failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testGetVerificationLogs() {
    this.log('Testing get verification logs...');
    
    if (!this.adminToken) {
      this.log('No admin token available', 'error');
      return false;
    }

    const result = await this.makeRequest('GET', '/admin/verification-logs', null, this.adminToken);
    
    if (result.success) {
      const logs = result.data.logs || [];
      const approvalLog = logs.find(log => 
        log.professional_id === this.professionalId && log.action === 'approved'
      );
      
      if (approvalLog) {
        this.log('Approval log found in verification logs', 'success');
        return true;
      } else {
        this.log('Approval log not found in verification logs', 'warning');
        return false;
      }
    } else {
      this.log(`Get verification logs failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testGetCertificationStatus() {
    this.log('Testing get certification status...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'error');
      return false;
    }

    const result = await this.makeRequest('GET', '/auth/certification-status', null, this.professionalToken);
    
    if (result.success) {
      const certification = result.data.certification;
      if (certification && certification.isVerified) {
        this.log('Certification status shows as verified', 'success');
        return true;
      } else {
        this.log('Certification status not verified', 'warning');
        return false;
      }
    } else {
      this.log(`Get certification status failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalProfileAccess() {
    this.log('Testing professional profile access...');
    
    if (!this.professionalToken) {
      this.log('No professional token available', 'error');
      return false;
    }

    const result = await this.makeRequest('GET', `/users/${this.professionalId}`, null, this.professionalToken);
    
    if (result.success) {
      const user = result.data.user;
      if (user && user.professional && user.professional.isVerified) {
        this.log('Professional profile shows as verified', 'success');
        return true;
      } else {
        this.log('Professional profile not verified', 'warning');
        return false;
      }
    } else {
      this.log(`Get professional profile failed: ${result.error}`, 'error');
      return false;
    }
  }

  async runCompleteWorkflow() {
    this.log('Starting complete professional verification workflow test...', 'info');
    
    const steps = [
      { name: 'Professional Registration', test: () => this.testProfessionalRegistration() },
      { name: 'Certification Upload', test: () => this.testCertificationUpload() },
      { name: 'Admin Login', test: () => this.testAdminLogin() },
      { name: 'Get Verification Queue', test: () => this.testGetVerificationQueue() },
      { name: 'Approve Professional', test: () => this.testApproveProfessional() },
      { name: 'Get Verification Logs', test: () => this.testGetVerificationLogs() },
      { name: 'Get Certification Status', test: () => this.testGetCertificationStatus() },
      { name: 'Professional Profile Access', test: () => this.testProfessionalProfileAccess() }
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
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    this.log(`\n=== Workflow Test Complete ===`, 'info');
    this.log(`Passed: ${passedSteps}/${totalSteps} steps`, passedSteps === totalSteps ? 'success' : 'warning');
    
    if (passedSteps === totalSteps) {
      this.log('All tests passed! Professional verification workflow is working correctly.', 'success');
    } else {
      this.log('Some tests failed. Please check the logs above for details.', 'error');
    }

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
  const test = new VerificationWorkflowTest();
  test.runCompleteWorkflow()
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

module.exports = VerificationWorkflowTest;
