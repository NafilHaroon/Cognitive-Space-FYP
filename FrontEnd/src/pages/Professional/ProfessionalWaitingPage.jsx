import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ClockIcon, 
  DocumentTextIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon,
  ArrowPathIcon,
  EnvelopeIcon,
  PhoneIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { useVerificationStatus } from '../../hooks/useVerificationStatus';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const ProfessionalWaitingPage = () => {
  const { userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { isVerified, verificationStatus, loading, refreshVerificationStatus } = useVerificationStatus();
  const [refreshing, setRefreshing] = useState(false);

  // NO MORE REDIRECTS - This page only shows for unverified professionals
  // Verified professionals should NEVER reach this page

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await refreshVerificationStatus();
      toast.success('Verification status refreshed');
    } catch (error) {
      toast.error('Failed to refresh verification status');
    } finally {
      setRefreshing(false);
    }
  };


  const getStatusInfo = () => {
    // If we're still loading or no status yet, show pending status
    // This assumes certification was uploaded during registration
    if (!verificationStatus) {
      return {
        status: 'pending',
        icon: ClockIcon,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        title: 'Verification Pending',
        message: 'Your certification has been submitted and is under review. We will notify you once the verification process is complete.',
        actionText: 'View Profile',
        actionLink: '/professional/profile',
        steps: [
          'Your certification has been submitted for review',
          'Our admin team is verifying your credentials',
          'You will receive an email notification once verified',
          'This process typically takes 1-3 business days',
          'After verification, you can upload courses for selling',
          'You can set your availability for Google Meet sessions'
        ]
      };
    }

    // Check verification status from backend
    if (verificationStatus.verification_status === 'no-certification') {
      return {
        status: 'no-certification',
        icon: ExclamationTriangleIcon,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        title: 'Certification Required',
        message: 'Please upload your professional certification during registration to begin the verification process.',
        actionText: null, // No action available - they must register with certification
        actionLink: null,
        steps: [
          'Upload your professional certification document (PDF) during registration',
          'Our admin team will review your credentials',
          'You will receive an email notification once verified',
          'Access all professional features after verification',
          'Upload courses for selling to students',
          'Set your availability for Google Meet sessions'
        ]
      };
    }

    if (verificationStatus.isVerified) {
      return {
        status: 'verified',
        icon: CheckCircleIcon,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        title: 'Verification Complete!',
        message: 'Your account has been verified. You can now access all professional features.',
        actionText: 'Go to Dashboard',
        actionLink: '/professional/dashboard',
        steps: [
          'Your certification has been verified',
          'You can now create and manage courses',
          'Book appointments with students',
          'Access all professional features'
        ]
      };
    }

    if (verificationStatus.verification_rejected) {
      return {
        status: 'rejected',
        icon: XCircleIcon,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        title: 'Verification Rejected',
        message: 'Your certification was not approved. Please review the feedback and upload a new certification.',
        actionText: 'Upload New Certification',
        actionLink: '/professional/profile/edit',
        steps: [
          'Review the rejection reason provided by admin',
          'Upload a new or corrected certification document',
          'Ensure all information is clear and valid',
          'Resubmit for verification'
        ]
      };
    }

    // Default to pending status for any other case
    return {
      status: 'pending',
      icon: ClockIcon,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      title: 'Verification Pending',
      message: 'Your certification is under review. We will notify you once the verification process is complete.',
      actionText: 'View Profile',
      actionLink: '/professional/profile',
      steps: [
        'Your certification has been submitted for review',
        'Our admin team is verifying your credentials',
        'You will receive an email notification once verified',
        'This process typically takes 1-3 business days',
        'After verification, you can upload courses for selling',
        'You can set your availability for Google Meet sessions'
      ]
    };
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading verification status..." />
      </div>
    );
  }

  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  return (
    <div className="min-h-screen bg-theme-background py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Professional Verification
          </h1>
          <p className="text-lg text-gray-600">
            Welcome, {userData?.firstName || 'Professional'}! Your account is being reviewed.
          </p>
        </div>

        {/* Status Card */}
        <Card className={`p-8 ${statusInfo.bgColor} ${statusInfo.borderColor} border-2`}>
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-white mb-6">
              <StatusIcon className={`h-8 w-8 ${statusInfo.color}`} />
            </div>
            
            <h2 className={`text-2xl font-bold mb-4 ${statusInfo.color}`}>
              {statusInfo.title}
            </h2>
            
            <p className="text-lg text-gray-700 mb-6 max-w-2xl mx-auto">
              {statusInfo.message}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {statusInfo.actionText && statusInfo.actionLink && (
                <Button 
                  variant="primary" 
                  size="lg"
                  onClick={() => navigate(statusInfo.actionLink)}
                >
                  {statusInfo.actionText}
                </Button>
              )}
              
              <Button 
                variant="secondary" 
                size="lg"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <ArrowPathIcon className={`w-5 h-5 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh Status'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Verification Details */}
        {verificationStatus && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Certification Info */}
            <Card className="p-6">
              <div className="flex items-center mb-4">
                <DocumentTextIcon className="w-6 h-6 text-blue-600 mr-3" />
                <h3 className="text-lg font-semibold text-gray-900">Certification Details</h3>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-600">Status:</span>
                  <span className={`text-sm font-medium ${
                    verificationStatus.isVerified ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {verificationStatus.isVerified ? 'Verified' : 'Under Review'}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-gray-600">Uploaded:</span>
                  <span className="text-sm text-gray-900">
                    {formatDate(verificationStatus.uploaded_at)}
                  </span>
                </div>
                
                {verificationStatus.verified_at && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-600">Verified:</span>
                    <span className="text-sm text-gray-900">
                      {formatDate(verificationStatus.verified_at)}
                    </span>
                  </div>
                )}
                
                {verificationStatus.verification_notes && (
                  <div className="pt-3 border-t border-gray-200">
                    <span className="text-sm font-medium text-gray-600 block mb-2">
                      {verificationStatus.verification_rejected ? 'Rejection Reason:' : 'Admin Notes:'}
                    </span>
                    <p className={`text-sm p-3 rounded-lg ${
                      verificationStatus.verification_rejected 
                        ? 'text-red-700 bg-red-50 border border-red-200' 
                        : 'text-gray-700 bg-gray-50'
                    }`}>
                      {verificationStatus.verification_notes}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* What's Next */}
            <Card className="p-6">
              <div className="flex items-center mb-4">
                <ClockIcon className="w-6 h-6 text-purple-600 mr-3" />
                <h3 className="text-lg font-semibold text-gray-900">What's Next?</h3>
              </div>
              
              <div className="space-y-4">
                {statusInfo.steps.map((step, index) => (
                  <div key={index} className="flex items-start">
                    <div className="flex-shrink-0">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        statusInfo.status === 'verified' 
                          ? 'bg-green-100' 
                          : statusInfo.status === 'rejected'
                          ? 'bg-red-100'
                          : index === 0 
                            ? 'bg-yellow-100' 
                            : 'bg-gray-100'
                      }`}>
                        {statusInfo.status === 'verified' ? (
                          <CheckCircleIcon className="w-4 h-4 text-green-600" />
                        ) : statusInfo.status === 'rejected' ? (
                          <XCircleIcon className="w-4 h-4 text-red-600" />
                        ) : (
                          <span className={`text-xs font-bold ${
                            index === 0 ? 'text-yellow-600' : 'text-gray-600'
                          }`}>
                            {index + 1}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-gray-700">{step}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* Contact Information */}
        <Card className="mt-8 p-6">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Need Help?
            </h3>
            <p className="text-gray-600 mb-6">
              If you have questions about the verification process or need assistance, 
              please don't hesitate to contact our support team.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a 
                href="mailto:support@cognitivespace.com"
                className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <EnvelopeIcon className="w-5 h-5 mr-2 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Email Support</span>
              </a>
              
              <a 
                href="tel:+1-555-0123"
                className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <PhoneIcon className="w-5 h-5 mr-2 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Call Support</span>
              </a>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ProfessionalWaitingPage;
