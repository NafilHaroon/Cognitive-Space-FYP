#!/usr/bin/env node

/**
 * Script to create admin user for Cognitive Space
 * Usage: node scripts/create-admin.js
 */

const { admin, db, auth } = require('../config/firebase');
require('dotenv').config();

const ADMIN_EMAIL = 'cognitivespace74@gmail.com';
const ADMIN_PASSWORD = 'AdminCognitiveSpace@2025'; // Change this to a secure password
const ADMIN_NAME = 'Cognitive Space Admin';

async function createAdminUser() {
  try {
    console.log('🚀 Creating admin user for Cognitive Space...\n');

    // Step 1: Create user in Firebase Auth
    console.log('📧 Creating user in Firebase Authentication...');
    let userRecord;
    try {
      userRecord = await auth.createUser({
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        displayName: ADMIN_NAME,
        emailVerified: true
      });
      console.log(`✅ User created with UID: ${userRecord.uid}`);
    } catch (error) {
      if (error.code === 'auth/email-already-exists') {
        console.log('📧 User already exists in Authentication, getting user record...');
        userRecord = await auth.getUserByEmail(ADMIN_EMAIL);
        console.log(`✅ Found existing user with UID: ${userRecord.uid}`);
      } else {
        throw error;
      }
    }

    // Step 2: Create/Update user document in Firestore
    console.log('\n📝 Creating user document in Firestore...');
    const userData = {
      email: ADMIN_EMAIL,
      name: ADMIN_NAME,
      role: 'admin',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      profilePicture: '',
      phoneNumber: '',
      lastLogin: null
    };

    await db.collection('users').doc(userRecord.uid).set(userData, { merge: true });
    console.log('✅ Admin user document created/updated in Firestore');

    // Step 3: Set custom claims for admin role
    console.log('\n🔐 Setting admin custom claims...');
    await auth.setCustomUserClaims(userRecord.uid, { 
      role: 'admin',
      admin: true 
    });
    console.log('✅ Admin custom claims set');

    // Step 4: Verify the setup
    console.log('\n🔍 Verifying admin setup...');
    const userDoc = await db.collection('users').doc(userRecord.uid).get();
    if (userDoc.exists) {
      const data = userDoc.data();
      console.log(`✅ Admin user verified:`);
      console.log(`   - Email: ${data.email}`);
      console.log(`   - Name: ${data.name}`);
      console.log(`   - Role: ${data.role}`);
      console.log(`   - UID: ${userRecord.uid}`);
    }

    console.log('\n🎉 Admin user setup completed successfully!');
    console.log('\n📋 Admin Login Details:');
    console.log(`   Email: ${ADMIN_EMAIL}`);
    console.log(`   Password: ${ADMIN_PASSWORD}`);
    console.log(`   UID: ${userRecord.uid}`);
    console.log('\n⚠️  IMPORTANT: Change the password after first login!');
    console.log('🔗 Login at: http://localhost:5173/login (when frontend is running)');

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    if (error.code) {
      console.error(`Error code: ${error.code}`);
    }
    process.exit(1);
  }
}

async function main() {
  try {
    await createAdminUser();
    process.exit(0);
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

// Run the script
if (require.main === module) {
  main();
}

module.exports = { createAdminUser };
