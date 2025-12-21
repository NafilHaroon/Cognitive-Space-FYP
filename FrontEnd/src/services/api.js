import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000, // Increased to 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('cognitivespace_auth_token');
    if (token) {
      // TEMPORARY: Check if this is an old Firebase custom token and force logout
      try {
        const tokenParts = token.split('.');
        if (tokenParts.length === 3) {
          const payload = JSON.parse(atob(tokenParts[1]));
          console.log('🔍 Token payload:', payload);
          
          // TEMPORARILY DISABLED: Check if this is a Firebase custom token
          // if (payload.aud && payload.aud.includes('identitytoolkit.googleapis.com')) {
          //   console.warn('🚨 TEMPORARY: Detected old Firebase custom token, forcing logout...');
          //   console.warn('🚨 Token UID:', payload.uid);
          //   console.warn('🚨 Token audience:', payload.aud);
          //   
          //   // Clear all storage aggressively
          //   localStorage.clear();
          //   sessionStorage.clear();
          //   
          //   // Also clear any other possible storage keys
          //   const keysToRemove = [
          //     'cognitivespace_auth_token',
          //     'cognitivespace_user_data', 
          //     'cognitivespace_user_role',
          //     'cognitivespace_verification_status',
          //     'cognitivespace_last_login'
          //   ];
          //   keysToRemove.forEach(key => {
          //     localStorage.removeItem(key);
          //     sessionStorage.removeItem(key);
          //   });
          //   
          //   // Force redirect to login
          //   setTimeout(() => {
          //     window.location.href = '/login';
          //   }, 100);
          //   
          //   return config;
          // }
        }
      } catch (e) {
        console.warn('Token parsing failed:', e);
        // If token parsing fails, continue normally
      }
      
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Fix for FormData uploads: Don't set Content-Type for FormData
    // Let Axios automatically set multipart/form-data with boundary
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const message = error.message;
    console.log('🔍 API RESPONSE ERROR:', status ?? 'no-response', data ?? message);
    if (error.response?.status === 401) {
      console.log('🚨 401 ERROR DETECTED - Would redirect to login');
      // TEMPORARILY DISABLED: Token expired or invalid
      // localStorage.removeItem('cognitivespace_auth_token');
      // localStorage.removeItem('cognitivespace_user_data');
      // localStorage.removeItem('cognitivespace_user_role');
      // localStorage.removeItem('cognitivespace_verification_status');
      // localStorage.removeItem('cognitivespace_last_login');
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api; 