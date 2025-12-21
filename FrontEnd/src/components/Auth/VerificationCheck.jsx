import React, { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import Card from '../ui/Card';
import Button from '../ui/Button';

const VerificationCheck = ({ children, redirectTo = '/professional/waiting' }) => {
  const { userData, certificationStatus } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is a professional and not verified
    if (userData?.role === 'professional' && certificationStatus && !certificationStatus.isVerified) {
      navigate(redirectTo);
    }
  }, [userData, certificationStatus, navigate, redirectTo]);

  // If not verified, show a loading state while redirecting
  if (userData?.role === 'professional' && certificationStatus && !certificationStatus.isVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="max-w-md w-full mx-4">
          <div className="text-center p-6">
            <ExclamationTriangleIcon className="mx-auto h-12 w-12 text-yellow-500 mb-4" />
            <h2 className="text-lg font-semibold text-gray-900 mb-2">
              Verification Required
            </h2>
            <p className="text-gray-600 mb-4">
              Redirecting you to the verification page...
            </p>
            <Button
              onClick={() => navigate(redirectTo)}
              className="w-full"
            >
              Go to Verification Page
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // If verified or not a professional, render children
  return children;
};

export default VerificationCheck;
