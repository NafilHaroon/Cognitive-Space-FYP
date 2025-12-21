const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Configuration
const API_BASE_URL = process.env.API_URL || 'http://localhost:5000/api';
const TEST_STUDENT_EMAIL = 'test-student@example.com';
const TEST_PROFESSIONAL_WITH_PDF_EMAIL = 'test-prof-with-pdf@example.com';
const TEST_PROFESSIONAL_WITHOUT_PDF_EMAIL = 'test-prof-without-pdf@example.com';
const TEST_PASSWORD = 'TestPassword123!';
const ADMIN_EMAIL = 'admin@cognitivespace.com';
const ADMIN_PASSWORD = 'AdminPassword123!';

class EnhancedEmailNotificationTest {
  constructor() {
    this.studentToken = null;
    this.professionalWithPdfToken = null;
    this.professionalWithoutPdfToken = null;
    this.adminToken = null;
    this.professionalWithPdfId = null;
    this.professionalWithoutPdfId = null;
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

  async testStudentRegistration() {
    this.log('Testing student registration with email notification...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'Student',
      email: TEST_STUDENT_EMAIL,
      password: TEST_PASSWORD,
      role: 'student'
    };

    const result = await this.makeRequest('POST', '/auth/register', registrationData);
    
    if (result.success) {
      this.studentToken = result.data.token;
      this.log('Student registration successful - welcome email should be sent', 'success');
      return true;
    } else {
      this.log(`Student registration failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalRegistrationWithPdf() {
    this.log('Testing professional registration WITH PDF upload...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'ProfessionalWithPdf',
      email: TEST_PROFESSIONAL_WITH_PDF_EMAIL,
      password: TEST_PASSWORD,
      role: 'professional',
      hasCertificationFile: true, // This indicates PDF will be uploaded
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
      this.professionalWithPdfToken = result.data.token;
      this.professionalWithPdfId = result.data.user.uid;
      this.log('Professional registration with PDF flag successful - "application submitted for review" email should be sent', 'success');
      return true;
    } else {
      this.log(`Professional registration with PDF failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalRegistrationWithoutPdf() {
    this.log('Testing professional registration WITHOUT PDF upload...');
    
    const registrationData = {
      firstName: 'Test',
      lastName: 'ProfessionalWithoutPdf',
      email: TEST_PROFESSIONAL_WITHOUT_PDF_EMAIL,
      password: TEST_PASSWORD,
      role: 'professional',
      hasCertificationFile: false, // This indicates no PDF uploaded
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
      this.professionalWithoutPdfToken = result.data.token;
      this.professionalWithoutPdfId = result.data.user.uid;
      this.log('Professional registration without PDF flag successful - "verification required" email should be sent', 'success');
      return true;
    } else {
      this.log(`Professional registration without PDF failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testCertificationUploadAfterRegistration() {
    this.log('Testing certification upload after registration (for professional without PDF)...');
    
    if (!this.professionalWithoutPdfToken) {
      this.log('No professional token available', 'error');
      return false;
    }

    // Create a dummy PDF file for testing
    const testPdfPath = 'test-certification.pdf';
    const testPdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Test Certification) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000204 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n297\n%%EOF');
    
    try {
      fs.writeFileSync(testPdfPath, testPdfContent);
    } catch (error) {
      this.log(`Failed to create test PDF: ${error.message}`, 'error');
      return false;
    }

    const formData = new FormData();
    formData.append('certification', fs.createReadStream(testPdfPath));

    const result = await this.makeRequest('POST', '/auth/upload-certification', formData, this.professionalWithoutPdfToken);
    
    // Clean up test file
    try {
      fs.unlinkSync(testPdfPath);
    } catch (error) {
      // Ignore cleanup errors
    }

    if (result.success) {
      this.log('Certification upload successful - admin notification should be sent', 'success');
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
      const professionalWithPdfInQueue = professionals.find(p => p.id === this.professionalWithPdfId);
      const professionalWithoutPdfInQueue = professionals.find(p => p.id === this.professionalWithoutPdfId);
      
      if (professionalWithPdfInQueue) {
        this.log('Professional with PDF (uploaded during registration) found in queue', 'success');
      } else {
        this.log('Professional with PDF not found in queue - this might be expected if no certification uploaded', 'warning');
      }
      
      if (professionalWithoutPdfInQueue) {
        this.log('Professional without PDF (uploaded certification after registration) found in queue', 'success');
      } else {
        this.log('Professional without PDF not found in queue', 'warning');
      }
      
      return true;
    } else {
      this.log(`Failed to get verification queue: ${result.error}`, 'error');
      return false;
    }
  }

  async testProfessionalApproval() {
    this.log('Testing professional approval...');
    
    if (!this.adminToken || !this.professionalWithoutPdfId) {
      this.log('Missing admin token or professional ID', 'error');
      return false;
    }

    const approvalData = {
      reason: 'Test approval - certification verified successfully'
    };

    const result = await this.makeRequest('POST', `/admin/approve-professional/${this.professionalWithoutPdfId}`, approvalData, this.adminToken);
    
    if (result.success) {
      this.log('Professional approval successful - approval email should be sent', 'success');
      return true;
    } else {
      this.log(`Professional approval failed: ${result.error}`, 'error');
      return false;
    }
  }

  async testEmailSystemDirectly() {
    this.log('Testing email system directly...');
    
    const result = await this.makeRequest('POST', '/admin/test-email', {
      testEmail: TEST_STUDENT_EMAIL
    }, this.adminToken);
    
    if (result.success) {
      this.log('Direct email test successful', 'success');
      return true;
    } else {
      this.log(`Direct email test failed: ${result.error}`, 'error');
      return false;
    }
  }

  async runEnhancedEmailNotificationTests() {
    this.log('Starting enhanced email notification system tests...', 'info');
    
    const steps = [
      { name: 'Student Registration', test: () => this.testStudentRegistration() },
      { name: 'Professional Registration With PDF Flag', test: () => this.testProfessionalRegistrationWithPdf() },
      { name: 'Professional Registration Without PDF Flag', test: () => this.testProfessionalRegistrationWithoutPdf() },
      { name: 'Certification Upload After Registration', test: () => this.testCertificationUploadAfterRegistration() },
      { name: 'Admin Login', test: () => this.testAdminLogin() },
      { name: 'Verification Queue Check', test: () => this.testVerificationQueue() },
      { name: 'Professional Approval', test: () => this.testProfessionalApproval() },
      { name: 'Direct Email Test', test: () => this.testEmailSystemDirectly() }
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

    this.log(`\n=== Enhanced Email Notification Test Complete ===`, 'info');
    this.log(`Passed: ${passedSteps}/${totalSteps} steps`, passedSteps === totalSteps ? 'success' : 'warning');
    
    if (passedSteps === totalSteps) {
      this.log('All enhanced email notification tests passed!', 'success');
    } else {
      this.log('Some tests failed. Please check the logs above for details.', 'error');
    }

    this.log('\n=== Expected Emails ===', 'info');
    this.log('1. Student Registration: Welcome email with getting started guide', 'info');
    this.log('2. Professional with PDF: "Application Submitted for Review" email', 'info');
    this.log('3. Professional without PDF: "Verification Required" email with instructions', 'info');
    this.log('4. Certification Upload: Admin notification email', 'info');
    this.log('5. Professional Approval: Congratulations email with feature access', 'info');
    this.log('6. Direct Email Test: System test email', 'info');

    this.log('\n=== Email Content Differences ===', 'info');
    this.log('Professional with PDF email should include:', 'info');
    this.log('- "Your Application Has Been Submitted for Review"', 'info');
    this.log('- "Our administration team will review your professional credentials"', 'info');
    this.log('- "Your uploaded certification will be verified"', 'info');
    
    this.log('\nProfessional without PDF email should include:', 'info');
    this.log('- "Account Created Successfully"', 'info');
    this.log('- "You will be unable to upload courses and set availability"', 'info');
    this.log('- "Upload your professional certification PDF from the professional profile page"', 'info');
    this.log('- "Restricted Features" section listing what cannot be done', 'info');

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
  const test = new EnhancedEmailNotificationTest();
  test.runEnhancedEmailNotificationTests()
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

module.exports = EnhancedEmailNotificationTest;
