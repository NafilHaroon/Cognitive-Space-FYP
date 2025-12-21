#!/usr/bin/env node

/**
 * Script to fix user data synchronization issues
 * This script will:
 * 1. Fix verification status for approved professionals
 * 2. Add specialization data from categories
 * 3. Ensure proper date formatting
 * Usage: node scripts/fix-user-data.js
 */

const { db } = require('../config/firebase');
require('dotenv').config();

async function fixUserData() {
  try {
    console.log('🔧 Starting user data fix process...\n');

    // Get all users
    const usersSnapshot = await db.collection('users').get();
    console.log(`📊 Found ${usersSnapshot.size} users to process\n`);

    let fixedCount = 0;
    let errorCount = 0;

    for (const userDoc of usersSnapshot.docs) {
      try {
        const userData = userDoc.data();
        const userId = userDoc.id;
        
        console.log(`👤 Processing user: ${userData.name} (${userData.email})`);

        let needsUpdate = false;
        const updateData = {};

        // 1. Fix verification status for professionals
        if (userData.role === 'professional') {
          // Check if professional is verified in professionals collection
          const professionalDoc = await db.collection('professionals').doc(userId).get();
          
          if (professionalDoc.exists) {
            const professionalData = professionalDoc.data();
            
            // If professional is verified but user record shows pending
            if (professionalData.isVerified && (!userData.isVerified || userData.verificationStatus !== 'verified')) {
              updateData.isVerified = true;
              updateData.verificationStatus = 'verified';
              updateData.verified_at = professionalData.verified_at || new Date();
              needsUpdate = true;
              console.log(`  ✅ Fixed verification status`);
            }
          }
        }

        // 2. Fix specialization data
        if (userData.categories && userData.categories.length > 0 && !userData.specialization) {
          updateData.specialization = userData.categories[0];
          needsUpdate = true;
          console.log(`  ✅ Added specialization: ${userData.categories[0]}`);
        }

        // 3. Fix missing fields
        if (!userData.isActive) {
          updateData.isActive = true;
          needsUpdate = true;
          console.log(`  ✅ Set active status`);
        }

        if (!userData.verificationStatus && userData.role === 'professional') {
          updateData.verificationStatus = userData.isVerified ? 'verified' : 'pending';
          needsUpdate = true;
          console.log(`  ✅ Set verification status`);
        }

        // 4. Fix date formatting issues
        if (userData.createdAt && typeof userData.createdAt.toDate === 'function') {
          // Convert Firestore timestamp to Date
          updateData.createdAt = userData.createdAt.toDate();
          needsUpdate = true;
          console.log(`  ✅ Fixed createdAt date`);
        }

        // Apply updates if needed
        if (needsUpdate) {
          updateData.updatedAt = new Date();
          await db.collection('users').doc(userId).update(updateData);
          console.log(`  💾 Updated user record`);
          fixedCount++;
        } else {
          console.log(`  ⏭️  No updates needed`);
        }

        console.log(''); // Empty line for readability

      } catch (userError) {
        console.error(`❌ Error processing user ${userData.name}:`, userError.message);
        errorCount++;
      }
    }

    console.log('🎉 User data fix process completed!');
    console.log(`✅ Fixed: ${fixedCount} users`);
    console.log(`❌ Errors: ${errorCount} users`);
    
    // Summary
    if (fixedCount > 0) {
      console.log('\n📋 Summary of fixes applied:');
      console.log('   • Verification status synchronized between users and professionals collections');
      console.log('   • Specialization data added from categories');
      console.log('   • Missing isActive and verificationStatus fields added');
      console.log('   • Date formatting issues resolved');
    }

  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

async function main() {
  try {
    await fixUserData();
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

module.exports = { fixUserData };
