#!/usr/bin/env node

/**
 * Script to check specific user data
 * Usage: node scripts/check-user-data.js
 */

const { db } = require('../config/firebase');
require('dotenv').config();

async function checkUserData() {
  try {
    console.log('🔍 Checking user data for Victor Von Doom...\n');

    // Get user by email
    const usersSnapshot = await db.collection('users')
      .where('email', '==', 'fyptesting51@gmail.com')
      .get();

    if (usersSnapshot.empty) {
      console.log('❌ User not found with email: fyptesting51@gmail.com');
      return;
    }

    const userDoc = usersSnapshot.docs[0];
    const userData = userDoc.data();
    
    console.log('👤 User Data:');
    console.log(`  Name: ${userData.name}`);
    console.log(`  Email: ${userData.email}`);
    console.log(`  Role: ${userData.role}`);
    console.log(`  CreatedAt: ${userData.createdAt} (type: ${typeof userData.createdAt})`);
    console.log(`  Specialization: ${userData.specialization}`);
    console.log(`  Categories: ${JSON.stringify(userData.categories)}`);
    console.log(`  IsVerified: ${userData.isVerified}`);
    console.log(`  VerificationStatus: ${userData.verificationStatus}`);
    console.log(`  IsActive: ${userData.isActive}`);

    // Also check professional data
    const professionalDoc = await db.collection('professionals').doc(userDoc.id).get();
    
    if (professionalDoc.exists) {
      const professionalData = professionalDoc.data();
      console.log('\n🏥 Professional Data:');
      console.log(`  IsVerified: ${professionalData.isVerified}`);
      console.log(`  Categories: ${JSON.stringify(professionalData.categories)}`);
      console.log(`  Bio: ${professionalData.bio}`);
    } else {
      console.log('\n❌ No professional data found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkUserData();
