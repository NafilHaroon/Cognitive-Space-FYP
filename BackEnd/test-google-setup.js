require('dotenv').config();
const { testGoogleAccess, createGoogleMeet, getServiceAccountStatus } = require('./config/google');

async function testGoogleSetup() {
  console.log('🔍 Testing Google Cloud Setup...\n');
  
  // Test 1: Check environment variables
  console.log('📋 Environment Variables Check:');
  console.log(`GOOGLE_CLIENT_ID: ${process.env.GOOGLE_CLIENT_ID ? '✅ Set' : '❌ Missing'}`);
  console.log(`GOOGLE_CLIENT_SECRET: ${process.env.GOOGLE_CLIENT_SECRET ? '✅ Set' : '❌ Missing'}`);
  console.log(`GOOGLE_REDIRECT_URI: ${process.env.GOOGLE_REDIRECT_URI ? '✅ Set' : '❌ Missing'}`);
  console.log(`GOOGLE_SERVICE_ACCOUNT_EMAIL: ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ? '✅ Set' : '❌ Missing'}`);
  console.log(`GOOGLE_SERVICE_ACCOUNT_KEY_PATH: ${process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH ? '✅ Set' : '❌ Missing'}`);
  
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.log('\n❌ Missing required Google environment variables!');
    console.log('Please add these to your .env file:');
    console.log('GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com');
    console.log('GOOGLE_CLIENT_SECRET=your-google-client-secret');
    console.log('GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback');
    return;
  }
  
  console.log('\n✅ Basic Google OAuth2 environment variables are set!\n');
  
  // Test 2: Check service account status
  console.log('🔑 Service Account Status:');
  const serviceAccountStatus = getServiceAccountStatus();
  if (serviceAccountStatus.configured) {
    console.log('✅ Service Account is configured and ready for automation!');
    console.log(`   Email: ${serviceAccountStatus.email}`);
    console.log(`   Key Path: ${serviceAccountStatus.keyPath}`);
  } else {
    console.log('⚠️ Service Account not configured - limited automation available');
    console.log('   To enable full automation, add these to your .env file:');
    console.log('   GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@cognitivespace000.iam.gserviceaccount.com');
    console.log('   GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./path-to-your-service-account-key.json');
  }
  
  // Test 3: Test Google API access
  console.log('\n🌐 Testing Google Calendar API Access:');
  try {
    const accessResult = await testGoogleAccess();
    if (accessResult.success) {
      console.log(`✅ Google Calendar API access successful via ${accessResult.method}!`);
    } else {
      console.log('❌ Google Calendar API access failed!');
      console.log(`   Error: ${accessResult.error}`);
    }
  } catch (error) {
    console.log('❌ Google Calendar API test error:', error.message);
  }
  
  // Test 4: Test Google Meet creation
  console.log('\n📹 Testing Google Meet Creation:');
  try {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const endTime = new Date(tomorrow.getTime() + 60 * 60 * 1000);
    
    const meetResult = await createGoogleMeet(
      'Test Meeting - Google Setup Verification',
      tomorrow.toISOString(),
      endTime.toISOString(),
      ['test@example.com']
    );
    
    console.log('✅ Google Meet created successfully!');
    console.log(`   Meet Link: ${meetResult.meetLink}`);
    console.log(`   Event ID: ${meetResult.eventId}`);
    console.log(`   Method: ${meetResult.method}`);
    
    if (meetResult.method === 'service_account') {
      console.log('   🎉 Full automation enabled!');
    } else if (meetResult.method === 'oauth2') {
      console.log('   ⚠️ Limited automation (requires user auth)');
    } else {
      console.log('   ⚠️ Fallback mode (no calendar integration)');
    }
  } catch (error) {
    console.log('❌ Google Meet creation error:', error.message);
  }
  
  console.log('\n🎯 Google Cloud Setup Test Complete!');
  console.log('\n📝 Next Steps:');
  console.log('1. Make sure your backend is running');
  console.log('2. Test the admin endpoints:');
  console.log('   - GET /api/admin/test-google');
  console.log('   - POST /api/admin/test-meet');
  console.log('3. Try creating a booking to test the full flow');
  
  if (!serviceAccountStatus.configured) {
    console.log('\n🚀 To enable full automation:');
    console.log('1. Create a service account in Google Cloud Console');
    console.log('2. Download the JSON key file');
    console.log('3. Add the environment variables to your .env file');
    console.log('4. Restart your backend');
  }
}

// Run the test
testGoogleSetup().catch(console.error);
