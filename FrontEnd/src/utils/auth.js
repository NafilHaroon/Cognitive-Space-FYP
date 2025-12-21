import { signInWithCustomToken } from 'firebase/auth';
import { auth } from '../config/firebase';

// Exchange custom token for ID token
export const exchangeCustomToken = async (customToken) => {
  try {
    const userCredential = await signInWithCustomToken(auth, customToken);
    const idToken = await userCredential.user.getIdToken();
    return idToken;
  } catch (error) {
    console.error('Error exchanging custom token:', error);
    throw error;
  }
};

// Get current user's ID token
export const getCurrentIdToken = async () => {
  try {
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
    return null;
  } catch (error) {
    console.error('Error getting ID token:', error);
    return null;
  }
};
