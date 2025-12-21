const globalAssistantService = require('./services/globalAssistantService');

async function testChatGPTAutomation() {
  console.log('🧪 Testing ChatGPT Automation...');
  
  try {
    // Test health check
    console.log('\n1. Testing health check...');
    const health = await globalAssistantService.healthCheck();
    console.log('Health status:', health);
    
    // Test initialization
    console.log('\n2. Testing initialization...');
    const initialized = await globalAssistantService.initialize();
    console.log('Initialized:', initialized);
    
    if (initialized) {
      // Test a simple query
      console.log('\n3. Testing simple query...');
      const response = await globalAssistantService.getResponse('Hello, how are you?');
      console.log('Response:', response);
      
      // Test another query
      console.log('\n4. Testing mental health query...');
      const mentalHealthResponse = await globalAssistantService.getResponse('I feel anxious about my studies. What can I do?');
      console.log('Mental health response:', mentalHealthResponse);
    }
    
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    // Cleanup
    console.log('\n🧹 Cleaning up...');
    await globalAssistantService.cleanup();
    console.log('✅ Cleanup completed');
  }
}

// Run the test
testChatGPTAutomation().catch(console.error);

