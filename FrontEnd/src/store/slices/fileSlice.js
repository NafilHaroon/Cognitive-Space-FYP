import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fileService } from '../../services/fileService';

// ============================================================================
// ASYNC THUNKS
// ============================================================================

// Certifications
export const uploadCertification = createAsyncThunk(
  'files/uploadCertification',
  async (file, { rejectWithValue }) => {
    try {
      const response = await fileService.uploadCertification(file);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload certification');
    }
  }
);

export const getCertification = createAsyncThunk(
  'files/getCertification',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await fileService.getCertification(userId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get certification');
    }
  }
);

export const updateCertificationStatus = createAsyncThunk(
  'files/updateCertificationStatus',
  async ({ userId, status, notes, reason }, { rejectWithValue }) => {
    try {
      const response = await fileService.updateCertificationStatus(userId, status, notes, reason);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update certification status');
    }
  }
);

export const getAllCertifications = createAsyncThunk(
  'files/getAllCertifications',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fileService.getAllCertifications(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get certifications');
    }
  }
);

// Profile Pictures
export const uploadProfilePicture = createAsyncThunk(
  'files/uploadProfilePicture',
  async (file, { rejectWithValue }) => {
    try {
      const response = await fileService.uploadProfilePicture(file);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload profile picture');
    }
  }
);

export const getProfilePicture = createAsyncThunk(
  'files/getProfilePicture',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await fileService.getProfilePicture(userId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get profile picture');
    }
  }
);

export const deleteProfilePicture = createAsyncThunk(
  'files/deleteProfilePicture',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fileService.deleteProfilePicture();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete profile picture');
    }
  }
);

