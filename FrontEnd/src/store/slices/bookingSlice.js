import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { 
  createBooking,
  getStudentBookings, 
  getProfessionalBookings, 
  updateBookingStatus, 
  cancelBooking,
  getProfessionalAvailability,
  updateAvailability,
  getAvailableSlots,
  submitRating,
  getProfessionalRatings,
  getAllProfessionals
} from '../../services/bookingService';

// Async thunks
export const createBookingThunk = createAsyncThunk(
  'booking/createBooking',
  async (bookingData, { rejectWithValue }) => {
    try {
      const response = await createBooking(bookingData);
      return response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create booking');
    }
  }
);

export const fetchStudentBookings = createAsyncThunk(
  'booking/fetchStudentBookings',
  async (_, { rejectWithValue, getState }) => {
    try {
      const state = getState();
      const studentId = state.auth.userData?.uid;
      
      console.log('🔍 fetchStudentBookings - Auth state:', {
        userData: !!state.auth.userData,
        uid: state.auth.userData?.uid,
        isAuthenticated: state.auth.isAuthenticated,
        loading: state.auth.loading
      });
      
      if (!studentId) {
        console.log('❌ fetchStudentBookings - No student ID found');
        return rejectWithValue('User not authenticated');
      }
      
      const response = await getStudentBookings(studentId);
      return response.bookings;
    } catch (error) {
      console.error('❌ fetchStudentBookings error:', error);
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch bookings');
    }
  }
);

export const fetchProfessionalBookings = createAsyncThunk(
  'booking/fetchProfessionalBookings',
  async (_, { rejectWithValue }) => {
    try {
      const response = await getProfessionalBookings();
      return response.bookings;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch bookings');
    }
  }
);

export const updateBookingStatusThunk = createAsyncThunk(
  'booking/updateBookingStatus',
  async ({ bookingId, status }, { rejectWithValue }) => {
    try {
      const response = await updateBookingStatus(bookingId, status);
      return { bookingId, status, ...response };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update booking status');
    }
  }
);

export const cancelBookingThunk = createAsyncThunk(
  'booking/cancelBooking',
  async (bookingId, { rejectWithValue }) => {
    try {
      const response = await cancelBooking(bookingId);
      return { bookingId, ...response };
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to cancel booking');
    }
  }
);

export const fetchProfessionalAvailability = createAsyncThunk(
  'booking/fetchProfessionalAvailability',
  async (professionalId, { rejectWithValue }) => {
    try {
      const response = await getProfessionalAvailability(professionalId);
      return response.availability;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch availability');
    }
  }
);

export const updateProfessionalAvailability = createAsyncThunk(
  'booking/updateProfessionalAvailability',
  async (availabilityData, { rejectWithValue }) => {
    try {
      const response = await updateAvailability(availabilityData);
      return response.availability;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update availability');
    }
  }
);

export const fetchAvailableSlots = createAsyncThunk(
  'booking/fetchAvailableSlots',
  async ({ professionalId, date }, { rejectWithValue }) => {
    try {
      const response = await getAvailableSlots(professionalId, date);
      return response.slots;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch available slots');
    }
  }
);

export const submitRatingThunk = createAsyncThunk(
  'booking/submitRating',
  async ({ professionalId, ratingData }, { rejectWithValue }) => {
    try {
      const response = await submitRating(professionalId, ratingData);
      return response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to submit rating');
    }
  }
);

export const fetchProfessionalRatings = createAsyncThunk(
  'booking/fetchProfessionalRatings',
  async (professionalId, { rejectWithValue }) => {
    try {
      const response = await getProfessionalRatings(professionalId);
      return response;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch ratings');
    }
  }
);

export const fetchAllProfessionals = createAsyncThunk(
  'booking/fetchAllProfessionals',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const response = await getAllProfessionals(filters);
      return response.professionals;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch professionals');
    }
  }
);

