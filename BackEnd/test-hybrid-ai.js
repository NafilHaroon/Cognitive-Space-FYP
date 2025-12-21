const globalAssistantService = require('./services/globalAssistantService');

async function testHybridAI() {
  console.log('🧪 Testing Hybrid AI Service...');
  
  try {
    // Test health check
    console.log('\n1. Testing health check...');
    const health = await globalAssistantService.healthCheck();
    console.log('Health status:', health);
    
    // Test a simple query
    console.log('\n2. Testing simple query...');
    const response = await globalAssistantService.getResponse('Hello, how are you?');
    console.log('Response:', response);
    
    // Test another query
    console.log('\n3. Testing mental health query...');
    const mentalHealthResponse = await globalAssistantService.getResponse('I feel anxious about my studies. What can I do?');
    console.log('Mental health response:', mentalHealthResponse);
    
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testHybridAI().catch(console.error);