// Course Materials
export const uploadCourseMaterial = createAsyncThunk(
  'files/uploadCourseMaterial',
  async ({ file, courseData }, { rejectWithValue }) => {
    try {
      const response = await fileService.uploadCourseMaterial(file, courseData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to upload course material');
    }
  }
);

export const getCourseMaterial = createAsyncThunk(
  'files/getCourseMaterial',
  async (materialId, { rejectWithValue }) => {
    try {
      const response = await fileService.getCourseMaterial(materialId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get course material');
    }
  }
);

export const deleteCourseMaterial = createAsyncThunk(
  'files/deleteCourseMaterial',
  async (materialId, { rejectWithValue }) => {
    try {
      const response = await fileService.deleteCourseMaterial(materialId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete course material');
    }
  }
);

export const getAllCourseMaterials = createAsyncThunk(
  'files/getAllCourseMaterials',
  async (params, { rejectWithValue }) => {
    try {
      const response = await fileService.getAllCourseMaterials(params);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to get course materials');
    }
  }
);

// ============================================================================
// SLICE
// ============================================================================

const initialState = {
  // Certifications
  certifications: {
    data: [],
    current: null,
    loading: false,
    error: null
  },
  
  // Profile Pictures
  profilePictures: {
    data: [],
    current: null,
    loading: false,
    error: null
  },
  
  // Course Materials
  courseMaterials: {
    data: [],
    current: null,
    loading: false,
    error: null
  },
  
  // Upload states
  uploadStates: {
    certification: { loading: false, error: null },
    profilePicture: { loading: false, error: null },
    courseMaterial: { loading: false, error: null }
  }
};

const fileSlice = createSlice({
  name: 'files',
  initialState,
  reducers: {
    clearFileError: (state, action) => {
      const { fileType } = action.payload;
      if (fileType === 'certification') {
        state.certifications.error = null;
        state.uploadStates.certification.error = null;
      } else if (fileType === 'profilePicture') {
        state.profilePictures.error = null;
        state.uploadStates.profilePicture.error = null;
      } else if (fileType === 'courseMaterial') {
        state.courseMaterials.error = null;
        state.uploadStates.courseMaterial.error = null;
      }
    },
    
    clearFileData: (state, action) => {
      const { fileType } = action.payload;
      if (fileType === 'certification') {
        state.certifications.current = null;
      } else if (fileType === 'profilePicture') {
        state.profilePictures.current = null;
      } else if (fileType === 'courseMaterial') {
        state.courseMaterials.current = null;
      }
    }
  },
  
  extraReducers: (builder) => {
    builder
      // Certifications
      .addCase(uploadCertification.pending, (state) => {
        state.uploadStates.certification.loading = true;
        state.uploadStates.certification.error = null;
      })
      .addCase(uploadCertification.fulfilled, (state, action) => {
        state.uploadStates.certification.loading = false;
        state.certifications.current = action.payload.certification;
      })
      .addCase(uploadCertification.rejected, (state, action) => {
        state.uploadStates.certification.loading = false;
        state.uploadStates.certification.error = action.payload;
      })
      
      .addCase(getCertification.pending, (state) => {
        state.certifications.loading = true;
        state.certifications.error = null;
      })
      .addCase(getCertification.fulfilled, (state, action) => {
        state.certifications.loading = false;
        state.certifications.current = action.payload.certification;
      })
      .addCase(getCertification.rejected, (state, action) => {
        state.certifications.loading = false;
        state.certifications.error = action.payload;
      })
      
      .addCase(updateCertificationStatus.fulfilled, (state, action) => {
        if (state.certifications.current && state.certifications.current.id === action.payload.certification.id) {
          state.certifications.current.status = action.payload.certification.status;
          state.certifications.current.updated_at = action.payload.certification.updated_at;
        }
      })
      
      .addCase(getAllCertifications.pending, (state) => {
        state.certifications.loading = true;
        state.certifications.error = null;
      })
      .addCase(getAllCertifications.fulfilled, (state, action) => {
        state.certifications.loading = false;
        state.certifications.data = action.payload.certifications;
      })
      .addCase(getAllCertifications.rejected, (state, action) => {
        state.certifications.loading = false;
        state.certifications.error = action.payload;
      })
      
      // Profile Pictures
      .addCase(uploadProfilePicture.pending, (state) => {
        state.uploadStates.profilePicture.loading = true;
        state.uploadStates.profilePicture.error = null;
      })
      .addCase(uploadProfilePicture.fulfilled, (state, action) => {
        state.uploadStates.profilePicture.loading = false;
        state.profilePictures.current = action.payload.profilePicture;
      })
      .addCase(uploadProfilePicture.rejected, (state, action) => {
        state.uploadStates.profilePicture.loading = false;
        state.uploadStates.profilePicture.error = action.payload;
      })
      
      .addCase(getProfilePicture.pending, (state) => {
        state.profilePictures.loading = true;
        state.profilePictures.error = null;
      })
      .addCase(getProfilePicture.fulfilled, (state, action) => {
        state.profilePictures.loading = false;
        state.profilePictures.current = action.payload.profilePicture;
      })
      .addCase(getProfilePicture.rejected, (state, action) => {
        state.profilePictures.loading = false;
        state.profilePictures.error = action.payload;
      })
      
      .addCase(deleteProfilePicture.fulfilled, (state) => {
        state.profilePictures.current = null;
      })
      
      // Course Materials
      .addCase(uploadCourseMaterial.pending, (state) => {
        state.uploadStates.courseMaterial.loading = true;
        state.uploadStates.courseMaterial.error = null;
      })
      .addCase(uploadCourseMaterial.fulfilled, (state, action) => {
        state.uploadStates.courseMaterial.loading = false;
        state.courseMaterials.current = action.payload.course;
      })
      .addCase(uploadCourseMaterial.rejected, (state, action) => {
        state.uploadStates.courseMaterial.loading = false;
        state.uploadStates.courseMaterial.error = action.payload;
      })
      
      .addCase(getCourseMaterial.pending, (state) => {
        state.courseMaterials.loading = true;
        state.courseMaterials.error = null;
      })
      .addCase(getCourseMaterial.fulfilled, (state, action) => {
        state.courseMaterials.loading = false;
        state.courseMaterials.current = action.payload.courseMaterial;
      })
      .addCase(getCourseMaterial.rejected, (state, action) => {
        state.courseMaterials.loading = false;
        state.courseMaterials.error = action.payload;
      })
      
      .addCase(deleteCourseMaterial.fulfilled, (state) => {
        state.courseMaterials.current = null;
      })
      
      .addCase(getAllCourseMaterials.pending, (state) => {
        state.courseMaterials.loading = true;
        state.courseMaterials.error = null;
      })
      .addCase(getAllCourseMaterials.fulfilled, (state, action) => {
        state.courseMaterials.loading = false;
        state.courseMaterials.data = action.payload.courseMaterials;
      })
      .addCase(getAllCourseMaterials.rejected, (state, action) => {
        state.courseMaterials.loading = false;
        state.courseMaterials.error = action.payload;
      });
  }
});

export const { clearFileError, clearFileData } = fileSlice.actions;
export default fileSlice.reducer;
