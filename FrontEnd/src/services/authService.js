import api from './api';
import { storage } from '../utils/storage';

export const authService = {
  // Register new user
  register: (userData) => {
    return api.post('/auth/register', userData);
  },

  // Login user
  login: (credentials) => {
    return api.post('/auth/login', credentials);
  },

  // Exchange custom token for user info (if needed)
  exchangeToken: (token) => {
    return api.post('/auth/exchange-token', { token });
  },

  // Get user profile
  getProfile: () => {
    return api.get('/auth/profile');
  },

  // Update user profile
  updateProfile: (updates) => {
    return api.put('/auth/profile', updates);
  },

  // Get certification status (read-only) with caching
  getCertificationStatus: async () => {
    const response = await api.get('/auth/certification-status');
    
    // Store certification status with timestamp for caching
    const verificationData = {
      data: response.data.certification,
      timestamp: Date.now()
    };
    storage.setVerificationStatus(verificationData);
    
    return response;
  },

  // Upload profile picture
  uploadProfilePicture: (formData) => {
    return api.post('/auth/upload-profile-picture', formData);
  },

  // Delete profile picture
  deleteProfilePicture: () => {
    return api.delete('/auth/delete-profile-picture');
  },

  // Logout user (clear local storage)
  logout: () => {
    storage.clearAll();
  },

  // Check if user is authenticated
  isAuthenticated: () => {
    return !!storage.getAuthToken();
  },

  // Get stored user data
  getStoredUserData: () => {
    return storage.getUserData();
  },

  // Get stored verification status
  getStoredVerificationStatus: () => {
    return storage.getVerificationStatus();
  }
};