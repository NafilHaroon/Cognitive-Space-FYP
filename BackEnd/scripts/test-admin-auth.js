const axios = require('axios');

async function testAdminAuth() {
  try {
    console.log('🔍 Testing admin authentication...');
    
    // Step 1: Login as admin
    console.log('\n1️⃣ Logging in as admin...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'cognitivespace74@gmail.com',
      password: 'AdminCognitiveSpace@2025'
    });
    
    console.log('✅ Login successful');
    console.log('   - Token received:', loginResponse.data.token ? 'Yes' : 'No');
    console.log('   - User UID:', loginResponse.data.user.uid);
    console.log('   - User Role:', loginResponse.data.user.role);
    
    const token = loginResponse.data.token;
    
    // Step 2: Test admin verification endpoint
    console.log('\n2️⃣ Testing admin verification endpoint...');
    console.log('   - Using token:', token.substring(0, 50) + '...');
    try {
      const verificationResponse = await axios.get('http://localhost:5000/api/admin/verification', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ Admin verification endpoint accessible');
      console.log('   - Pending verifications:', verificationResponse.data.verificationQueue?.length || 0);
      
      if (verificationResponse.data.verificationQueue?.length > 0) {
        console.log('   - Found pending verifications:');
        verificationResponse.data.verificationQueue.forEach((prof, index) => {
          console.log(`     ${index + 1}. ${prof.name} (${prof.email})`);
        });
      }
      
    } catch (error) {
      console.log('❌ Admin verification endpoint failed:');
      console.log('   - Status:', error.response?.status);
      console.log('   - Error:', error.response?.data?.error);
      console.log('   - Full error:', error.response?.data);
    }
    
    // Step 3: Test admin users endpoint
    console.log('\n3️⃣ Testing admin users endpoint...');
    try {
      const usersResponse = await axios.get('http://localhost:5000/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      console.log('✅ Admin users endpoint accessible');
      console.log('   - Total users:', usersResponse.data.users?.length || 0);
      
    } catch (error) {
      console.log('❌ Admin users endpoint failed:');
      console.log('   - Status:', error.response?.status);
      console.log('   - Error:', error.response?.data?.error);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.error || error.message);
  }
}

testAdminAuth();
