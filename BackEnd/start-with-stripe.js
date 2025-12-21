const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * AUTOMATED STARTUP SCRIPT WITH STRIPE CLI
 * 
 * This script:
 * 1. Starts Stripe CLI and gets the webhook secret
 * 2. Updates .env file automatically
 * 3. Starts the backend server
 */

class AutomatedStartup {
  constructor() {
    this.stripeProcess = null;
    this.backendProcess = null;
    this.webhookSecret = null;
  }

  async start() {
    console.log('🚀 Starting automated development environment...\n');

    try {
      // Step 1: Start Stripe CLI and capture webhook secret
      await this.startStripeCLI();
      
      // Step 2: Wait for webhook secret
      await this.waitForWebhookSecret();
      
      // Step 3: Update .env file
      await this.updateEnvFile();
      
      // Step 4: Start backend server
      await this.startBackendServer();
      
      console.log('\n✅ All services started successfully!');
      console.log('📋 Development environment ready:');
      console.log('   • Terminal 1: Backend Server (this terminal)');
      console.log('   • Terminal 2: Frontend Server');
      console.log('   • Terminal 3: Chatbot Server');
      console.log('   • Terminal 4: Stripe CLI (separate terminal)');
      
    } catch (error) {
      console.error('❌ Startup failed:', error.message);
      this.cleanup();
      process.exit(1);
    }
  }

  async startStripeCLI() {
    console.log('1️⃣ Starting Stripe CLI...');
    // Check whether `stripe` is available on PATH before attempting to spawn.
    const isWin = process.platform === 'win32';
    const checkCmd = isWin ? 'where' : 'which';

    return new Promise((resolve, reject) => {
      const checker = spawn(checkCmd, ['stripe'], { shell: true });

      let checkerOutput = '';
      checker.stdout.on('data', (d) => checkerOutput += d.toString());
      checker.stderr.on('data', (d) => checkerOutput += d.toString());

      checker.on('close', (code) => {
        if (code !== 0) {
          // Stripe CLI not found. Fail fast with actionable message but allow continuing without it.
          console.error("   Stripe CLI: 'stripe' is not recognized. Please install the Stripe CLI to use webhook forwarding.");
          console.error('   You can still run the backend without the Stripe CLI. See BackEnd/README-STRIPE.md for installation instructions.');
          // Resolve here so the startup can continue (optionally without webhook auto-setup).
          return resolve();
        }

        // Start Stripe CLI in background
        this.stripeProcess = spawn('stripe', [
          'listen',
          '--forward-to',
          'localhost:5000/api/payments/webhook'
        ], {
          stdio: ['pipe', 'pipe', 'pipe'],
          shell: true,
          cwd: __dirname
        });

        this.stripeProcess.stdout.on('data', (data) => {
          const output = data.toString();
          console.log('   Stripe CLI:', output.trim());

          // Extract webhook secret from output
          const secretMatch = output.match(/whsec_[a-zA-Z0-9_]+/);
          if (secretMatch) {
            this.webhookSecret = secretMatch[0];
            console.log(`   ✅ Webhook secret captured: ${this.webhookSecret.substring(0, 20)}...`);
          }
        });

        this.stripeProcess.stderr.on('data', (data) => {
          const output = data.toString();
          console.log('   Stripe CLI:', output.trim());

          // Extract webhook secret from stderr (Stripe CLI outputs it there)
          const secretMatch = output.match(/whsec_[a-zA-Z0-9_]+/);
          if (secretMatch) {
            this.webhookSecret = secretMatch[0];
            console.log(`   ✅ Webhook secret captured: ${this.webhookSecret.substring(0, 20)}...`);
          }
        });

        this.stripeProcess.on('close', (code) => {
          if (code !== 0) {
            console.error(`   Stripe CLI exited with code ${code}`);
          }
        });

        // Give Stripe CLI time to start
        setTimeout(resolve, 3000);
      });
    });
  }

  async waitForWebhookSecret() {
    console.log('2️⃣ Waiting for webhook secret...');
    // If Stripe CLI didn't start, skip waiting and proceed.
    if (!this.stripeProcess) {
      console.log('   No Stripe CLI process detected — skipping webhook secret wait');
      return;
    }

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Timeout waiting for webhook secret'));
      }, 10000);

      const checkSecret = () => {
        if (this.webhookSecret) {
          clearTimeout(timeout);
          resolve();
        } else {
          setTimeout(checkSecret, 500);
        }
      };

      checkSecret();
    });
  }

  async updateEnvFile() {
    console.log('3️⃣ Updating .env file...');
    
    if (!this.webhookSecret) {
      console.log('   No webhook secret available — skipping .env update');
      return;
    }
    const envPath = path.join(__dirname, '.env');
    
    try {
      let envContent = '';
      
      // Read existing .env file
      if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf8');
      }
      
      // Update or add webhook secret
      const webhookSecretLine = `STRIPE_WEBHOOK_SECRET=${this.webhookSecret}`;
      
      if (envContent.includes('STRIPE_WEBHOOK_SECRET=')) {
        // Replace existing webhook secret
        envContent = envContent.replace(
          /STRIPE_WEBHOOK_SECRET=.*/,
          webhookSecretLine
        );
      } else {
        // Add new webhook secret
        envContent += `\n${webhookSecretLine}\n`;
      }
      
      // Write updated .env file
      fs.writeFileSync(envPath, envContent);
      console.log('   ✅ .env file updated with new webhook secret');
      
    } catch (error) {
      throw new Error(`Failed to update .env file: ${error.message}`);
    }
  }

  async startBackendServer() {
    console.log('4️⃣ Starting backend server...');
    
    return new Promise((resolve, reject) => {
      this.backendProcess = spawn('npm', ['start'], {
        stdio: 'inherit',
        shell: true,
        cwd: __dirname
      });

      this.backendProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Backend server exited with code ${code}`));
        }
      });

      // Give backend time to start
      setTimeout(resolve, 2000);
    });
  }

  cleanup() {
    console.log('\n🧹 Cleaning up...');
    
    if (this.stripeProcess) {
      this.stripeProcess.kill();
    }
    
    if (this.backendProcess) {
      this.backendProcess.kill();
    }
  }

  // Handle graceful shutdown
  setupGracefulShutdown() {
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down...');
      this.cleanup();
      process.exit(0);
    });
  }
}

// Run the automated startup
if (require.main === module) {
  const startup = new AutomatedStartup();
  startup.setupGracefulShutdown();
  startup.start();
}

module.exports = AutomatedStartup;
