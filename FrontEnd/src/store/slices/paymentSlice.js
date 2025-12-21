import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { paymentService } from '../../services/paymentService';

// Async thunks
export const createCourseCheckout = createAsyncThunk(
  'payments/createCourseCheckout',
  async (courseId, { rejectWithValue }) => {
    try {
      const response = await paymentService.createCourseCheckoutSession(courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create checkout session');
    }
  }
);

export const createAppointmentCheckout = createAsyncThunk(
  'payments/createAppointmentCheckout',
  async (bookingData, { rejectWithValue }) => {
    try {
      const response = await paymentService.createAppointmentCheckoutSession(bookingData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create checkout session');
    }
  }
);

export const fetchProfessionalWallet = createAsyncThunk(
  'payments/fetchProfessionalWallet',
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const professionalId = state.auth.userData?.uid;
      
      if (!professionalId) {
        return rejectWithValue('Professional ID not found');
      }
      
      const response = await paymentService.getProfessionalWallet(professionalId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch wallet');
    }
  }
);

export const fetchProfessionalEarnings = createAsyncThunk(
  'payments/fetchProfessionalEarnings',
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const professionalId = state.auth.userData?.uid;
      
      if (!professionalId) {
        return rejectWithValue('Professional ID not found');
      }
      
      // For now, we'll use the wallet endpoint as a proxy for earnings
      // This should be updated when the backend provides a specific earnings endpoint
      const response = await paymentService.getProfessionalWallet(professionalId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch earnings');
    }
  }
);

export const fetchAdminWallet = createAsyncThunk(
  'payments/fetchAdminWallet',
  async (_, { rejectWithValue }) => {
    try {
      const response = await paymentService.getAdminWallet();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch wallet');
    }
  }
);

const initialState = {
  checkoutSession: null,
  professionalWallet: null,
  adminWallet: null,
  earnings: [],
  loading: false,
  error: null,
};

const paymentSlice = createSlice({
  name: 'payments',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearCheckoutSession: (state) => {
      state.checkoutSession = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Create Course Checkout
      .addCase(createCourseCheckout.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createCourseCheckout.fulfilled, (state, action) => {
        state.loading = false;
        state.checkoutSession = action.payload;
      })
      .addCase(createCourseCheckout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create Appointment Checkout
      .addCase(createAppointmentCheckout.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createAppointmentCheckout.fulfilled, (state, action) => {
        state.loading = false;
        state.checkoutSession = action.payload;
      })
      .addCase(createAppointmentCheckout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Professional Wallet
      .addCase(fetchProfessionalWallet.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfessionalWallet.fulfilled, (state, action) => {
        state.loading = false;
        state.professionalWallet = action.payload;
      })
      .addCase(fetchProfessionalWallet.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Admin Wallet
      .addCase(fetchAdminWallet.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminWallet.fulfilled, (state, action) => {
        state.loading = false;
        state.adminWallet = action.payload;
      })
      .addCase(fetchAdminWallet.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Professional Earnings
      .addCase(fetchProfessionalEarnings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfessionalEarnings.fulfilled, (state, action) => {
        state.loading = false;
        state.earnings = action.payload.earnings || [];
      })
      .addCase(fetchProfessionalEarnings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearCheckoutSession } = paymentSlice.actions;
export default paymentSlice.reducer; 