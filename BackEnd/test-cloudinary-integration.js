const cloudinary = require('./config/cloudinary');
const { 
  uploadPDFToCloudinary, 
  uploadProfilePictureToCloudinary, 
  uploadCourseMaterialToCloudinary,
  uploadCoursePDFToCloudinary,
  deletePDFFromCloudinary,
  deleteProfilePictureFromCloudinary,
  deleteCourseMaterialFromCloudinary,
  deleteCoursePDFFromCloudinary
} = require('./utils/cloudinary');
require('dotenv').config();

class CloudinaryIntegrationTest {
  constructor() {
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

  // Create test file objects
  createTestPDF() {
    const pdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Test PDF) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000204 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n297\n%%EOF');
    
    return {
      buffer: pdfContent,
      mimetype: 'application/pdf',
      originalname: 'test-certification.pdf',
      size: pdfContent.length
    };
  }

  createTestImage() {
    const imageContent = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    
    return {
      buffer: imageContent,
      mimetype: 'image/png',
      originalname: 'test-profile.png',
      size: imageContent.length
    };
  }

  async testPDFUpload() {
    this.log('Testing PDF upload with upload preset...');
    
    try {
      const testFile = this.createTestPDF();
      const result = await uploadPDFToCloudinary(testFile, 'test-certifications');
      
      this.log(`PDF upload successful: ${result.public_id}`, 'success');
      this.log(`PDF URL: ${result.secure_url}`, 'info');
      
      // Test deletion
      await deletePDFFromCloudinary(result.public_id);
      this.log('PDF deletion successful', 'success');
      
      return true;
    } catch (error) {
      this.log(`PDF upload failed: ${error.message}`, 'error');
      return false;
    }
  }

  async testImageUpload() {
    this.log('Testing image upload with upload preset...');
    
    try {
      const testFile = this.createTestImage();
      const result = await uploadProfilePictureToCloudinary(testFile, 'test-profile-pictures');
      
      this.log(`Image upload successful: ${result.public_id}`, 'success');
      this.log(`Image URL: ${result.secure_url}`, 'info');
      
      // Test deletion
      await deleteProfilePictureFromCloudinary(result.public_id);
      this.log('Image deletion successful', 'success');
      
      return true;
    } catch (error) {
      this.log(`Image upload failed: ${error.message}`, 'error');
      return false;
    }
  }

  async testCourseMaterialUpload() {
    this.log('Testing course material upload (video) with upload preset...');
    
    try {
      // Create a test video file (minimal MP4)
      const videoContent = Buffer.from('00000018667479706D703432000000006D70343269736F6D000000086D64617400000000', 'hex');
      const testVideoFile = {
        buffer: videoContent,
        mimetype: 'video/mp4',
        originalname: 'test-course.mp4',
        size: videoContent.length
      };
      
      const result = await uploadCourseMaterialToCloudinary(testVideoFile, 'test-courses');
      
      this.log(`Course material upload successful: ${result.public_id}`, 'success');
      this.log(`Course material URL: ${result.secure_url}`, 'info');
      
      // Test deletion
      await deleteCourseMaterialFromCloudinary(result.public_id, 'video');
      this.log('Course material deletion successful', 'success');
      
      return true;
    } catch (error) {
      this.log(`Course material upload failed: ${error.message}`, 'error');
      return false;
    }
  }

  async testCoursePDFUpload() {
    this.log('Testing course PDF upload with upload preset...');
    
    try {
      const testFile = this.createTestPDF();
      const result = await uploadCoursePDFToCloudinary(testFile, 'test-course-materials');
      
      this.log(`Course PDF upload successful: ${result.public_id}`, 'success');
      this.log(`Course PDF URL: ${result.secure_url}`, 'info');
      
      // Test deletion
      await deleteCoursePDFFromCloudinary(result.public_id);
      this.log('Course PDF deletion successful', 'success');
      
      return true;
    } catch (error) {
      this.log(`Course PDF upload failed: ${error.message}`, 'error');
      return false;
    }
  }

  async testCloudinaryConfiguration() {
    this.log('Testing Cloudinary configuration...');
    
    try {
      // Test basic configuration
      const config = cloudinary.config();
      
      if (!config.cloud_name) {
        throw new Error('Cloud name not configured');
      }
      
      if (!config.api_key) {
        throw new Error('API key not configured');
      }
      
      if (!config.api_secret) {
        throw new Error('API secret not configured');
      }
      
      this.log('Cloudinary configuration valid', 'success');
      this.log(`Cloud name: ${config.cloud_name}`, 'info');
      
      return true;
    } catch (error) {
      this.log(`Cloudinary configuration failed: ${error.message}`, 'error');
      return false;
    }
  }

  async testUploadPresets() {
    this.log('Testing upload presets configuration...');
    
    const presets = [
      { name: 'PDF Upload Preset', env: 'CLOUDINARY_PDF_UPLOAD_PRESET' },
      { name: 'Image Upload Preset', env: 'CLOUDINARY_IMAGE_UPLOAD_PRESET' },
      { name: 'Video Upload Preset', env: 'CLOUDINARY_VIDEO_UPLOAD_PRESET' },
      { name: 'Course PDF Upload Preset', env: 'CLOUDINARY_COURSE_PDF_UPLOAD_PRESET' }
    ];
    
    let allValid = true;
    
    for (const preset of presets) {
      const value = process.env[preset.env];
      if (value) {
        this.log(`${preset.name}: ${value}`, 'success');
      } else {
        this.log(`${preset.name}: Not configured (using default)`, 'warning');
        allValid = false;
      }
    }
    
    return allValid;
  }

  async runCloudinaryTests() {
    this.log('Starting Cloudinary integration tests...', 'info');
    
    const steps = [
      { name: 'Cloudinary Configuration', test: () => this.testCloudinaryConfiguration() },
      { name: 'Upload Presets Configuration', test: () => this.testUploadPresets() },
      { name: 'PDF Upload Test', test: () => this.testPDFUpload() },
      { name: 'Image Upload Test', test: () => this.testImageUpload() },
      { name: 'Course Material Upload Test', test: () => this.testCourseMaterialUpload() },
      { name: 'Course PDF Upload Test', test: () => this.testCoursePDFUpload() }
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

    this.log(`\n=== Cloudinary Integration Test Complete ===`, 'info');
    this.log(`Passed: ${passedSteps}/${totalSteps} steps`, passedSteps === totalSteps ? 'success' : 'warning');
    
    if (passedSteps === totalSteps) {
      this.log('All Cloudinary integration tests passed!', 'success');
    } else {
      this.log('Some tests failed. Please check the logs above for details.', 'error');
    }

    this.log('\n=== Next Steps ===', 'info');
    this.log('1. Create upload presets in Cloudinary dashboard', 'info');
    this.log('2. Update environment variables with preset names', 'info');
    this.log('3. Test upload functionality in your application', 'info');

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
  const test = new CloudinaryIntegrationTest();
  test.runCloudinaryTests()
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

module.exports = CloudinaryIntegrationTest;
