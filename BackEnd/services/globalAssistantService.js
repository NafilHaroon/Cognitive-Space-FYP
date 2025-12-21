const chatGPTAutomation = require('./chatgptAutomation');
const alternativeAIService = require('./alternativeAIService');
const simpleFallbackService = require('./simpleFallbackService');

class GlobalAssistantService {
  constructor() {
    this.isAvailable = true;
    this.lastError = null;
    this.errorCount = 0;
    this.maxErrors = 5;
    this.preferredService = 'chatgpt'; // 'chatgpt' or 'alternative'
  }

  async getResponse(userQuery) {
    try {
      console.log('🤖 Getting response from global assistant...');
      
      // Check if service is available
      if (!this.isAvailable) {
        return this.getFallbackResponse('Service temporarily unavailable');
      }

      // Try ChatGPT automation first if it's the preferred service
      if (this.preferredService === 'chatgpt') {
        try {
          console.log('🔄 Trying ChatGPT automation...');
          const response = await chatGPTAutomation.sendMessage(userQuery);
          
          // Reset error count on success
          this.errorCount = 0;
          this.lastError = null;
          
          console.log('✅ Successfully got response from ChatGPT');
          return response;
        } catch (error) {
          console.log('⚠️ ChatGPT automation failed, trying alternative AI...');
          this.preferredService = 'alternative';
        }
      }

      // Try alternative AI service
      if (this.preferredService === 'alternative') {
        try {
          console.log('🔄 Trying alternative AI service...');
          const response = await alternativeAIService.getResponse(userQuery);
          
          // Reset error count on success
          this.errorCount = 0;
          this.lastError = null;
          
          console.log('✅ Successfully got response from alternative AI');
          return response;
        } catch (error) {
          console.log('⚠️ Alternative AI failed, trying ChatGPT automation...');
          this.preferredService = 'chatgpt';
        }
      }

      // If both fail, try simple fallback
      console.log('🔄 Both AI services failed, trying simple fallback...');
      try {
        const response = await simpleFallbackService.getResponse(userQuery);
        console.log('✅ Successfully got response from simple fallback');
        return response;
      } catch (error) {
        console.log('❌ Simple fallback also failed');
        throw new Error('All AI services failed');
      }

    } catch (error) {
      console.error('❌ Error getting AI response:', error);
      
      this.errorCount++;
      this.lastError = error.message;
      
      // Disable service if too many errors
      if (this.errorCount >= this.maxErrors) {
        console.log('⚠️ Too many errors, disabling global assistant temporarily');
        this.isAvailable = false;
        
        // Re-enable after 5 minutes
        setTimeout(() => {
          console.log('🔄 Re-enabling global assistant');
          this.isAvailable = true;
          this.errorCount = 0;
        }, 5 * 60 * 1000);
      }
      
      return this.getFallbackResponse(error.message);
    }
  }

  getFallbackResponse(errorMessage) {
    console.log('🔄 Using fallback response due to error:', errorMessage);
    
    // Enhanced fallback responses based on error type
    if (errorMessage.includes('timeout') || errorMessage.includes('navigation')) {
      return {
        answer: `I'm currently experiencing connection issues. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed. I'll be back online shortly.`,
        source: 'Connection Issue Assistant',
        error: 'Connection timeout'
      };
    }
    
    if (errorMessage.includes('quota') || errorMessage.includes('rate limit')) {
      return {
        answer: `I'm currently experiencing high demand and my daily capacity has been reached. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed. I'll be back online tomorrow with fresh capacity.`,
        source: 'Capacity Limited Assistant',
        error: 'Capacity exceeded'
      };
    }
    
    // Generic fallback
    return {
      answer: `I apologize, but I'm experiencing technical difficulties right now. For immediate mental health support, please consider:\n\n1. Booking an appointment with one of our licensed professionals\n2. Contacting a mental health helpline (988 in the US)\n3. Speaking with a trusted friend or family member\n\nYour wellbeing is important, and I encourage you to seek professional support when needed.`,
      source: 'Fallback Assistant',
      error: errorMessage
    };
  }

  async healthCheck() {
    try {
      const chatGPTHealth = await chatGPTAutomation.healthCheck();
      const alternativeHealth = await alternativeAIService.healthCheck();
      
      return {
        status: this.isAvailable ? 'healthy' : 'unhealthy',
        message: `ChatGPT: ${chatGPTHealth.status}, Alternative: ${alternativeHealth.status}`,
        serviceAvailable: this.isAvailable,
        preferredService: this.preferredService,
        errorCount: this.errorCount,
        lastError: this.lastError,
        chatGPTStatus: chatGPTHealth.status,
        alternativeStatus: alternativeHealth.status
      };
    } catch (error) {
      return {
        status: 'error',
        message: error.message,
        serviceAvailable: this.isAvailable,
        preferredService: this.preferredService,
        errorCount: this.errorCount,
        lastError: this.lastError
      };
    }
  }

  async initialize() {
    try {
      console.log('🚀 Initializing Global Assistant Service...');
      const initialized = await chatGPTAutomation.initialize();
      
      if (initialized) {
        console.log('✅ Global Assistant Service initialized successfully');
        this.isAvailable = true;
        this.errorCount = 0;
        this.lastError = null;
        return true;
      } else {
        console.log('❌ Failed to initialize Global Assistant Service');
        this.isAvailable = false;
        return false;
      }
    } catch (error) {
      console.error('❌ Error initializing Global Assistant Service:', error);
      this.isAvailable = false;
      this.lastError = error.message;
      return false;
    }
  }

  async cleanup() {
    try {
      console.log('🧹 Cleaning up Global Assistant Service...');
      await chatGPTAutomation.cleanup();
      this.isAvailable = false;
      console.log('✅ Global Assistant Service cleaned up');
    } catch (error) {
      console.error('❌ Error cleaning up Global Assistant Service:', error);
    }
  }
}

// Create singleton instance
const globalAssistantService = new GlobalAssistantService();

// Initialize on startup
globalAssistantService.initialize().catch(error => {
  console.error('❌ Failed to initialize Global Assistant Service on startup:', error);
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down Global Assistant Service...');
  await globalAssistantService.cleanup();
});

process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down Global Assistant Service...');
  await globalAssistantService.cleanup();
});

module.exports = globalAssistantService;