const initialState = {
  bookings: [],
  availability: {},
  availableSlots: [],
  professionals: [],
  ratings: {},
  loading: false,
  error: null,
  availabilityLoading: false,
  availabilityError: null,
  slotsLoading: false,
  slotsError: null,
  professionalsLoading: false,
  professionalsError: null,
  ratingLoading: false,
  ratingError: null
};

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
      state.availabilityError = null;
      state.slotsError = null;
      state.professionalsError = null;
      state.ratingError = null;
    },
    clearAvailability: (state) => {
      state.availability = {};
    },
    clearAvailableSlots: (state) => {
      state.availableSlots = [];
    },
    clearProfessionals: (state) => {
      state.professionals = [];
    }
  },
  extraReducers: (builder) => {
    // Create booking
    builder
      .addCase(createBookingThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createBookingThunk.fulfilled, (state, action) => {
        state.loading = false;
        state.bookings.unshift(action.payload.booking);
      })
      .addCase(createBookingThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch student bookings
    builder
      .addCase(fetchStudentBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudentBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.bookings = action.payload;
      })
      .addCase(fetchStudentBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Fetch professional bookings
    builder
      .addCase(fetchProfessionalBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfessionalBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.bookings = action.payload;
      })
      .addCase(fetchProfessionalBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Update booking status
    builder
      .addCase(updateBookingStatusThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateBookingStatusThunk.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.bookings.findIndex(booking => booking.id === action.payload.bookingId);
        if (index !== -1) {
          state.bookings[index].status = action.payload.status;
        }
      })
      .addCase(updateBookingStatusThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Cancel booking
    builder
      .addCase(cancelBookingThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(cancelBookingThunk.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.bookings.findIndex(booking => booking.id === action.payload.bookingId);
        if (index !== -1) {
          state.bookings[index].status = 'cancelled';
        }
      })
      .addCase(cancelBookingThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Availability
    builder
      .addCase(fetchProfessionalAvailability.pending, (state) => {
        state.availabilityLoading = true;
        state.availabilityError = null;
      })
      .addCase(fetchProfessionalAvailability.fulfilled, (state, action) => {
        state.availabilityLoading = false;
        state.availability = action.payload;
      })
      .addCase(fetchProfessionalAvailability.rejected, (state, action) => {
        state.availabilityLoading = false;
        state.availabilityError = action.payload;
      });

    builder
      .addCase(updateProfessionalAvailability.pending, (state) => {
        state.availabilityLoading = true;
        state.availabilityError = null;
      })
      .addCase(updateProfessionalAvailability.fulfilled, (state, action) => {
        state.availabilityLoading = false;
        state.availability = action.payload;
      })
      .addCase(updateProfessionalAvailability.rejected, (state, action) => {
        state.availabilityLoading = false;
        state.availabilityError = action.payload;
      });

    // Available slots
    builder
      .addCase(fetchAvailableSlots.pending, (state) => {
        state.slotsLoading = true;
        state.slotsError = null;
      })
      .addCase(fetchAvailableSlots.fulfilled, (state, action) => {
        state.slotsLoading = false;
        state.availableSlots = action.payload;
      })
      .addCase(fetchAvailableSlots.rejected, (state, action) => {
        state.slotsLoading = false;
        state.slotsError = action.payload;
      });

    // Professionals
    builder
      .addCase(fetchAllProfessionals.pending, (state) => {
        state.professionalsLoading = true;
        state.professionalsError = null;
      })
      .addCase(fetchAllProfessionals.fulfilled, (state, action) => {
        state.professionalsLoading = false;
        state.professionals = action.payload;
      })
      .addCase(fetchAllProfessionals.rejected, (state, action) => {
        state.professionalsLoading = false;
        state.professionalsError = action.payload;
      });

    // Ratings
    builder
      .addCase(submitRatingThunk.pending, (state) => {
        state.ratingLoading = true;
        state.ratingError = null;
      })
      .addCase(submitRatingThunk.fulfilled, (state, action) => {
        state.ratingLoading = false;
      })
      .addCase(submitRatingThunk.rejected, (state, action) => {
        state.ratingLoading = false;
        state.ratingError = action.payload;
      });

    builder
      .addCase(fetchProfessionalRatings.pending, (state) => {
        state.ratingLoading = true;
        state.ratingError = null;
      })
      .addCase(fetchProfessionalRatings.fulfilled, (state, action) => {
        state.ratingLoading = false;
        state.ratings[action.meta.arg] = action.payload;
      })
      .addCase(fetchProfessionalRatings.rejected, (state, action) => {
        state.ratingLoading = false;
        state.ratingError = action.payload;
      });
  }
});

export const { clearError, clearAvailability, clearAvailableSlots, clearProfessionals } = bookingSlice.actions;
export default bookingSlice.reducer; 