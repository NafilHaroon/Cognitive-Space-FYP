#!/usr/bin/env node

/**
 * Script to create demo accounts for Cognitive Space
 * Usage: node scripts/create-demo-accounts.js
 */

const { admin, db, auth } = require('../config/firebase');
require('dotenv').config();

const DEMO_ACCOUNTS = [
  {
    email: 'student@demo.com',
    password: 'password123',
    name: 'Demo Student',
    role: 'student',
    firstName: 'Demo',
    lastName: 'Student',
    bio: 'I am a demo student account for testing purposes.'
  },
  {
    email: 'professional@demo.com',
    password: 'password123',
    name: 'Demo Professional',
    role: 'professional',
    firstName: 'Demo',
    lastName: 'Professional',
    bio: 'I am a licensed mental health professional with expertise in cognitive psychology and therapy.',
    verified: true
  },
  {
    email: 'admin@demo.com',
    password: 'password123',
    name: 'Demo Admin',
    role: 'admin',
    firstName: 'Demo',
    lastName: 'Admin',
    bio: 'I am a demo admin account for testing purposes.'
  }
];

async function createDemoAccounts() {
  try {
    console.log('🚀 Creating demo accounts for Cognitive Space...\n');

    for (const account of DEMO_ACCOUNTS) {
      console.log(`📧 Creating ${account.role} account: ${account.email}`);
      
      // Step 1: Create user in Firebase Auth
      let userRecord;
      try {
        userRecord = await auth.createUser({
          email: account.email,
          password: account.password,
          displayName: account.name,
          emailVerified: true
        });
        console.log(`✅ User created with UID: ${userRecord.uid}`);
      } catch (error) {
        if (error.code === 'auth/email-already-exists') {
          console.log('📧 User already exists in Authentication, getting user record...');
          userRecord = await auth.getUserByEmail(account.email);
          console.log(`✅ Found existing user with UID: ${userRecord.uid}`);
        } else {
          console.error(`❌ Error creating user: ${error.message}`);
          continue;
        }
      }

      // Step 2: Create/Update user document in Firestore
      const userData = {
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        name: account.name,
        role: account.role,
        bio: account.bio,
        verified: account.verified || false,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        profilePicture: '',
        phoneNumber: '',
        lastLogin: null
      };

      await db.collection('users').doc(userRecord.uid).set(userData, { merge: true });
      console.log(`✅ ${account.role} user document created/updated in Firestore`);

      // Step 3: Set custom claims for role
      const customClaims = { role: account.role };
      if (account.role === 'admin') {
        customClaims.admin = true;
      }
      if (account.role === 'professional') {
        customClaims.professional = true;
      }
      if (account.role === 'student') {
        customClaims.student = true;
      }

      await auth.setCustomUserClaims(userRecord.uid, customClaims);
      console.log(`✅ ${account.role} custom claims set`);

      console.log(`✅ ${account.role} account setup completed\n`);
    }

    console.log('🎉 All demo accounts setup completed successfully!');
    console.log('\n📋 Demo Login Details:');
    console.log('   Student: student@demo.com / password123');
    console.log('   Professional: professional@demo.com / password123');
    console.log('   Admin: admin@demo.com / password123');
    console.log('\n🔗 Login at: http://localhost:5173/login (when frontend is running)');

  } catch (error) {
    console.error('❌ Error creating demo accounts:', error);
    if (error.code) {
      console.error(`Error code: ${error.code}`);
    }
    process.exit(1);
  }
}

async function main() {
  try {
    await createDemoAccounts();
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

module.exports = { createDemoAccounts }; 