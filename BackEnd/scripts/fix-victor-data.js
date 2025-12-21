#!/usr/bin/env node

/**
 * Script to specifically fix Victor Von Doom's data
 * Usage: node scripts/fix-victor-data.js
 */

const { db } = require('../config/firebase');
require('dotenv').config();

async function fixVictorData() {
  try {
    console.log('🔧 Fixing Victor Von Doom\'s data...\n');

    // Get user by email
    const usersSnapshot = await db.collection('users')
      .where('email', '==', 'fyptesting51@gmail.com')
      .get();

    if (usersSnapshot.empty) {
      console.log('❌ User not found with email: fyptesting51@gmail.com');
      return;
    }

    const userDoc = usersSnapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    console.log(`👤 Found user: ${userData.name} (${userId})`);

    // Get professional data
    const professionalDoc = await db.collection('professionals').doc(userId).get();
    
    if (!professionalDoc.exists) {
      console.log('❌ No professional data found');
      return;
    }

    const professionalData = professionalDoc.data();
    console.log(`🏥 Professional categories: ${JSON.stringify(professionalData.categories)}`);

    // Prepare user updates
    const userUpdateData = {
      categories: professionalData.categories,
      specialization: professionalData.categories && professionalData.categories.length > 0 
        ? professionalData.categories[0] 
        : null,
      verificationStatus: 'verified', // Since isVerified is true
      bio: professionalData.bio,
      updatedAt: new Date()
    };

    // Fix createdAt if it's a Firestore timestamp
    if (userData.createdAt && typeof userData.createdAt.toDate === 'function') {
      userUpdateData.createdAt = userData.createdAt.toDate();
      console.log('📅 Converting Firestore timestamp to Date');
    }

    console.log('\n📝 Updating user data:');
    console.log(`  Categories: ${JSON.stringify(userUpdateData.categories)}`);
    console.log(`  Specialization: ${userUpdateData.specialization}`);
    console.log(`  VerificationStatus: ${userUpdateData.verificationStatus}`);
    console.log(`  Bio: ${userUpdateData.bio ? 'Updated' : 'No change'}`);

    // Update user document
    await db.collection('users').doc(userId).update(userUpdateData);
    console.log('\n✅ User data updated successfully!');

    // Verify the update
    const updatedUserDoc = await db.collection('users').doc(userId).get();
    const updatedUserData = updatedUserDoc.data();
    
    console.log('\n🔍 Verification - Updated user data:');
    console.log(`  Specialization: ${updatedUserData.specialization}`);
    console.log(`  Categories: ${JSON.stringify(updatedUserData.categories)}`);
    console.log(`  VerificationStatus: ${updatedUserData.verificationStatus}`);
    console.log(`  CreatedAt: ${updatedUserData.createdAt} (type: ${typeof updatedUserData.createdAt})`);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

fixVictorData();
