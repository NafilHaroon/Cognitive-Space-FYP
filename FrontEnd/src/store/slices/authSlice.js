import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authService } from '../../services/authService';
import { storage } from '../../utils/storage';
import { clearVerificationCache } from '../../hooks/useVerificationStatus';

// Async thunks
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials);
      const { token, user } = response.data;
      
      // Store authentication data persistently
      storage.setAuthToken(token);
      storage.setUserData(user);
      storage.setUserRole(user.role);
      storage.setLastLogin(Date.now());
      
      // For professionals, fetch fresh profile and certification data
      if (user.role === 'professional') {
        try {
          const [profileRes, certificationRes] = await Promise.all([
            authService.getProfile(),
            authService.getCertificationStatus()
          ]);
          
          const freshUserData = profileRes.data.user;
          const certificationData = certificationRes.data.certification;
          
          // Update stored user data with fresh data
          storage.setUserData(freshUserData);
          
          // Store certification status with timestamp
          storage.setVerificationStatus({
            data: certificationData,
            timestamp: Date.now()
          });
          
          console.log('✅ Professional verification data stored during login:', certificationData);
          
          return {
            token,
            user: freshUserData,
            certification: certificationData
          };
        } catch (error) {
          console.error('Error fetching fresh professional data:', error);
          // Fallback to original user data
          storage.setVerificationStatus({
            data: {
              isVerified: user.isVerified || false,
              verification_status: user.isVerified ? 'verified' : 'pending',
              verification_rejected: false
            },
            timestamp: Date.now()
          });
          console.log('⚠️ Using fallback verification data from user object:', user.isVerified);
          return response.data;
        }
      }
      
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Login failed');
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await authService.register(userData);
      const { token, user } = response.data;
      
      // Store authentication data persistently
      storage.setAuthToken(token);
      storage.setUserData(user);
      storage.setUserRole(user.role);
      storage.setLastLogin(Date.now());
      
      // Set verification status for professionals
      if (user.role === 'professional') {
        storage.setVerificationStatus({
          isVerified: user.isVerified || false,
          verification_status: user.isVerified ? 'verified' : 'pending'
        });
      }
      
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Registration failed');
    }
  }
);

export const getUserProfile = createAsyncThunk(
  'auth/getUserProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.getProfile();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get profile');
    }
  }
);

export const refreshUserData = createAsyncThunk(
  'auth/refreshUserData',
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const userRole = state.auth.userData?.role;
      
      if (userRole === 'professional') {
        // For professionals, fetch both profile and certification data
        const [profileRes, certificationRes] = await Promise.all([
          authService.getProfile(),
          authService.getCertificationStatus()
        ]);
        
        const freshUserData = profileRes.data.user;
        const certificationData = certificationRes.data.certification;
        
        // Update stored data
        storage.setUserData(freshUserData);
        storage.setVerificationStatus({
          data: certificationData,
          timestamp: Date.now()
        });
        
        return {
          user: freshUserData,
          certification: certificationData
        };
      } else {
        // For other roles, just fetch profile
        const response = await authService.getProfile();
        const freshUserData = response.data.user;
        
        storage.setUserData(freshUserData);
        
        return {
          user: freshUserData
        };
      }
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to refresh user data');
    }
  }
);

export const updateUserProfile = createAsyncThunk(
  'auth/updateUserProfile',
  async (updates, { rejectWithValue }) => {
    try {
      const response = await authService.updateProfile(updates);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update profile');
    }
  }
);

export const uploadCertification = createAsyncThunk(
  'auth/uploadCertification',
  async (file, { rejectWithValue }) => {
    try {
      const response = await authService.uploadCertification(file);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload certification');
    }
  }
);

export const deleteCertification = createAsyncThunk(
  'auth/deleteCertification',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.deleteCertification();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete certification');
    }
  }
);

