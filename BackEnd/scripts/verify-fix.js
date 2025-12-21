#!/usr/bin/env node

/**
 * Script to verify that the data fix was successful
 * Usage: node scripts/verify-fix.js
 */

const { db } = require('../config/firebase');
require('dotenv').config();

async function verifyFix() {
  try {
    console.log('🔍 Verifying data fix for Victor Von Doom...\n');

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
    
    console.log('✅ User Data Verification:');
    console.log(`  Name: ${userData.name}`);
    console.log(`  Email: ${userData.email}`);
    console.log(`  Role: ${userData.role}`);
    console.log(`  IsVerified: ${userData.isVerified}`);
    console.log(`  VerificationStatus: ${userData.verificationStatus}`);
    console.log(`  Specialization: ${userData.specialization}`);
    console.log(`  Categories: ${JSON.stringify(userData.categories)}`);
    console.log(`  IsActive: ${userData.isActive}`);
    
    // Check date formatting
    if (userData.createdAt) {
      if (typeof userData.createdAt.toDate === 'function') {
        console.log(`  CreatedAt: ${userData.createdAt.toDate().toLocaleDateString()} (Firestore Timestamp)`);
      } else if (userData.createdAt instanceof Date) {
        console.log(`  CreatedAt: ${userData.createdAt.toLocaleDateString()} (Date Object)`);
      } else {
        console.log(`  CreatedAt: ${userData.createdAt} (${typeof userData.createdAt})`);
      }
    }

    // Verify the fixes
    console.log('\n🔍 Verification Results:');
    
    const checks = [
      {
        name: 'Verification Status',
        expected: 'verified',
        actual: userData.verificationStatus,
        passed: userData.verificationStatus === 'verified'
      },
      {
        name: 'Specialization',
        expected: 'mental_health_professional',
        actual: userData.specialization,
        passed: userData.specialization === 'mental_health_professional'
      },
      {
        name: 'Categories Array',
        expected: '["mental_health_professional"]',
        actual: JSON.stringify(userData.categories),
        passed: JSON.stringify(userData.categories) === '["mental_health_professional"]'
      },
      {
        name: 'Is Verified Flag',
        expected: true,
        actual: userData.isVerified,
        passed: userData.isVerified === true
      },
      {
        name: 'Is Active Flag',
        expected: true,
        actual: userData.isActive,
        passed: userData.isActive === true
      }
    ];

    let passedCount = 0;
    checks.forEach(check => {
      const status = check.passed ? '✅' : '❌';
      console.log(`  ${status} ${check.name}: ${check.actual} ${check.passed ? '(PASS)' : `(Expected: ${check.expected})`}`);
      if (check.passed) passedCount++;
    });

    console.log(`\n📊 Summary: ${passedCount}/${checks.length} checks passed`);
    
    if (passedCount === checks.length) {
      console.log('🎉 All data fixes verified successfully!');
      console.log('\n💡 Next steps:');
      console.log('   1. Refresh the admin panel in your browser');
      console.log('   2. Click the "Refresh" button in the User Management page');
      console.log('   3. Victor Von Doom should now show:');
      console.log('      • Verification Status: Verified');
      console.log('      • Specialization: mental_health_professional');
      console.log('      • Proper join date');
    } else {
      console.log('⚠️  Some checks failed. The data might need additional fixes.');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

verifyFix();
