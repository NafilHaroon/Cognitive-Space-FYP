import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  sidebarOpen: false,
  modals: {
    loginModal: false,
    registerModal: false,
    courseUploadModal: false,
    bookingModal: false,
    chatModal: false,
    profileModal: false,
    confirmationModal: {
      open: false,
      title: '',
      message: '',
      onConfirm: null,
    },
  },
  notifications: [],
  theme: 'light',
  loading: {
    global: false,
    auth: false,
    courses: false,
    bookings: false,
    payments: false,
    chatbot: false,
    admin: false,
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = action.payload;
    },
    openModal: (state, action) => {
      const { modalName } = action.payload;
      if (state.modals[modalName] !== undefined) {
        state.modals[modalName] = true;
      }
    },
    closeModal: (state, action) => {
      const { modalName } = action.payload;
      if (state.modals[modalName] !== undefined) {
        state.modals[modalName] = false;
      }
    },
    openConfirmationModal: (state, action) => {
      const { title, message, onConfirm } = action.payload;
      state.modals.confirmationModal = {
        open: true,
        title,
        message,
        onConfirm,
      };
    },
    closeConfirmationModal: (state) => {
      state.modals.confirmationModal = {
        open: false,
        title: '',
        message: '',
        onConfirm: null,
      };
    },
    addNotification: (state, action) => {
      const notification = {
        id: Date.now(),
        ...action.payload,
        timestamp: new Date().toISOString(),
      };
      state.notifications.push(notification);
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(
        notification => notification.id !== action.payload
      );
    },
    clearNotifications: (state) => {
      state.notifications = [];
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
    },
    setLoading: (state, action) => {
      const { key, value } = action.payload;
      if (state.loading[key] !== undefined) {
        state.loading[key] = value;
      }
    },
    setGlobalLoading: (state, action) => {
      state.loading.global = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  openModal,
  closeModal,
  openConfirmationModal,
  closeConfirmationModal,
  addNotification,
  removeNotification,
  clearNotifications,
  setTheme,
  setLoading,
  setGlobalLoading,
} = uiSlice.actions;

export default uiSlice.reducer; 