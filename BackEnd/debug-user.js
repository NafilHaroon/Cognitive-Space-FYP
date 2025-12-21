const { db, auth } = require('./config/firebase');

// Debug function to check user status
async function debugUser(email) {
  try {
    console.log('🔍 Debugging user:', email);
    
    // Check Firebase Auth
    try {
      const userRecord = await auth.getUserByEmail(email);
      console.log('✅ Firebase Auth user found:');
      console.log('  - UID:', userRecord.uid);
      console.log('  - Email:', userRecord.email);
      console.log('  - Display Name:', userRecord.displayName);
      console.log('  - Email Verified:', userRecord.emailVerified);
      console.log('  - Disabled:', userRecord.disabled);
      console.log('  - Created:', userRecord.metadata.creationTime);
      
      // Check Firestore user document
      const userDoc = await db.collection('users').doc(userRecord.uid).get();
      if (userDoc.exists) {
        console.log('✅ Firestore user document found:');
        const userData = userDoc.data();
        console.log('  - Name:', userData.name);
        console.log('  - Email:', userData.email);
        console.log('  - Role:', userData.role);
        console.log('  - Created At:', userData.createdAt);
        
        // If professional, check professional document
        if (userData.role === 'professional') {
          const professionalDoc = await db.collection('professionals').doc(userRecord.uid).get();
          if (professionalDoc.exists) {
            console.log('✅ Professional document found:');
            const professionalData = professionalDoc.data();
            console.log('  - Bio:', professionalData.bio || 'Empty');
            console.log('  - Verified:', professionalData.isVerified);
          } else {
            console.log('❌ Professional document not found');
          }
        }
      } else {
        console.log('❌ Firestore user document not found');
      }
      
    } catch (authError) {
      console.log('❌ Firebase Auth user not found:', authError.message);
    }
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  }
}

// Get email from command line argument
const email = process.argv[2];
if (!email) {
  console.log('Usage: node debug-user.js <email>');
  process.exit(1);
}

debugUser(email).then(() => {
  console.log('🎯 Debug completed');
  process.exit(0);
});
