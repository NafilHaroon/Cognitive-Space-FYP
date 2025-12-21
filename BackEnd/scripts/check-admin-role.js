const { db } = require('../config/firebase');

async function checkAdminRole() {
  try {
    console.log('🔍 Checking admin user role in Firestore...');
    
    const adminUID = 'zyWgrIpiqLh9B2CrOC93SMY1D4J3';
    
    // Check user document
    const userDoc = await db.collection('users').doc(adminUID).get();
    
    if (!userDoc.exists) {
      console.log('❌ Admin user document not found in Firestore');
      return;
    }
    
    const userData = userDoc.data();
    console.log('✅ Admin user document found:');
    console.log('   - UID:', adminUID);
    console.log('   - Email:', userData.email);
    console.log('   - Name:', userData.name);
    console.log('   - Role:', userData.role);
    console.log('   - Created At:', userData.createdAt);
    console.log('   - Updated At:', userData.updatedAt);
    
    if (userData.role !== 'admin') {
      console.log('❌ Role mismatch! Expected: admin, Found:', userData.role);
      console.log('🔧 Fixing role...');
      
      await db.collection('users').doc(adminUID).update({
        role: 'admin',
        updatedAt: new Date()
      });
      
      console.log('✅ Role fixed to admin');
    } else {
      console.log('✅ Role is correct: admin');
    }
    
  } catch (error) {
    console.error('❌ Error checking admin role:', error);
  }
}

checkAdminRole();
