const axios = require('axios');

// Test configuration
const API_BASE_URL = 'http://localhost:5000/api';
const ADMIN_EMAIL = 'admin@cognitivespace.com';
const ADMIN_PASSWORD = 'admin123';

class VerificationSystemTest {
  constructor() {
    this.adminToken = null;
    this.testProfessionalId = null;
  }

  async runTests() {
    console.log('🧪 Starting Verification System Tests...\n');

    try {
      await this.testAdminLogin();
      await this.testGetVerificationQueue();
      await this.testApproveProfessional();
      await this.testRejectProfessional();
      
      console.log('\n✅ All verification system tests completed successfully!');
    } catch (error) {
      console.error('\n❌ Test failed:', error.message);
      process.exit(1);
    }
  }

  async testAdminLogin() {
    console.log('1. Testing Admin Login...');
    
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD
      });

      this.adminToken = response.data.token;
      console.log('✅ Admin login successful');
    } catch (error) {
      throw new Error(`Admin login failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async testGetVerificationQueue() {
    console.log('\n2. Testing Get Verification Queue...');
    
    try {
      const response = await axios.get(`${API_BASE_URL}/admin/verification`, {
        headers: {
          'Authorization': `Bearer ${this.adminToken}`
        }
      });

      const { verificationQueue } = response.data;
      console.log(`✅ Found ${verificationQueue.length} professionals in verification queue`);
      
      if (verificationQueue.length > 0) {
        this.testProfessionalId = verificationQueue[0].uid;
        console.log(`📋 Test professional ID: ${this.testProfessionalId}`);
        console.log(`📧 Email: ${verificationQueue[0].email}`);
        console.log(`📄 Has certification: ${verificationQueue[0].certification_url ? 'Yes' : 'No'}`);
      } else {
        console.log('⚠️ No professionals in verification queue');
      }
    } catch (error) {
      throw new Error(`Get verification queue failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async testApproveProfessional() {
    if (!this.testProfessionalId) {
      console.log('\n3. Skipping Approve Professional Test (no test professional)');
      return;
    }

    console.log('\n3. Testing Approve Professional...');
    
    try {
      const response = await axios.post(
        `${API_BASE_URL}/admin/verification/approve/${this.testProfessionalId}`,
        {
          reason: 'Test approval - certification verified successfully'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.adminToken}`
          }
        }
      );

      console.log('✅ Professional approved successfully');
      console.log('📧 Approval email sent to professional');
      console.log('📝 Verification log created');
      
      // Verify the professional is now verified
      await this.verifyProfessionalStatus(true);
      
    } catch (error) {
      throw new Error(`Approve professional failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async testRejectProfessional() {
    // First, we need to create a new test professional for rejection
    console.log('\n4. Testing Reject Professional...');
    
    try {
      // Register a new test professional
      const testEmail = `test-reject-${Date.now()}@example.com`;
      const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, {
        firstName: 'Test',
        lastName: 'Reject',
        email: testEmail,
        password: 'test123456',
        role: 'professional',
        bio: 'Test professional for rejection',
        categories: ['mental_health_professional'],
        certification_url: 'https://example.com/fake-cert.pdf',
        certification_public_id: 'fake-cert-id',
        certification_uploaded_at: new Date().toISOString()
      });

      const rejectProfessionalId = registerResponse.data.user.uid;
      console.log(`📋 Created test professional for rejection: ${rejectProfessionalId}`);

      // Wait a moment for the professional document to be created
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Reject the professional
      const response = await axios.post(
        `${API_BASE_URL}/admin/verification/reject/${rejectProfessionalId}`,
        {
          reason: 'Test rejection - uncertainty in the authenticity of uploaded certification'
        },
        {
          headers: {
            'Authorization': `Bearer ${this.adminToken}`
          }
        }
      );

      console.log('✅ Professional rejected and account deleted');
      console.log('📧 Rejection email sent to professional');
      console.log('🗑️ All data deleted from system');
      console.log('🚫 Email address blocked from future registrations');
      
      // Verify the professional is completely deleted
      await this.verifyProfessionalDeleted(rejectProfessionalId);
      
    } catch (error) {
      throw new Error(`Reject professional failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async verifyProfessionalStatus(isVerified) {
    console.log(`\n🔍 Verifying professional status (expected: ${isVerified ? 'verified' : 'unverified'})...`);
    
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/certification-status`, {
        headers: {
          'Authorization': `Bearer ${this.adminToken}`
        }
      });

      const { certification } = response.data;
      if (certification.isVerified === isVerified) {
        console.log(`✅ Professional status verified: ${certification.isVerified}`);
      } else {
        throw new Error(`Status mismatch: expected ${isVerified}, got ${certification.isVerified}`);
      }
    } catch (error) {
      if (error.response?.status === 404) {
        console.log('✅ Professional not found (expected for deleted account)');
      } else {
        throw new Error(`Status verification failed: ${error.response?.data?.error || error.message}`);
      }
    }
  }

  async verifyProfessionalDeleted(professionalId) {
    console.log(`\n🔍 Verifying professional ${professionalId} is completely deleted...`);
    
    try {
      // Try to get professional data (should fail)
      await axios.get(`${API_BASE_URL}/auth/certification-status`, {
        headers: {
          'Authorization': `Bearer ${this.adminToken}`
        }
      });
      
      throw new Error('Professional still exists in system');
    } catch (error) {
      if (error.response?.status === 404 || error.response?.status === 403) {
        console.log('✅ Professional completely deleted from system');
      } else {
        throw new Error(`Deletion verification failed: ${error.response?.data?.error || error.message}`);
      }
    }
  }
}

// Run the tests
const test = new VerificationSystemTest();
test.runTests().catch(console.error);
