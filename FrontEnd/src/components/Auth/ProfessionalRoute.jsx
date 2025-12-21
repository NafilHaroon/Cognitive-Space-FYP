import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { authService } from '../../services/authService';
import LoadingSpinner from '../ui/LoadingSpinner';

const ProfessionalRoute = ({ children }) => {
  const { isAuthenticated, userData, loading } = useSelector((state) => state.auth);
  const [certificationStatus, setCertificationStatus] = useState(null);
  const [loadingCertification, setLoadingCertification] = useState(true);

  useEffect(() => {
    if (isAuthenticated && userData?.role === 'professional') {
      fetchCertificationStatus();
    } else {
      setLoadingCertification(false);
    }
  }, [isAuthenticated, userData]);

  const fetchCertificationStatus = async () => {
    try {
      setLoadingCertification(true);
      const response = await authService.getCertificationStatus();
      
      // SECURITY: Validate certification data integrity
      const certification = response.data.certification;
      if (!certification || typeof certification.isVerified !== 'boolean') {
        console.error('Invalid certification data received');
        setCertificationStatus({ isVerified: false });
        return;
      }
      
      setCertificationStatus(certification);
    } catch (error) {
      console.error('Failed to fetch certification status:', error);
      // Default to unverified on error
      setCertificationStatus({ isVerified: false });
    } finally {
      setLoadingCertification(false);
    }
  };

  if (loading || loadingCertification) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Verifying access..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (userData?.role !== 'professional') {
    return <Navigate to="/" replace />;
  }

  // If professional is not verified, redirect to waiting page
  if (!certificationStatus?.isVerified) {
    return <Navigate to="/professional/waiting" replace />;
  }

  return children;
};

export default ProfessionalRoute;
