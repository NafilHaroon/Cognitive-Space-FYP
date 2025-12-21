const { auth } = require('../config/firebase');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    console.log('🔍 Auth Debug - Authorization header:', authHeader);
    
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    console.log('🔍 Auth Debug - Extracted token:', token ? `Present (${token.substring(0, 50)}...)` : 'Missing');
    console.log('🔍 Auth Debug - Token length:', token ? token.length : 0);

    if (!token) {
      console.log('❌ Auth Debug - No token provided');
      return res.status(401).json({ error: 'Access token required' });
    }

    let decodedToken;
    
    try {
      // First, try to verify as Firebase ID token (RS256)
      decodedToken = await auth.verifyIdToken(token);
      console.log('✅ Auth Debug - Firebase ID token verified successfully:', {
        uid: decodedToken.uid,
        email: decodedToken.email
      });
      
      // Get user data from Firestore to get role
      const { db } = require('../config/firebase');
      const userDoc = await db.collection('users').doc(decodedToken.uid).get();
      
      if (!userDoc.exists) {
        console.log('❌ Auth Debug - User not found in Firestore');
        return res.status(404).json({ error: 'User not found' });
      }
      
      const userData = userDoc.data();
      
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        role: userData.role,
        name: decodedToken.email.split('@')[0]
      };
      
    } catch (firebaseError) {
      console.log('⚠️ Auth Debug - Firebase ID token verification failed:', firebaseError.message);
      
      // Check if it's a custom token error
      if (firebaseError.message.includes('custom token')) {
        try {
          // TEMPORARY: For old Firebase custom tokens, decode without verification
          const jwt = require('jsonwebtoken');
          
          // Decode without verification to get the payload
          const decodedPayload = jwt.decode(token, { complete: true });
          
          if (!decodedPayload || !decodedPayload.payload) {
            throw new Error('Invalid token format');
          }
          
          const payload = decodedPayload.payload;
          
          console.log('✅ Auth Debug - Firebase custom token decoded (temporary bypass):', {
            uid: payload.uid
          });
          
          // Get user data from Firestore to get role and email
          const { db } = require('../config/firebase');
          const userDoc = await db.collection('users').doc(payload.uid).get();
          
          if (!userDoc.exists) {
            console.log('❌ Auth Debug - User not found in Firestore');
            return res.status(404).json({ error: 'User not found' });
          }
          
          const userData = userDoc.data();
          
          req.user = {
            uid: payload.uid,
            email: userData.email,
            role: userData.role,
            name: userData.email ? userData.email.split('@')[0] : 'User'
          };
          
        } catch (customTokenError) {
          console.log('⚠️ Auth Debug - Firebase custom token verification failed, trying JWT...');
          
          try {
            // If Firebase verification fails, try JWT verification (HS256)
            const jwt = require('jsonwebtoken');
            const JWT_SECRET = process.env.JWT_SECRET || 'cognitivespace-secret-key-2025';
            
            decodedToken = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
            console.log('✅ Auth Debug - JWT token verified successfully:', {
              uid: decodedToken.uid,
              email: decodedToken.email,
              role: decodedToken.role
            });
            
            req.user = {
              uid: decodedToken.uid,
              email: decodedToken.email,
              role: decodedToken.role,
              name: decodedToken.email.split('@')[0]
            };
            
          } catch (jwtError) {
            console.log('❌ Auth Debug - All token verifications failed:', {
              firebaseError: firebaseError.message,
              customTokenError: customTokenError.message,
              jwtError: jwtError.message
            });
            throw jwtError; // This will be caught by the outer catch block
          }
        }
      } else {
        // If it's not a custom token error, try JWT verification
        try {
          const jwt = require('jsonwebtoken');
          const JWT_SECRET = process.env.JWT_SECRET || 'cognitivespace-secret-key-2025';
          
          decodedToken = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
          console.log('✅ Auth Debug - JWT token verified successfully:', {
            uid: decodedToken.uid,
            email: decodedToken.email,
            role: decodedToken.role
          });
          
          req.user = {
            uid: decodedToken.uid,
            email: decodedToken.email,
            role: decodedToken.role,
            name: decodedToken.email.split('@')[0]
          };
          
        } catch (jwtError) {
          console.log('❌ Auth Debug - Both token verifications failed:', {
            firebaseError: firebaseError.message,
            jwtError: jwtError.message
          });
          throw jwtError; // This will be caught by the outer catch block
        }
      }
    }

    next();
  } catch (error) {
    console.error('❌ Auth Debug - Token verification error:', error.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

// Middleware to check if user has specific role
const requireRole = (role) => {
  return async (req, res, next) => {
    try {
      console.log('🔍 Role Debug - Checking role:', role, 'for user:', req.user.uid);
      
      const { db } = require('../config/firebase');
      
      // Get user document from Firestore
      const userDoc = await db.collection('users').doc(req.user.uid).get();
      
      if (!userDoc.exists) {
        console.log('❌ Role Debug - User document not found:', req.user.uid);
        return res.status(404).json({ error: 'User not found' });
      }

      const userData = userDoc.data();
      console.log('🔍 Role Debug - User data from Firestore:', { uid: req.user.uid, role: userData.role });
      
      if (userData.role !== role) {
        console.log('❌ Role Debug - Role mismatch:', { expected: role, actual: userData.role });
        return res.status(403).json({ error: `Access denied. ${role} role required.` });
      }

      console.log('✅ Role Debug - Role verified successfully:', userData.role);
      req.user.role = userData.role;
      next();
    } catch (error) {
      console.error('❌ Role Debug - Role verification error:', error);
      return res.status(500).json({ error: 'Error verifying user role' });
    }
  };
};

// Middleware to check if user is a verified professional
const requireVerifiedProfessional = async (req, res, next) => {
  try {
    const { db } = require('../config/firebase');
    
    // Get professional document from Firestore
    const professionalDoc = await db.collection('professionals').doc(req.user.uid).get();
    
    if (!professionalDoc.exists) {
      return res.status(404).json({ error: 'Professional profile not found' });
    }

    const professionalData = professionalDoc.data();
    
    if (!professionalData.isVerified) {
      return res.status(403).json({ error: 'Professional verification required' });
    }

    req.user.isVerified = professionalData.isVerified;
    next();
  } catch (error) {
    console.error('Professional verification error:', error);
    return res.status(500).json({ error: 'Error verifying professional status' });
  }
};

module.exports = {
  authenticateToken,
  requireRole,
  requireVerifiedProfessional
};