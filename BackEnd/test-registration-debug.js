const axios = require('axios');

// Test registration data
const testRegistrationData = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'test@example.com',
  password: 'password123',
  confirmPassword: 'password123',
  role: 'professional',
  phone: '1234567890',
  bio: 'Test professional bio',
  categories: ['mental_health_professional']
};

async function testRegistration() {
  try {
    console.log('Testing registration with data:', JSON.stringify(testRegistrationData, null, 2));
    
    const response = await axios.post('http://localhost:5000/api/auth/register', testRegistrationData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Registration successful:', response.data);
  } catch (error) {
    console.log('❌ Registration failed:');
    console.log('Status:', error.response?.status);
    console.log('Error:', error.response?.data);
    console.log('Full error:', error.message);
  }
}

// Test with different category combinations
async function testCategoryCombinations() {
  const testCases = [
    {
      name: 'Mental Health Professional only',
      categories: ['mental_health_professional']
    },
    {
      name: 'Psychologist only',
      categories: ['psychologist']
    },
    {
      name: 'Multiple categories (should fail)',
      categories: ['psychologist', 'psychiatrist']
    },
    {
      name: 'Mental Health Professional with others (should fail)',
      categories: ['mental_health_professional', 'psychologist']
    },
    {
      name: 'Empty categories (should fail)',
      categories: []
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n--- Testing: ${testCase.name} ---`);
    
    const testData = {
      ...testRegistrationData,
      email: `test${Date.now()}@example.com`, // Unique email for each test
      categories: testCase.categories
    };

    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', testData, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      console.log('✅ Success:', response.data.message);
    } catch (error) {
      console.log('❌ Failed:', error.response?.data?.error || error.message);
    }
  }
}

// Run tests
async function runTests() {
  console.log('🚀 Starting registration debug tests...\n');
  
  await testRegistration();
  await testCategoryCombinations();
  
  console.log('\n✅ Tests completed!');
}

runTests().catch(console.error);
