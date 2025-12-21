import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { adminService } from '../../services/adminService';

// Async thunks
export const fetchAdminStats = createAsyncThunk(
  'admin/fetchAdminStats',
  async (_, { rejectWithValue }) => {
    try {
      const [verificationQueue, revenue, users] = await Promise.all([
        adminService.getVerificationQueue(),
        adminService.getPlatformRevenue(),
        adminService.getAllUsers()
      ]);
      
      return {
        verificationQueue: verificationQueue.data,
        revenue: revenue.data,
        users: users.data,
        totalUsers: users.data.length,
        totalRevenue: revenue.data.total || 0,
        monthlyRevenue: revenue.data.monthly || 0,
        pendingVerifications: verificationQueue.data.length
      };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch admin stats');
    }
  }
);

export const fetchVerificationQueue = createAsyncThunk(
  'admin/fetchVerificationQueue',
  async (_, { rejectWithValue }) => {
    try {
      const response = await adminService.getVerificationQueue();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch verification queue');
    }
  }
);

export const approveProfessional = createAsyncThunk(
  'admin/approveProfessional',
  async ({ professionalId, reason }, { rejectWithValue }) => {
    try {
      const response = await adminService.approveProfessional(professionalId, reason);
      return { professionalId, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to approve professional');
    }
  }
);

export const rejectProfessional = createAsyncThunk(
  'admin/rejectProfessional',
  async ({ professionalId, reason }, { rejectWithValue }) => {
    try {
      const response = await adminService.rejectProfessional(professionalId, reason);
      return { professionalId, ...response.data };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to reject professional');
    }
  }
);

// Course moderation functions removed - courses are auto-approved for verified professionals

export const fetchPlatformRevenue = createAsyncThunk(
  'admin/fetchPlatformRevenue',
  async (_, { rejectWithValue }) => {
    try {
      const response = await adminService.getPlatformRevenue();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch platform revenue');
    }
  }
);

export const fetchAllUsers = createAsyncThunk(
  'admin/fetchAllUsers',
  async (_, { rejectWithValue }) => {
    try {
      const response = await adminService.getAllUsers();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch users');
    }
  }
);

const initialState = {
  stats: null,
  verificationQueue: [],
  platformRevenue: null,
  allUsers: [],
  loading: false,
  error: null,
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Verification Queue
      .addCase(fetchVerificationQueue.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVerificationQueue.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationQueue = action.payload.verificationQueue;
      })
      .addCase(fetchVerificationQueue.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Approve Professional
      .addCase(approveProfessional.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(approveProfessional.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationQueue = state.verificationQueue.filter(
          prof => prof.uid !== action.payload.professionalId
        );
      })
      .addCase(approveProfessional.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Reject Professional
      .addCase(rejectProfessional.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(rejectProfessional.fulfilled, (state, action) => {
        state.loading = false;
        state.verificationQueue = state.verificationQueue.filter(
          prof => prof.uid !== action.payload.professionalId
        );
      })
      .addCase(rejectProfessional.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Course moderation reducers removed - courses are auto-approved for verified professionals
      // Fetch Platform Revenue
      .addCase(fetchPlatformRevenue.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPlatformRevenue.fulfilled, (state, action) => {
        state.loading = false;
        state.platformRevenue = action.payload.revenue;
      })
      .addCase(fetchPlatformRevenue.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch All Users
      .addCase(fetchAllUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.allUsers = action.payload.users;
      })
      .addCase(fetchAllUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Admin Stats
      .addCase(fetchAdminStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
        state.verificationQueue = action.payload.verificationQueue || [];
        state.courseModerationQueue = action.payload.courseModerationQueue || [];
        state.platformRevenue = action.payload.revenue || null;
        state.allUsers = action.payload.users || [];
      })
      .addCase(fetchAdminStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError } = adminSlice.actions;
export default adminSlice.reducer; 