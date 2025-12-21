import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { 
  getProfessionalCourseSales, 
  getAllCourseSales, 
  getCourseSalesStats 
} from '../../services/salesService';

// Async thunks
export const fetchProfessionalCourseSales = createAsyncThunk(
  'sales/fetchProfessionalCourseSales',
  async (timeRange = 'all', { rejectWithValue }) => {
    try {
      const data = await getProfessionalCourseSales(timeRange);
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch course sales');
    }
  }
);

export const fetchAllCourseSales = createAsyncThunk(
  'sales/fetchAllCourseSales',
  async ({ timeRange = 'all', professionalId = null }, { rejectWithValue }) => {
    try {
      const data = await getAllCourseSales(timeRange, professionalId);
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch all course sales');
    }
  }
);

export const fetchCourseSalesStats = createAsyncThunk(
  'sales/fetchCourseSalesStats',
  async (timeRange = 'all', { rejectWithValue }) => {
    try {
      const data = await getCourseSalesStats(timeRange);
      return data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch course sales stats');
    }
  }
);

const salesSlice = createSlice({
  name: 'sales',
  initialState: {
    // Professional sales data
    professionalSales: {
      courses: [],
      summary: {
        totalCourses: 0,
        totalSales: 0,
        totalRevenue: 0,
        timeRange: 'all'
      }
    },
    
    // Admin sales data
    allSales: {
      courses: [],
      summary: {
        totalCourses: 0,
        totalSales: 0,
        totalRevenue: 0,
        totalPlatformFee: 0,
        timeRange: 'all',
        professionalId: null
      }
    },
    
    // Sales statistics
    stats: {
      totalCourses: 0,
      totalProfessionals: 0,
      totalRevenue: 0,
      totalPlatformFee: 0,
      recentSales: 0,
      recentRevenue: 0,
      timeRange: 'all'
    },
    
    // Loading states
    loading: {
      professionalSales: false,
      allSales: false,
      stats: false
    },
    
    // Error states
    error: {
      professionalSales: null,
      allSales: null,
      stats: null
    }
  },
  
  reducers: {
    clearSalesData: (state) => {
      state.professionalSales = {
        courses: [],
        summary: {
          totalCourses: 0,
          totalSales: 0,
          totalRevenue: 0,
          timeRange: 'all'
        }
      };
      state.allSales = {
        courses: [],
        summary: {
          totalCourses: 0,
          totalSales: 0,
          totalRevenue: 0,
          totalPlatformFee: 0,
          timeRange: 'all',
          professionalId: null
        }
      };
      state.stats = {
        totalCourses: 0,
        totalProfessionals: 0,
        totalRevenue: 0,
        totalPlatformFee: 0,
        recentSales: 0,
        recentRevenue: 0,
        timeRange: 'all'
      };
    },
    
    clearSalesErrors: (state) => {
      state.error = {
        professionalSales: null,
        allSales: null,
        stats: null
      };
    }
  },
  
  extraReducers: (builder) => {
    // Professional sales
    builder
      .addCase(fetchProfessionalCourseSales.pending, (state) => {
        state.loading.professionalSales = true;
        state.error.professionalSales = null;
      })
      .addCase(fetchProfessionalCourseSales.fulfilled, (state, action) => {
        state.loading.professionalSales = false;
        state.professionalSales = action.payload;
      })
      .addCase(fetchProfessionalCourseSales.rejected, (state, action) => {
        state.loading.professionalSales = false;
        state.error.professionalSales = action.payload;
      });
    
    // All sales
    builder
      .addCase(fetchAllCourseSales.pending, (state) => {
        state.loading.allSales = true;
        state.error.allSales = null;
      })
      .addCase(fetchAllCourseSales.fulfilled, (state, action) => {
        state.loading.allSales = false;
        state.allSales = action.payload;
      })
      .addCase(fetchAllCourseSales.rejected, (state, action) => {
        state.loading.allSales = false;
        state.error.allSales = action.payload;
      });
    
    // Sales stats
    builder
      .addCase(fetchCourseSalesStats.pending, (state) => {
        state.loading.stats = true;
        state.error.stats = null;
      })
      .addCase(fetchCourseSalesStats.fulfilled, (state, action) => {
        state.loading.stats = false;
        state.stats = action.payload.stats;
      })
      .addCase(fetchCourseSalesStats.rejected, (state, action) => {
        state.loading.stats = false;
        state.error.stats = action.payload;
      });
  }
});

export const { clearSalesData, clearSalesErrors } = salesSlice.actions;
export default salesSlice.reducer;
