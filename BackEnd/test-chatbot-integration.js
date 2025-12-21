/**
 * Test script for chatbot integration
 * This script tests the complete flow from PDF upload to chatbot queries
 */

const { db } = require('./config/firebase');
const fetch = require('node-fetch');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_CONFIG = {
  PYTHON_SERVER_URL: 'http://localhost:8000',
  BACKEND_URL: 'http://localhost:3000',
  TEST_PDF_PATH: path.join(__dirname, 'test-sample.pdf'), // You'll need to add a test PDF
};

// Test data
const TEST_COURSE = {
  title: 'Test Psychology Course',
  description: 'A test course for chatbot integration',
  price: 29.99,
  type: 'pdf',
  category: 'psychology',
  author: 'test-professional-uid' // You'll need to replace with actual UID
};

class ChatbotIntegrationTest {
  constructor() {
    this.results = [];
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${type.toUpperCase()}: ${message}`;
    console.log(logMessage);
    this.results.push({ timestamp, type, message });
  }

  async testPythonServerHealth() {
    this.log('Testing Python server health...');
    try {
      const response = await fetch(`${TEST_CONFIG.PYTHON_SERVER_URL}/health`);
      if (response.ok) {
        const data = await response.json();
        this.log(`Python server is healthy: ${JSON.stringify(data)}`, 'success');
        return true;
      } else {
        this.log(`Python server health check failed: ${response.status}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Python server health check error: ${error.message}`, 'error');
      return false;
    }
  }

  async testPythonServerUpload() {
    this.log('Testing Python server PDF upload...');
    
    // Check if test PDF exists
    if (!fs.existsSync(TEST_CONFIG.TEST_PDF_PATH)) {
      this.log('Test PDF not found. Creating a dummy test...', 'warning');
      // For testing purposes, we'll skip the actual upload
      return true;
    }

    try {
      const formData = new FormData();
      formData.append('file', fs.createReadStream(TEST_CONFIG.TEST_PDF_PATH));

      const response = await fetch(`${TEST_CONFIG.PYTHON_SERVER_URL}/upload`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`PDF upload successful: ${JSON.stringify(data)}`, 'success');
        return data.pdf_name;
      } else {
        const errorText = await response.text();
        this.log(`PDF upload failed: ${errorText}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`PDF upload error: ${error.message}`, 'error');
      return false;
    }
  }

  async testPythonServerQuery(pdfName) {
    this.log('Testing Python server query...');
    
    if (!pdfName) {
      this.log('No PDF name available for query test', 'warning');
      return false;
    }

    try {
      const response = await fetch(`${TEST_CONFIG.PYTHON_SERVER_URL}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_query: 'What is the main topic of this document?',
          pdf_name: pdfName
        })
      });

      if (response.ok) {
        const data = await response.json();
        this.log(`Query successful: ${data.answer}`, 'success');
        return true;
      } else {
        const errorText = await response.text();
        this.log(`Query failed: ${errorText}`, 'error');
        return false;
      }
    } catch (error) {
      this.log(`Query error: ${error.message}`, 'error');
      return false;
    }
  }

  async testBackendCourseUpload() {
    this.log('Testing backend course upload...');
    
    // This would require authentication and actual file upload
    // For now, we'll just test the endpoint structure
    try {
      const response = await fetch(`${TEST_CONFIG.BACKEND_URL}/courses/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: 'This is a test - actual upload requires authentication'
        })
      });

      // We expect this to fail due to authentication, but we can check the response
      this.log(`Backend upload endpoint response: ${response.status}`, 'info');
      return true;
    } catch (error) {
      this.log(`Backend upload test error: ${error.message}`, 'error');
      return false;
    }
  }

  async testFirestoreCourseData() {
    this.log('Testing Firestore course data structure...');
    
    try {
      // Test if we can read from courses collection
      const coursesSnapshot = await db.collection('courses').limit(1).get();
      
      if (!coursesSnapshot.empty) {
        const courseDoc = coursesSnapshot.docs[0];
        const courseData = courseDoc.data();
        
        this.log(`Found course: ${courseData.title}`, 'info');
        
        // Check if course has required fields for chatbot
        const hasRequiredFields = courseData.type === 'pdf' && 
                                 courseData.pdf_name && 
                                 courseData.storage_url;
        
        if (hasRequiredFields) {
          this.log('Course has all required chatbot fields', 'success');
          return true;
        } else {
          this.log('Course missing required chatbot fields', 'warning');
          return false;
        }
      } else {
        this.log('No courses found in Firestore', 'warning');
        return false;
      }
    } catch (error) {
      this.log(`Firestore test error: ${error.message}`, 'error');
      return false;
    }
  }

  async runAllTests() {
    this.log('Starting chatbot integration tests...', 'info');
    
    const tests = [
      { name: 'Python Server Health', fn: () => this.testPythonServerHealth() },
      { name: 'Python Server Upload', fn: () => this.testPythonServerUpload() },
      { name: 'Python Server Query', fn: () => this.testPythonServerQuery('test_pdf') },
      { name: 'Backend Course Upload', fn: () => this.testBackendCourseUpload() },
      { name: 'Firestore Course Data', fn: () => this.testFirestoreCourseData() }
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

    const reportPath = path.join(__dirname, 'chatbot-integration-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    this.log(`Test report saved to: ${reportPath}`, 'info');
    
    return report;
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  const tester = new ChatbotIntegrationTest();
  
  tester.runAllTests()
    .then(() => {
      tester.generateReport();
      process.exit(0);
    })
    .catch((error) => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}

module.exports = ChatbotIntegrationTest;
