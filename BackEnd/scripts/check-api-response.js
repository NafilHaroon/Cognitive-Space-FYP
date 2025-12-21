#!/usr/bin/env node

/**
 * Script to check what the admin API returns for user data
 * Usage: node scripts/check-api-response.js
 */

const { db } = require('../config/firebase');
require('dotenv').config();

async function checkApiResponse() {
  try {
    console.log('🔍 Checking what the admin API returns for user data...\n');

    // Simulate the getAllUsers endpoint
    const usersSnapshot = await db.collection('users').get();
    
    console.log(`📊 Found ${usersSnapshot.size} users\n`);

    for (const doc of usersSnapshot.docs) {
      const userData = doc.data();
      
      if (userData.email === 'fyptesting51@gmail.com') {
        console.log('👤 Victor Von Doom Data (as returned by API):');
        console.log(`  Name: ${userData.name}`);
        console.log(`  Email: ${userData.email}`);
        console.log(`  Role: ${userData.role}`);
        console.log(`  CreatedAt: ${userData.createdAt}`);
        console.log(`  CreatedAt Type: ${typeof userData.createdAt}`);
        console.log(`  CreatedAt Constructor: ${userData.createdAt?.constructor?.name}`);
        
        // Check if it's a Firestore timestamp
        if (userData.createdAt && typeof userData.createdAt.toDate === 'function') {
          console.log(`  Firestore Timestamp: ${userData.createdAt.toDate()}`);
          console.log(`  Formatted Date: ${userData.createdAt.toDate().toLocaleDateString()}`);
        }
        
        // Check if it has seconds property (alternative Firestore format)
        if (userData.createdAt && userData.createdAt.seconds) {
          console.log(`  Firestore Seconds: ${userData.createdAt.seconds}`);
          console.log(`  Date from seconds: ${new Date(userData.createdAt.seconds * 1000).toLocaleDateString()}`);
        }
        
        break;
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkApiResponse();
