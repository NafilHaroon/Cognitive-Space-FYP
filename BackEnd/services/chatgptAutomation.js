const puppeteer = require('puppeteer');

class ChatGPTAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
    this.isInitialized = false;
    this.maxRetries = 3;
    this.timeout = 30000; // 30 seconds timeout
  }

  async initialize() {
    try {
      console.log('🤖 Initializing ChatGPT automation...');
      
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding'
        ],
        ignoreDefaultArgs: ['--disable-extensions'],
        timeout: 60000
      });

      this.page = await this.browser.newPage();
      
      // Enhanced user agent and headers
      await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
      
      // Set additional headers
      await this.page.setExtraHTTPHeaders({
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      });
      
      // Set viewport
      await this.page.setViewport({ width: 1280, height: 720 });
      
      // Enable JavaScript and disable images for faster loading
      await this.page.setJavaScriptEnabled(true);
      
      // Navigate to ChatGPT with retry logic
      console.log('🌐 Navigating to ChatGPT...');
      let navigationSuccess = false;
      let attempts = 0;
      const maxAttempts = 3;
      
      while (!navigationSuccess && attempts < maxAttempts) {
        try {
          attempts++;
          console.log(`🌐 Navigation attempt ${attempts}/${maxAttempts}...`);
          
          await this.page.goto('https://chat.openai.com/', { 
            waitUntil: 'domcontentloaded',
            timeout: 30000 
          });
          
          // Wait a bit for the page to load
          await new Promise(resolve => setTimeout(resolve, 3000));
          
          // Check if we can find the input field
          const inputExists = await this.page.$('textarea[placeholder*="Message"]');
          if (inputExists) {
            navigationSuccess = true;
            console.log('✅ Successfully navigated to ChatGPT');
          } else {
            console.log('⚠️ Input field not found, retrying...');
            if (attempts < maxAttempts) {
              await new Promise(resolve => setTimeout(resolve, 5000));
            }
          }
        } catch (error) {
          console.log(`❌ Navigation attempt ${attempts} failed:`, error.message);
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 5000));
          }
        }
      }
      
      if (!navigationSuccess) {
        throw new Error('Failed to navigate to ChatGPT after multiple attempts');
      }
      
      this.isInitialized = true;
      console.log('✅ ChatGPT automation initialized successfully');
      
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize ChatGPT automation:', error);
      await this.cleanup();
      return false;
    }
  }

  async sendMessage(userQuery) {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Failed to initialize ChatGPT automation');
      }
    }

    try {
      console.log('💬 Sending message to ChatGPT:', userQuery);
      
      // Find the textarea input
      const textarea = await this.page.$('textarea[placeholder*="Message"]');
      if (!textarea) {
        throw new Error('Could not find ChatGPT input field');
      }

      // Clear any existing text and type the query
      await textarea.click();
      await textarea.evaluate(el => el.value = '');
      await textarea.type(userQuery);

      // Submit the form
      const submitButton = await this.page.$('button[data-testid="send-button"]');
      if (submitButton) {
        await submitButton.click();
      } else {
        // Fallback: press Enter
        await textarea.press('Enter');
      }

      // Wait for response
      console.log('⏳ Waiting for ChatGPT response...');
      
      // Wait for the response to appear (look for the response container)
      await this.page.waitForSelector('[data-message-author-role="assistant"]', { 
        timeout: this.timeout 
      });

      // Get the response text
      const responseElement = await this.page.$('[data-message-author-role="assistant"]');
      if (!responseElement) {
        throw new Error('Could not find ChatGPT response');
      }

      const responseText = await responseElement.evaluate(el => el.textContent);
      
      console.log('✅ Received response from ChatGPT');
      
      return {
        answer: responseText.trim(),
        source: 'ChatGPT Automation',
        model: 'ChatGPT-3.5'
      };

    } catch (error) {
      console.error('❌ Error sending message to ChatGPT:', error);
      
      // Try to reinitialize if there's an error
      if (error.message.includes('timeout') || error.message.includes('navigation')) {
        console.log('🔄 Attempting to reinitialize...');
        await this.cleanup();
        this.isInitialized = false;
        
        // Retry once
        const retryResult = await this.sendMessage(userQuery);
        return retryResult;
      }
      
      throw error;
    }
  }

  async cleanup() {
    try {
      if (this.page) {
        await this.page.close();
        this.page = null;
      }
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
      }
      this.isInitialized = false;
      console.log('🧹 ChatGPT automation cleaned up');
    } catch (error) {
      console.error('❌ Error during cleanup:', error);
    }
  }

  // Health check method
  async healthCheck() {
    try {
      if (!this.isInitialized) {
        return { status: 'not_initialized', message: 'ChatGPT automation not initialized' };
      }

      // Try to find the input field to verify we're still connected
      const textarea = await this.page.$('textarea[placeholder*="Message"]');
      if (textarea) {
        return { status: 'healthy', message: 'ChatGPT automation is working' };
      } else {
        return { status: 'unhealthy', message: 'Cannot find ChatGPT input field' };
      }
    } catch (error) {
      return { status: 'error', message: error.message };
    }
  }
}

// Create a singleton instance
const chatGPTAutomation = new ChatGPTAutomation();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down ChatGPT automation...');
  await chatGPTAutomation.cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down ChatGPT automation...');
  await chatGPTAutomation.cleanup();
  process.exit(0);
});

module.exports = chatGPTAutomation;

