import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import courseReducer from './slices/courseSlice';
import bookingReducer from './slices/bookingSlice';
import paymentReducer from './slices/paymentSlice';
import chatbotReducer from './slices/chatbotSlice';
import adminReducer from './slices/adminSlice';
import uiReducer from './slices/uiSlice';
import fileReducer from './slices/fileSlice';
import salesReducer from './slices/salesSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    courses: courseReducer,
    bookings: bookingReducer,
    payments: paymentReducer,
    chatbot: chatbotReducer,
    admin: adminReducer,
    ui: uiReducer,
    files: fileReducer,
    sales: salesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
});

// Export store types for use in components
export const getState = store.getState;
export const dispatch = store.dispatch; 