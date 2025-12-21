import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { courseService } from '../../services/courseService';

// Async thunks
export const fetchAllCourses = createAsyncThunk(
  'courses/fetchAllCourses',
  async (filters, { rejectWithValue }) => {
    try {
      const response = await courseService.getAllCourses(filters);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch courses');
    }
  }
);

export const fetchCourseById = createAsyncThunk(
  'courses/fetchCourseById',
  async (courseId, { rejectWithValue }) => {
    try {
      const response = await courseService.getCourseById(courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch course');
    }
  }
);

export const fetchCoursePreview = createAsyncThunk(
  'courses/fetchCoursePreview',
  async (courseId, { rejectWithValue }) => {
    try {
      const response = await courseService.getCoursePreview(courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch course preview');
    }
  }
);

export const fetchPurchasedCourses = createAsyncThunk(
  'courses/fetchPurchasedCourses',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await courseService.getPurchasedCourses(userId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch purchased courses');
    }
  }
);

export const createCourse = createAsyncThunk(
  'courses/createCourse',
  async ({ courseData, file }, { rejectWithValue }) => {
    try {
      const response = await courseService.uploadCourse(courseData, file);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create course');
    }
  }
);

export const uploadCourse = createAsyncThunk(
  'courses/uploadCourse',
  async ({ courseData, file, cloudinaryUrl, cloudinaryPublicId, thumbnailFile }, { rejectWithValue }) => {
    try {
      const response = await courseService.uploadCourse(courseData, file, cloudinaryUrl, cloudinaryPublicId, thumbnailFile);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload course');
    }
  }
);

export const updateCourse = createAsyncThunk(
  'courses/updateCourse',
  async ({ courseId, updates }, { rejectWithValue }) => {
    try {
      const response = await courseService.updateCourse(courseId, updates);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update course');
    }
  }
);

export const deleteCourse = createAsyncThunk(
  'courses/deleteCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      await courseService.deleteCourse(courseId);
      return courseId;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete course');
    }
  }
);

// Student-specific course fetching
export const fetchStudentCourses = createAsyncThunk(
  'courses/fetchStudentCourses',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await courseService.getPurchasedCourses(userId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch student courses');
    }
  }
);

// Professional-specific course fetching
export const fetchProfessionalCourses = createAsyncThunk(
  'courses/fetchProfessionalCourses',
  async (professionalId, { rejectWithValue }) => {
    try {
      const response = await courseService.getProfessionalCourses(professionalId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch professional courses');
    }
  }
);

// Professional course statistics fetching
export const fetchProfessionalCourseStats = createAsyncThunk(
  'courses/fetchProfessionalCourseStats',
  async (professionalId, { rejectWithValue }) => {
    try {
      const response = await courseService.getProfessionalCourseStats(professionalId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch course statistics');
    }
  }
);

export const submitChatbotQuery = createAsyncThunk(
  'courses/submitChatbotQuery',
  async ({ userQuery, courseId }, { rejectWithValue }) => {
    try {
      const response = await courseService.submitChatbotQuery(userQuery, courseId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to submit chatbot query');
    }
  }
);

const initialState = {
  allCourses: [],
  purchasedCourses: [],
  professionalCourses: [],
  courseStats: null,
  currentCourse: null,
  currentPreview: null,
  chatbotMessages: [],
  chatbotLoading: false,
  chatbotError: null,
  loading: false,
  error: null,
  filters: {
    category: '',
    priceRange: '',
    level: '',
    search: '',
  },
  pagination: {
    currentPage: 1,
    totalPages: 1,
    totalCourses: 0,
    coursesPerPage: 12,
  },
};

const courseSlice = createSlice({
  name: 'courses',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        category: '',
        priceRange: '',
        level: '',
        search: '',
      };
    },
    setCurrentCourse: (state, action) => {
      state.currentCourse = action.payload;
    },
    clearCurrentCourse: (state) => {
      state.currentCourse = null;
    },
    clearCurrentPreview: (state) => {
      state.currentPreview = null;
    },
    addChatbotMessage: (state, action) => {
      state.chatbotMessages.push(action.payload);
    },
    clearChatbotMessages: (state) => {
      state.chatbotMessages = [];
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch All Courses
      .addCase(fetchAllCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.allCourses = action.payload.courses;
        state.pagination = {
          currentPage: action.payload.currentPage || 1,
          totalPages: action.payload.totalPages || 1,
          totalCourses: action.payload.totalCourses || 0,
          coursesPerPage: action.payload.coursesPerPage || 12,
        };
      })
      .addCase(fetchAllCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Course by ID
      .addCase(fetchCourseById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCourseById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentCourse = action.payload.course;
      })
      .addCase(fetchCourseById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Course Preview
      .addCase(fetchCoursePreview.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCoursePreview.fulfilled, (state, action) => {
        state.loading = false;
        state.currentPreview = action.payload.course;
      })
      .addCase(fetchCoursePreview.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Purchased Courses
      .addCase(fetchPurchasedCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPurchasedCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.purchasedCourses = action.payload.courses;
      })
      .addCase(fetchPurchasedCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Upload Course
      .addCase(uploadCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadCourse.fulfilled, (state, action) => {
        state.loading = false;
        state.allCourses.unshift(action.payload.course);
      })
      .addCase(uploadCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update Course
      .addCase(updateCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCourse.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.allCourses.findIndex(course => course.id === action.payload.course.id);
        if (index !== -1) {
          state.allCourses[index] = action.payload.course;
        }
        if (state.currentCourse?.id === action.payload.course.id) {
          state.currentCourse = action.payload.course;
        }
      })
      .addCase(updateCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete Course
      .addCase(deleteCourse.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.loading = false;
        state.allCourses = state.allCourses.filter(course => course.id !== action.payload);
        if (state.currentCourse?.id === action.payload) {
          state.currentCourse = null;
        }
      })
      .addCase(deleteCourse.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Student Courses
      .addCase(fetchStudentCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStudentCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.purchasedCourses = action.payload.courses || [];
      })
      .addCase(fetchStudentCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Professional Courses
      .addCase(fetchProfessionalCourses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfessionalCourses.fulfilled, (state, action) => {
        state.loading = false;
        state.professionalCourses = action.payload.courses || [];
      })
      .addCase(fetchProfessionalCourses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Professional Course Stats
      .addCase(fetchProfessionalCourseStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfessionalCourseStats.fulfilled, (state, action) => {
        state.loading = false;
        state.courseStats = action.payload.stats;
      })
      .addCase(fetchProfessionalCourseStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Submit Chatbot Query
      .addCase(submitChatbotQuery.pending, (state) => {
        state.chatbotLoading = true;
        state.chatbotError = null;
      })
      .addCase(submitChatbotQuery.fulfilled, (state, action) => {
        state.chatbotLoading = false;
        state.chatbotMessages.push({
          type: 'bot',
          content: action.payload.answer,
          timestamp: new Date().toISOString()
        });
      })
      .addCase(submitChatbotQuery.rejected, (state, action) => {
        state.chatbotLoading = false;
        state.chatbotError = action.payload;
      });
  },
});

export const {
  clearError,
  setFilters,
  clearFilters,
  setCurrentCourse,
  clearCurrentCourse,
  clearCurrentPreview,
  addChatbotMessage,
  clearChatbotMessages,
  setPagination,
} = courseSlice.actions;

export default courseSlice.reducer; 