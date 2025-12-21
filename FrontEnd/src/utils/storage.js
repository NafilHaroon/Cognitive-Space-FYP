// Storage utility for persistent user data
// Handles secure storage of authentication tokens and user data

const STORAGE_KEYS = {
  AUTH_TOKEN: 'cognitivespace_auth_token',
  USER_DATA: 'cognitivespace_user_data',
  USER_ROLE: 'cognitivespace_user_role',
  VERIFICATION_STATUS: 'cognitivespace_verification_status',
  LAST_LOGIN: 'cognitivespace_last_login'
};

// Helper function to safely parse JSON
const safeJsonParse = (jsonString, defaultValue = null) => {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.warn('Failed to parse JSON from storage:', error);
    return defaultValue;
  }
};

// Helper function to safely stringify JSON
const safeJsonStringify = (data) => {
  try {
    return JSON.stringify(data);
  } catch (error) {
    console.warn('Failed to stringify data for storage:', error);
    return null;
  }
};

// Check if storage is available
const isStorageAvailable = () => {
  try {
    const test = '__storage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
};

// Storage utility object
export const storage = {
  // Set authentication token
  setAuthToken: (token) => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
      return true;
    } catch (error) {
      console.error('Failed to set auth token:', error);
      return false;
    }
  },

  // Get authentication token
  getAuthToken: () => {
    if (!isStorageAvailable()) return null;
    try {
      return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('Failed to get auth token:', error);
      return null;
    }
  },

  // Remove authentication token
  removeAuthToken: () => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      return true;
    } catch (error) {
      console.error('Failed to remove auth token:', error);
      return false;
    }
  },

  // Set user data
  setUserData: (userData) => {
    if (!isStorageAvailable()) return false;
    try {
      const dataString = safeJsonStringify(userData);
      if (dataString) {
        localStorage.setItem(STORAGE_KEYS.USER_DATA, dataString);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to set user data:', error);
      return false;
    }
  },

  // Get user data
  getUserData: () => {
    if (!isStorageAvailable()) return null;
    try {
      const dataString = localStorage.getItem(STORAGE_KEYS.USER_DATA);
      return safeJsonParse(dataString);
    } catch (error) {
      console.error('Failed to get user data:', error);
      return null;
    }
  },

  // Remove user data
  removeUserData: () => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_DATA);
      return true;
    } catch (error) {
      console.error('Failed to remove user data:', error);
      return false;
    }
  },

  // Set user role
  setUserRole: (role) => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.setItem(STORAGE_KEYS.USER_ROLE, role);
      return true;
    } catch (error) {
      console.error('Failed to set user role:', error);
      return false;
    }
  },

  // Get user role
  getUserRole: () => {
    if (!isStorageAvailable()) return null;
    try {
      return localStorage.getItem(STORAGE_KEYS.USER_ROLE);
    } catch (error) {
      console.error('Failed to get user role:', error);
      return null;
    }
  },

  // Remove user role
  removeUserRole: () => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.removeItem(STORAGE_KEYS.USER_ROLE);
      return true;
    } catch (error) {
      console.error('Failed to remove user role:', error);
      return null;
    }
  },

  // Set verification status
  setVerificationStatus: (status) => {
    if (!isStorageAvailable()) return false;
    try {
      const statusString = safeJsonStringify(status);
      if (statusString) {
        localStorage.setItem(STORAGE_KEYS.VERIFICATION_STATUS, statusString);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to set verification status:', error);
      return false;
    }
  },

  // Get verification status
  getVerificationStatus: () => {
    if (!isStorageAvailable()) return null;
    try {
      const statusString = localStorage.getItem(STORAGE_KEYS.VERIFICATION_STATUS);
      return safeJsonParse(statusString);
    } catch (error) {
      console.error('Failed to get verification status:', error);
      return null;
    }
  },

  // Remove verification status
  removeVerificationStatus: () => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.removeItem(STORAGE_KEYS.VERIFICATION_STATUS);
      return true;
    } catch (error) {
      console.error('Failed to remove verification status:', error);
      return false;
    }
  },

  // Set last login timestamp
  setLastLogin: (timestamp) => {
    if (!isStorageAvailable()) return false;
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_LOGIN, timestamp.toString());
      return true;
    } catch (error) {
      console.error('Failed to set last login:', error);
      return false;
    }
  },

  // Get last login timestamp
  getLastLogin: () => {
    if (!isStorageAvailable()) return null;
    try {
      const timestamp = localStorage.getItem(STORAGE_KEYS.LAST_LOGIN);
      return timestamp ? parseInt(timestamp) : null;
    } catch (error) {
      console.error('Failed to get last login:', error);
      return null;
    }
  },

  // Check if user session is valid (within 24 hours)
  isSessionValid: () => {
    const lastLogin = storage.getLastLogin();
    if (!lastLogin) return false;
    
    const now = Date.now();
    const twentyFourHours = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    
    return (now - lastLogin) < twentyFourHours;
  },

  // Clear all user data
  clearAll: () => {
    if (!isStorageAvailable()) return false;
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
      return true;
    } catch (error) {
      console.error('Failed to clear all storage:', error);
      return false;
    }
  },

  // Get all stored data (for debugging)
  getAllData: () => {
    if (!isStorageAvailable()) return {};
    try {
      const data = {};
      Object.entries(STORAGE_KEYS).forEach(([key, storageKey]) => {
        data[key] = localStorage.getItem(storageKey);
      });
      return data;
    } catch (error) {
      console.error('Failed to get all data:', error);
      return {};
    }
  }
};

export default storage;