export const uploadProfilePicture = createAsyncThunk(
  'auth/uploadProfilePicture',
  async (formData, { rejectWithValue }) => {
    try {
      const response = await authService.uploadProfilePicture(formData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload profile picture');
    }
  }
);

export const deleteProfilePicture = createAsyncThunk(
  'auth/deleteProfilePicture',
  async (_, { rejectWithValue }) => {
    try {
      const response = await authService.deleteProfilePicture();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete profile picture');
    }
  }
);


// Restore user session from storage
export const restoreUserSession = createAsyncThunk(
  'auth/restoreUserSession',
  async (_, { rejectWithValue }) => {
    try {
      // Check if session is valid (within 24 hours)
      if (!storage.isSessionValid()) {
        storage.clearAll();
        return rejectWithValue('Session expired');
      }

      // Get stored data
      const token = storage.getAuthToken();
      const userData = storage.getUserData();
      const userRole = storage.getUserRole();
      const verificationStatus = storage.getVerificationStatus();

      if (!token || !userData || !userRole) {
        storage.clearAll();
        return rejectWithValue('No valid session found');
      }

      // Verify token with backend
      try {
        const response = await authService.getProfile();
        const freshUserData = response.data.user;
        
        // Update stored data with fresh data
        storage.setUserData(freshUserData);
        storage.setLastLogin(Date.now());
        
        // Update verification status for professionals
        if (freshUserData.role === 'professional') {
          // Use stored verification data if available, otherwise create from user data
          const existingVerificationStatus = storage.getVerificationStatus();
          if (existingVerificationStatus && existingVerificationStatus.data) {
            // Keep existing verification data (fetched during login)
            console.log('🔄 Keeping existing verification data during session restore');
          } else {
            // Create verification status from user data
            const newVerificationStatus = {
              data: {
                isVerified: freshUserData.isVerified || false,
                verification_status: freshUserData.isVerified ? 'verified' : 'pending',
                verification_rejected: false
              },
              timestamp: Date.now()
            };
            storage.setVerificationStatus(newVerificationStatus);
          }
        }

        return {
          token,
          user: freshUserData,
          role: freshUserData.role,
          verificationStatus: freshUserData.role === 'professional' ? 
            storage.getVerificationStatus() : null
        };
      } catch (error) {
        // Token is invalid, clear storage
        storage.clearAll();
        return rejectWithValue('Invalid token');
      }
    } catch (error) {
      storage.clearAll();
      return rejectWithValue('Failed to restore session');
    }
  }
);

// Initialize state from storage if available
const getInitialState = () => {
  if (typeof window === 'undefined') {
    return {
      currentUser: null,
      userData: null,
      token: null,
      isAuthenticated: false,
      loading: false,
      error: null,
      verificationStatus: null,
      userRole: null,
    };
  }

  const token = storage.getAuthToken();
  const userData = storage.getUserData();
  const userRole = storage.getUserRole();
  const verificationStatus = storage.getVerificationStatus();
  const isSessionValid = storage.isSessionValid();

  console.log('🔍 AUTH SLICE INITIAL STATE:');
  console.log('  - Token exists:', !!token);
  console.log('  - User data exists:', !!userData);
  console.log('  - User role:', userRole);
  console.log('  - Session valid:', isSessionValid);
  console.log('  - Will be authenticated:', !!token && isSessionValid);

  // For professionals, ensure isVerified is set from stored verification status
  if (userData && userRole === 'professional') {
    if (verificationStatus?.data) {
      userData.isVerified = verificationStatus.data.isVerified;
      console.log('✅ Initial state: Setting userData.isVerified to:', verificationStatus.data.isVerified);
    } else {
      // Fallback: assume verified if no stored data
      userData.isVerified = true;
      console.log('⚠️ Initial state: No stored verification data, setting isVerified to true');
    }
  }

  return {
    currentUser: userData,
    userData: userData,
    token: token,
    isAuthenticated: !!token && isSessionValid,
    loading: false,
    error: null,
    verificationStatus: verificationStatus,
    userRole: userRole,
  };
};

const initialState = getInitialState();

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.currentUser = null;
      state.userData = null;
      state.token = null;
      state.isAuthenticated = false;
      state.verificationStatus = null;
      state.userRole = null;
      storage.clearAll();
      clearVerificationCache(); // Clear verification cache on logout
    },
    clearError: (state) => {
      state.error = null;
    },
    setToken: (state, action) => {
      state.token = action.payload;
      state.isAuthenticated = true;
      storage.setAuthToken(action.payload);
    },
    setVerificationStatus: (state, action) => {
      state.verificationStatus = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload.user;
        state.userData = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.userRole = action.payload.user.role;
        
        
        // For professionals, set isVerified from stored data
        if (action.payload.user.role === 'professional') {
          const storedVerificationStatus = authService.getStoredVerificationStatus();
          if (storedVerificationStatus?.data) {
            state.userData.isVerified = storedVerificationStatus.data.isVerified;
            console.log('✅ Setting userData.isVerified to:', storedVerificationStatus.data.isVerified);
          } else {
            // Fallback: assume verified if no stored data
            state.userData.isVerified = true;
            console.log('⚠️ No stored verification data, setting isVerified to true');
          }
        }
        // Storage is handled in the async thunk
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload.user;
        state.userData = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.userRole = action.payload.user.role;
        // Storage is handled in the async thunk
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Get Profile
      .addCase(getUserProfile.pending, (state) => {
        state.loading = true;
      })
      .addCase(getUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = action.payload.user;
        if (action.payload.user.role === 'professional') {
          state.verificationStatus = action.payload.user.isVerified;
        }
      })
      .addCase(getUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Refresh User Data
      .addCase(refreshUserData.pending, (state) => {
        state.loading = true;
      })
      .addCase(refreshUserData.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = action.payload.user;
        if (action.payload.certification) {
          state.verificationStatus = action.payload.certification.isVerified;
        }
      })
      .addCase(refreshUserData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update Profile
      .addCase(updateUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = { ...state.userData, ...action.payload.user };
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Upload Certification
      .addCase(uploadCertification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadCertification.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = { ...state.userData, ...action.payload.user };
      })
      .addCase(uploadCertification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete Certification
      .addCase(deleteCertification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCertification.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = { ...state.userData, ...action.payload.user };
      })
      .addCase(deleteCertification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Upload Profile Picture
      .addCase(uploadProfilePicture.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadProfilePicture.fulfilled, (state, action) => {
        state.loading = false;
        // Update userData with the new profile picture URL
        const newProfilePicture = action.payload.profilePicture?.url || action.payload.profilePicture;
        
        state.userData = { ...state.userData, profilePicture: newProfilePicture };
        state.currentUser = { ...state.currentUser, profilePicture: newProfilePicture };
        
        // Update localStorage to persist the change
        if (state.userData) {
          storage.setUserData(state.userData);
        }
      })
      .addCase(uploadProfilePicture.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete Profile Picture
      .addCase(deleteProfilePicture.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteProfilePicture.fulfilled, (state, action) => {
        state.loading = false;
        state.userData = { ...state.userData, profilePicture: '' };
        state.currentUser = { ...state.currentUser, profilePicture: '' };
        
        // Update localStorage to persist the change
        if (state.userData) {
          storage.setUserData(state.userData);
        }
      })
      .addCase(deleteProfilePicture.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Restore User Session
      .addCase(restoreUserSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(restoreUserSession.fulfilled, (state, action) => {
        state.loading = false;
        state.currentUser = action.payload.user;
        state.userData = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.userRole = action.payload.role;
        state.verificationStatus = action.payload.verificationStatus;
        
      })
      .addCase(restoreUserSession.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        // Clear state on failed restoration
        state.currentUser = null;
        state.userData = null;
        state.token = null;
        state.isAuthenticated = false;
        state.userRole = null;
        state.verificationStatus = null;
      });
  },
});

export const { logout, clearError, setToken, setVerificationStatus } = authSlice.actions;
export default authSlice.reducer; 