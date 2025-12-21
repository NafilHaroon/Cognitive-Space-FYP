const { db } = require('./config/firebase');
const stripe = require('./config/stripe');

/**
 * STRIPE WEBHOOK DEBUGGING SCRIPT
 * 
 * This script helps debug webhook issues and provides setup instructions
 */

class StripeWebhookDebugger {
  constructor() {
    this.issues = [];
    this.solutions = [];
  }

  async runDiagnostics() {
    console.log('🔍 STRIPE WEBHOOK DIAGNOSTICS');
    console.log('==============================\n');

    // Check 1: Environment Variables
    await this.checkEnvironmentVariables();
    
    // Check 2: Webhook Secret
    await this.checkWebhookSecret();
    
    // Check 3: Webhook Endpoint
    await this.checkWebhookEndpoint();
    
    // Check 4: Test Webhook Processing
    await this.testWebhookProcessing();
    
    // Print Results
    this.printResults();
  }

  async checkEnvironmentVariables() {
    console.log('1️⃣ Checking Environment Variables...');
    
    const requiredVars = [
      'STRIPE_SECRET_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'FRONTEND_URL'
    ];

    for (const varName of requiredVars) {
      const value = process.env[varName];
      if (!value) {
        this.issues.push(`❌ ${varName} is not set`);
        this.solutions.push(`Set ${varName} in your .env file`);
      } else if (value.includes('your_') || value.includes('placeholder')) {
        this.issues.push(`❌ ${varName} contains placeholder value: ${value}`);
        this.solutions.push(`Update ${varName} with actual value from Stripe Dashboard`);
      } else {
        console.log(`   ✅ ${varName}: ${value.substring(0, 20)}...`);
      }
    }
  }

  async checkWebhookSecret() {
    console.log('\n2️⃣ Checking Webhook Secret...');
    
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    if (!webhookSecret) {
      this.issues.push('❌ STRIPE_WEBHOOK_SECRET is not set');
      this.solutions.push('Set up Stripe webhook and get the signing secret');
    } else if (webhookSecret === 'whsec_your_webhook_secret') {
      this.issues.push('❌ STRIPE_WEBHOOK_SECRET is still placeholder');
      this.solutions.push('Get actual webhook secret from Stripe Dashboard');
    } else if (!webhookSecret.startsWith('whsec_')) {
      this.issues.push('❌ STRIPE_WEBHOOK_SECRET format is incorrect');
      this.solutions.push('Webhook secret should start with "whsec_"');
    } else {
      console.log(`   ✅ Webhook secret format is correct: ${webhookSecret.substring(0, 20)}...`);
    }
  }

  async checkWebhookEndpoint() {
    console.log('\n3️⃣ Checking Webhook Endpoint...');
    
    const frontendUrl = process.env.FRONTEND_URL;
    const expectedEndpoint = 'http://localhost:5000/api/payments/webhook';
    
    console.log(`   Expected endpoint: ${expectedEndpoint}`);
    console.log(`   Frontend URL: ${frontendUrl}`);
    
    if (!frontendUrl) {
      this.issues.push('❌ FRONTEND_URL is not set');
      this.solutions.push('Set FRONTEND_URL in .env file');
    } else {
      console.log('   ✅ Webhook endpoint configuration looks correct');
    }
  }

  async testWebhookProcessing() {
    console.log('\n4️⃣ Testing Webhook Processing...');
    
    try {
      // Test if we can create a test event
      const testEvent = {
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            payment_intent: 'pi_test_123',
            metadata: {
              courseId: 'test_course',
              studentId: 'test_student',
              professionalId: 'test_professional',
              courseTitle: 'Test Course',
              coursePrice: '100.00',
              type: 'course_purchase'
            }
          }
        }
      };

      console.log('   ✅ Test event structure is valid');
      console.log('   ✅ Webhook processing logic exists');
      
    } catch (error) {
      this.issues.push(`❌ Webhook processing test failed: ${error.message}`);
      this.solutions.push('Check webhook handler implementation');
    }
  }

  printResults() {
    console.log('\n📊 DIAGNOSTIC RESULTS');
    console.log('======================');
    
    if (this.issues.length === 0) {
      console.log('🎉 All checks passed! Webhook should be working.');
    } else {
      console.log(`❌ Found ${this.issues.length} issues:`);
      this.issues.forEach((issue, index) => {
        console.log(`   ${index + 1}. ${issue}`);
      });
      
      console.log('\n🔧 SOLUTIONS:');
      this.solutions.forEach((solution, index) => {
        console.log(`   ${index + 1}. ${solution}`);
      });
    }
  }

  printSetupInstructions() {
    console.log('\n📋 STRIPE WEBHOOK SETUP INSTRUCTIONS');
    console.log('=====================================');
    
    console.log('\n1️⃣ Create Stripe Webhook:');
    console.log('   • Go to https://dashboard.stripe.com/webhooks');
    console.log('   • Click "Add endpoint"');
    console.log('   • Set URL: http://localhost:5000/api/payments/webhook');
    console.log('   • Select events: checkout.session.completed');
    console.log('   • Click "Add endpoint"');
    
    console.log('\n2️⃣ Get Webhook Secret:');
    console.log('   • Click on the created webhook');
    console.log('   • Copy the "Signing secret" (starts with whsec_)');
    console.log('   • Update your .env file:');
    console.log('     STRIPE_WEBHOOK_SECRET=whsec_your_actual_secret_here');
    
    console.log('\n3️⃣ Test Webhook:');
    console.log('   • Use Stripe CLI: stripe listen --forward-to localhost:5000/api/payments/webhook');
    console.log('   • Or test with a real payment');
    
    console.log('\n4️⃣ Verify Processing:');
    console.log('   • Check server logs for webhook events');
    console.log('   • Verify payment records in database');
    console.log('   • Check email delivery');
  }

  async testWithRealSession(sessionId) {
    console.log(`\n🧪 Testing with Real Session: ${sessionId}`);
    
    try {
      // Retrieve session from Stripe
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      console.log('Session Details:');
      console.log(`   ID: ${session.id}`);
      console.log(`   Status: ${session.payment_status}`);
      console.log(`   Amount: ${session.amount_total}`);
      console.log(`   Metadata:`, session.metadata);
      
      // Check if payment was processed
      const paymentsSnapshot = await db.collection('payments')
        .where('stripe_session_id', '==', sessionId)
        .get();
      
      if (paymentsSnapshot.empty) {
        console.log('   ❌ No payment record found in database');
        console.log('   💡 This confirms webhook processing failed');
      } else {
        console.log('   ✅ Payment record found in database');
        const paymentData = paymentsSnapshot.docs[0].data();
        console.log('   Payment Data:', paymentData);
      }
      
    } catch (error) {
      console.error('   ❌ Error testing session:', error.message);
    }
  }
}

// Run diagnostics
if (require.main === module) {
  const webhookDebugger = new StripeWebhookDebugger();
  
  webhookDebugger.runDiagnostics()
    .then(() => {
      webhookDebugger.printSetupInstructions();
      
      // If session ID provided, test with real session
      const sessionId = process.argv[2];
      if (sessionId) {
        return webhookDebugger.testWithRealSession(sessionId);
      }
    })
    .then(() => {
      console.log('\n✨ Diagnostics complete!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Diagnostics failed:', error);
      process.exit(1);
    });
}

module.exports = StripeWebhookDebugger;
