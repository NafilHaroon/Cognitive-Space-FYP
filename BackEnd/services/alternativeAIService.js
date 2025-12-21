const axios = require('axios');

class AlternativeAIService {
  constructor() {
    this.isAvailable = true;
    this.lastError = null;
    this.errorCount = 0;
    this.maxErrors = 5;
  }

  async getResponse(userQuery) {
    try {
      console.log('🤖 Getting response from alternative AI service...');
      
      // Try multiple approaches in order of preference
      const approaches = [
        () => this.tryHuggingFaceAPI(userQuery),
        () => this.tryOpenAICompatibleAPI(userQuery),
        () => this.tryLocalLLM(userQuery)
      ];

      for (const approach of approaches) {
        try {
          const response = await approach();
          if (response && response.answer) {
            console.log('✅ Successfully got response from alternative AI');
            this.errorCount = 0;
            this.lastError = null;
            return response;
          }
        } catch (error) {
          console.log('⚠️ Approach failed, trying next:', error.message);
          continue;
        }
      }

      throw new Error('All AI approaches failed');

    } catch (error) {
      console.error('❌ Error getting alternative AI response:', error);
      
      this.errorCount++;
      this.lastError = error.message;
      
      if (this.errorCount >= this.maxErrors) {
        console.log('⚠️ Too many errors, disabling alternative AI service temporarily');
        this.isAvailable = false;
        
        setTimeout(() => {
          console.log('🔄 Re-enabling alternative AI service');
          this.isAvailable = true;
          this.errorCount = 0;
        }, 5 * 60 * 1000);
      }
      
      return this.getFallbackResponse(error.message);
    }
  }

  async tryHuggingFaceAPI(userQuery) {
    // Using Hugging Face's free inference API
    const model = 'microsoft/DialoGPT-medium';
    const apiUrl = `https://api-inference.huggingface.co/models/${model}`;
    
    const response = await axios.post(apiUrl, {
      inputs: userQuery,
      parameters: {
        max_length: 200,
        temperature: 0.7,
        do_sample: true
      }
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.HUGGINGFACE_API_KEY || 'hf_demo'}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    if (response.data && response.data[0] && response.data[0].generated_text) {
      return {
        answer: response.data[0].generated_text,
        source: 'Hugging Face AI',
        model: 'DialoGPT-medium'
      };
    }
    
    throw new Error('Invalid response from Hugging Face');
  }

  async tryOpenAICompatibleAPI(userQuery) {
    // Try OpenAI-compatible APIs (like Groq, Together AI, etc.)
    const apiUrl = process.env.OPENAI_COMPATIBLE_URL || 'https://api.openai.com/v1/chat/completions';
    const apiKey = process.env.OPENAI_COMPATIBLE_KEY || process.env.OPENAI_API_KEY;
    
    if (!apiKey) {
      throw new Error('No OpenAI-compatible API key available');
    }

    const response = await axios.post(apiUrl, {
      model: 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a compassionate mental health assistant. Provide supportive, evidence-based information while encouraging professional help when needed.'
        },
        {
          role: 'user',
          content: userQuery
        }
      ],
      max_tokens: 500,
      temperature: 0.7
    }, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    });

    if (response.data && response.data.choices && response.data.choices[0]) {
      return {
        answer: response.data.choices[0].message.content,
        source: 'OpenAI Compatible API',
        model: 'gpt-3.5-turbo'
      };
    }
    
    throw new Error('Invalid response from OpenAI-compatible API');
  }

  async tryLocalLLM(userQuery) {
    // Try local LLM endpoints (Ollama, etc.)
    const localLLMUrl = process.env.LOCAL_LLM_URL || 'http://localhost:11434/api/generate';
    
    const response = await axios.post(localLLMUrl, {
      model: 'llama2',
      prompt: `You are a mental health assistant. User: ${userQuery}\nAssistant:`,
      stream: false
    }, {
      timeout: 10000
    });

    if (response.data && response.data.response) {
      return {
        answer: response.data.response,
        source: 'Local LLM',
        model: 'llama2'
      };
    }
    
    throw new Error('Invalid response from local LLM');
  }

  getFallbackResponse(errorMessage) {
    console.log('🔄 Using fallback response due to error:', errorMessage);
    
    // Enhanced fallback responses
    const fallbackResponses = [
      {
        answer: `I understand you're looking for mental health support. While I'm experiencing technical difficulties, here are some immediate resources:\n\n1. **Book an appointment** with one of our licensed professionals on this platform\n2. **Crisis support**: Call 988 (US) or your local mental health helpline\n3. **Professional help**: Consider speaking with a therapist or counselor\n4. **Self-care**: Practice deep breathing, mindfulness, or gentle exercise\n\nYour wellbeing is important, and I encourage you to seek professional support when needed.`,
        source: 'Fallback Assistant',
        error: 'Service unavailable'
      },
      {
        answer: `I'm currently unable to process your request due to technical issues. For immediate mental health support:\n\n• **Emergency**: Call 911 or your local emergency number\n• **Crisis**: Text HOME to 741741 or call 988\n• **Professional**: Book an appointment with our verified professionals\n• **Community**: Reach out to trusted friends or family\n\nRemember, seeking help is a sign of strength, not weakness.`,
        source: 'Fallback Assistant',
        error: 'Connection failed'
      },
      {
        answer: `I apologize for the technical difficulties. Your mental health matters, and here are some ways to get support:\n\n🔹 **Immediate help**: Contact a mental health professional\n🔹 **Crisis support**: Use emergency helplines in your area\n🔹 **Self-help**: Practice grounding techniques and self-care\n🔹 **Community**: Connect with supportive people in your life\n\nYou're not alone, and help is available.`,
        source: 'Fallback Assistant',
        error: 'Service error'
      }
    ];

    // Return a random fallback response
    const randomIndex = Math.floor(Math.random() * fallbackResponses.length);
    return fallbackResponses[randomIndex];
  }

  async healthCheck() {
    try {
      // Test with a simple query
      const testResponse = await this.getResponse('Hello');
      return {
        status: 'healthy',
        message: 'Alternative AI service is working',
        serviceAvailable: this.isAvailable,
        errorCount: this.errorCount,
        lastError: this.lastError
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        message: error.message,
        serviceAvailable: this.isAvailable,
        errorCount: this.errorCount,
        lastError: this.lastError
      };
    }
  }
}

// Create singleton instance
const alternativeAIService = new AlternativeAIService();

module.exports = alternativeAIService;
