#!/usr/bin/env node

/**
 * Script to test the admin API endpoint and check date formatting
 * Usage: node scripts/test-api-endpoint.js
 */

// Use built-in fetch (Node.js 18+)

async function testApiEndpoint() {
  try {
    console.log('🔍 Testing admin API endpoint...\n');

    // Test the getAllUsers endpoint
    const response = await fetch('http://localhost:5000/api/admin/users');
    
    if (!response.ok) {
      console.error('❌ API request failed:', response.status, response.statusText);
      return;
    }

    const data = await response.json();
    console.log(`📊 API Response: Found ${data.users.length} users\n`);

    // Find Victor Von Doom
    const victor = data.users.find(user => user.email === 'fyptesting51@gmail.com');
    
    if (victor) {
      console.log('👤 Victor Von Doom Data (from API):');
      console.log(`  Name: ${victor.name}`);
      console.log(`  Email: ${victor.email}`);
      console.log(`  Role: ${victor.role}`);
      console.log(`  CreatedAt: ${victor.createdAt}`);
      console.log(`  CreatedAt Type: ${typeof victor.createdAt}`);
      console.log(`  CreatedAt Constructor: ${victor.createdAt?.constructor?.name}`);
      console.log(`  Is Date: ${victor.createdAt instanceof Date}`);
      
      if (victor.createdAt instanceof Date) {
        console.log(`  Formatted Date: ${victor.createdAt.toLocaleDateString()}`);
        console.log('✅ Date is properly formatted!');
      } else {
        console.log('❌ Date is not a JavaScript Date object');
      }
    } else {
      console.log('❌ Victor Von Doom not found in API response');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testApiEndpoint();
