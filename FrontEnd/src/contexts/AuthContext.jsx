// AuthContext.jsx - Authentication context (legacy support)
import React, { createContext, useContext } from 'react';
import { useSelector } from 'react-redux';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// AuthProvider component that provides auth state from Redux
export const AuthProvider = ({ children }) => {
  const authState = useSelector((state) => state.auth);
  
  const value = {
    user: authState.userData,
    isAuthenticated: !!authState.userData,
    loading: authState.loading,
    token: authState.token,
    role: authState.role,
    isVerified: authState.isVerified,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
