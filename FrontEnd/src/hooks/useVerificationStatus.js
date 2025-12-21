import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { authService } from '../services/authService';
import { storage } from '../utils/storage';

/**
 * Custom hook to check professional verification status
 * Returns verification status and loading state
 */
// Global state to prevent multiple API calls
let globalVerificationStatus = null;
let globalVerificationPromise = null;
let lastFetchTime = 0;
const CACHE_DURATION = 30000; // 30 seconds cache

export const useVerificationStatus = () => {
  const { userData } = useSelector((state) => state.auth);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (userData?.role === 'professional') {
      // First, try to get verification status from stored data (fetched during login)
      const storedVerificationStatus = authService.getStoredVerificationStatus();
      
      if (storedVerificationStatus && storedVerificationStatus.data) {
        const status = storedVerificationStatus.data;
        setVerificationStatus(status);
        setIsVerified(status.isVerified || false);
        setLoading(false); // Don't show loading if we have stored data
        return; // Exit early if we have stored data
      }
      
      // If no stored data, call the full verification check
      checkVerificationStatus();
    } else {
      setLoading(false);
    }
  }, [userData?.role]);

  const checkVerificationStatus = async () => {
    try {
      setError(null);
      
      // First, try to get verification status from stored data (fetched during login)
      const storedVerificationStatus = authService.getStoredVerificationStatus();
      if (storedVerificationStatus && storedVerificationStatus.data) {
        const status = storedVerificationStatus.data;
        setVerificationStatus(status);
        setIsVerified(status.isVerified || false);
        setLoading(false);
        return;
      }

      // Only set loading to true if we don't have stored data
      setLoading(true);

      // Check if we have cached data that's still fresh
      const now = Date.now();
      if (globalVerificationStatus && (now - lastFetchTime) < CACHE_DURATION) {
        setVerificationStatus(globalVerificationStatus);
        setIsVerified(globalVerificationStatus.isVerified || false);
        setLoading(false);
        return;
      }

      // If there's already a request in progress, wait for it
      if (globalVerificationPromise) {
        console.log('⏳ Waiting for existing verification request');
        const status = await globalVerificationPromise;
        setVerificationStatus(status);
        setIsVerified(status.isVerified || false);
        setLoading(false);
        return;
      }

      // Only make new request if no stored data available
      console.log('🔄 Making fresh verification status request (no stored data)');
      globalVerificationPromise = authService.getCertificationStatus();
      const response = await globalVerificationPromise;
      const status = response.data.certification;
      
      // Cache the result
      globalVerificationStatus = status;
      lastFetchTime = now;
      globalVerificationPromise = null;
      
      setVerificationStatus(status);
      setIsVerified(status.isVerified || false);
      
    } catch (error) {
      console.error('Error checking verification status:', error);
      setError(error);
      // For unverified professionals, assume they're not verified
      setIsVerified(false);
      setVerificationStatus({
        isVerified: false,
        verification_rejected: false,
        status: 'pending'
      });
      globalVerificationPromise = null; // Reset promise on error
    } finally {
      setLoading(false);
    }
  };

  const refreshVerificationStatus = () => {
    // Clear cache to force fresh fetch
    globalVerificationStatus = null;
    lastFetchTime = 0;
    checkVerificationStatus();
  };

  return {
    isVerified,
    verificationStatus,
    loading,
    error,
    refreshVerificationStatus,
    isProfessional: userData?.role === 'professional'
  };
};

// Function to clear verification cache (useful for logout)
export const clearVerificationCache = () => {
  globalVerificationStatus = null;
  globalVerificationPromise = null;
  lastFetchTime = 0;
  // Also clear stored verification data
  if (typeof storage !== 'undefined' && storage.removeVerificationStatus) {
    storage.removeVerificationStatus();
  }
};

export default useVerificationStatus;
