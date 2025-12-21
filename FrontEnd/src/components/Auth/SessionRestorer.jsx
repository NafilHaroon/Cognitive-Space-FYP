import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { restoreUserSession } from '../../store/slices/authSlice';

const SessionRestorer = ({ children }) => {
  const dispatch = useDispatch();
  const { isAuthenticated, loading } = useSelector((state) => state.auth);

  useEffect(() => {
    // Only attempt to restore session if not already authenticated
    if (!isAuthenticated && !loading) {
      console.log('Attempting to restore user session...');
      dispatch(restoreUserSession());
    }
  }, [dispatch, isAuthenticated, loading]);

  // Show loading spinner while restoring session
  if (loading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Restoring your session...</p>
        </div>
      </div>
    );
  }

  return children;
};

export default SessionRestorer;
