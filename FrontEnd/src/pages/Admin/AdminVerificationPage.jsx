import React, { useState, useEffect } from 'react';
import { 
  CheckCircleIcon, 
  XCircleIcon, 
  EyeIcon,
  ClockIcon,
  UserIcon,
  AcademicCapIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  ChartBarIcon,
  ListBulletIcon,
  FunnelIcon,
  ArrowDownTrayIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import api from '../../config/api';

const AdminVerificationPage = () => {
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [verifiedProfessionals, setVerifiedProfessionals] = useState([]);
  const [verificationLogs, setVerificationLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedProfessional, setSelectedProfessional] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [processingId, setProcessingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('');
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedAction, setSelectedAction] = useState(null);
  const [stats, setStats] = useState({
    totalPending: 0,
    totalVerified: 0,
    totalRejected: 0,
    todayApprovals: 0
  });

  useEffect(() => {
    fetchVerificationData();
  }, []);

  const fetchVerificationData = async () => {
    try {
      setLoading(true);
      // Use the same API endpoints as other admin pages for consistency
      const [pendingRes, allUsersRes, logsRes, statsRes] = await Promise.all([
        fetch('http://localhost:5000/api/admin/verification').then(res => res.json()),
        fetch('http://localhost:5000/api/admin/users').then(res => res.json()),
        fetch('http://localhost:5000/api/admin/verification-logs?limit=20').then(res => res.json()),
        fetch('http://localhost:5000/api/admin/certification-stats').then(res => res.json())
      ]);
      
      setPendingVerifications(pendingRes.verificationQueue || []);
      
      // Filter verified professionals from all users (same logic as users page)
      const verifiedProfessionals = (allUsersRes.users || []).filter(user => 
        user.role === 'professional' && user.isVerified === true
      );
      setVerifiedProfessionals(verifiedProfessionals);
      
      setVerificationLogs(logsRes.logs || []);
      
      // Calculate stats
      const today = new Date().toDateString();
      const todayApprovals = (logsRes.logs || []).filter(log => 
        log.action === 'approved' && 
        new Date(log.timestamp).toDateString() === today
      ).length;
      
      setStats({
        totalPending: pendingRes.verificationQueue?.length || 0,
        totalVerified: verifiedProfessionals.length,
        totalRejected: (logsRes.logs || []).filter(log => log.action === 'rejected').length,
        todayApprovals
      });
    } catch (error) {
      console.error('Error fetching verification data:', error);
      toast.error('Failed to load verification data');
    } finally {
      setLoading(false);
    }
  };

  const handleVerification = async (professionalId, action, reason = '', notes = '') => {
    try {
      setProcessingId(professionalId);
      
      if (action === 'approve') {
        await fetch(`http://localhost:5000/api/admin/verification/approve/${professionalId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: notes || 'Approved by admin' })
        });
        toast.success('Professional approved successfully');
      } else {
        await fetch(`http://localhost:5000/api/admin/verification/reject/${professionalId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason })
        });
        toast.success('Professional rejected successfully');
      }
      
      // Refresh data
      await fetchVerificationData();
      
      // Close modals
      setShowDetails(false);
      setShowRejectionModal(false);
      setShowApprovalModal(false);
      setSelectedProfessional(null);
      setRejectionReason('');
      setApprovalNotes('');
    } catch (error) {
      console.error('Error processing verification:', error);
      toast.error(`Failed to ${action} professional`);
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveClick = (professional) => {
    setSelectedProfessional(professional);
    setShowApprovalModal(true);
  };

  const handleRejectClick = (professional) => {
    setSelectedProfessional(professional);
    setShowRejectionModal(true);
  };

  const handleApproveSubmit = () => {
    if (selectedProfessional) {
      handleVerification(selectedProfessional.uid, 'approve', '', approvalNotes);
    }
  };

  const handleRejectSubmit = () => {
    if (selectedProfessional && rejectionReason.trim()) {
      handleVerification(selectedProfessional.uid, 'reject', rejectionReason);
    } else {
      toast.error('Please provide a rejection reason');
    }
  };

  const handleViewDetails = (professional) => {
    // Handle both pending (direct certification_url) and verified (nested professional.certification_url) professionals
    const certificationUrl = professional.certification_url || professional.professional?.certification_url;
    
    console.log('🔍 PDF Viewer Debug - Opening professional details:', {
      uid: professional.uid,
      name: professional.name,
      email: professional.email,
      hasCertificationUrl: !!certificationUrl,
      certificationUrl: certificationUrl,
      categories: professional.categories || professional.professional?.categories,
      dataStructure: {
        directCertificationUrl: !!professional.certification_url,
        nestedCertificationUrl: !!professional.professional?.certification_url,
        professionalData: !!professional.professional
      }
    });
    
    // Normalize the professional data structure for consistent access
    const normalizedProfessional = {
      ...professional,
      certification_url: certificationUrl,
      categories: professional.categories || professional.professional?.categories,
      bio: professional.bio || professional.professional?.bio,
      certification_uploaded_at: professional.certification_uploaded_at || professional.professional?.certification_uploaded_at
    };
    
    setSelectedProfessional(normalizedProfessional);
    setShowDetails(true);
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedProfessional(null);
  };

  const formatDate = (dateInput) => {
    if (!dateInput) return 'N/A';
    
    let date;
    
    // Handle Firebase timestamp objects
    if (dateInput._seconds) {
      date = new Date(dateInput._seconds * 1000);
    } else if (typeof dateInput === 'string') {
      date = new Date(dateInput);
    } else if (dateInput instanceof Date) {
      date = dateInput;
    } else {
      return 'N/A';
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'N/A';
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      psychologist: 'bg-purple-100 text-purple-800',
      psychiatrist: 'bg-blue-100 text-blue-800',
      counselors: 'bg-green-100 text-green-800',
      mental_health_professional: 'bg-orange-100 text-orange-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const getVerificationStatus = (professional) => {
    if (professional.isVerified) {
      return {
        status: 'verified',
        color: 'bg-green-100 text-green-800',
        icon: CheckCircleIcon,
        text: 'Verified'
      };
    } else if (professional.verificationRejected) {
      return {
        status: 'rejected',
        color: 'bg-red-100 text-red-800',
        icon: XCircleIcon,
        text: 'Rejected'
      };
    } else {
      return {
        status: 'pending',
        color: 'bg-yellow-100 text-yellow-800',
        icon: ClockIcon,
        text: 'Pending Review'
      };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading verification data..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Professional Verification</h1>
            <p className="text-gray-600">
              Review and manage professional credential verification requests
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={fetchVerificationData}
            disabled={loading}
            className="flex items-center"
          >
            <ArrowPathIcon className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <ClockIcon className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Review</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalPending}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircleIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalVerified}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircleIcon className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Rejected</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalRejected}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ChartBarIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Today's Approvals</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.todayApprovals}
                </p>
              </div>
            </div>
          </Card>


          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <UserIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Professionals</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalVerified}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <nav className="flex space-x-8 px-6 border-b border-gray-200">
            {[
              { id: 'pending', label: 'Pending Review', count: pendingVerifications.length, icon: ClockIcon },
              { id: 'verified', label: 'Verified', count: verifiedProfessionals.length, icon: CheckCircleIcon },
              { id: 'logs', label: 'Activity Logs', count: verificationLogs.length, icon: ListBulletIcon }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span className="bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {activeTab === 'pending' && (
            <div>
              {pendingVerifications.length === 0 ? (
                <Card className="p-12">
                  <div className="text-center">
                    <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No pending verifications</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      All professional verification requests have been processed.
                    </p>
                  </div>
                </Card>
              ) : (
                <div className="space-y-4">
                  {pendingVerifications.map((professional) => {
                    const statusInfo = getVerificationStatus(professional);
                    const StatusIcon = statusInfo.icon;

                    return (
                      <Card key={professional.uid} className="p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                          {/* Professional Info */}
                          <div className="flex-1 mb-4 lg:mb-0">
                            <div className="flex items-start space-x-4">
                              <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center">
                                {professional.profilePicture ? (
                                  <img
                                    src={professional.profilePicture}
                                    alt={professional.name}
                                    className="w-full h-full rounded-full object-cover"
                                  />
                                ) : (
                                  <UserIcon className="w-6 h-6 text-white" />
                                )}
                              </div>
                              
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-2">
                                  <h3 className="text-lg font-semibold text-gray-900">
                                    {professional.name}
                                  </h3>
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                                    <StatusIcon className="w-3 h-3 inline mr-1" />
                                    {statusInfo.text}
                                  </span>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <span className="text-gray-500">Email:</span>
                                    <span className="ml-2 text-gray-900">{professional.email}</span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Categories:</span>
                                    <span className="ml-2 text-gray-900">
                                      {(professional.categories || professional.professional?.categories)?.join(', ') || 'Not specified'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Certification:</span>
                                    <span className="ml-2 text-gray-900">
                                      {(professional.certification_url || professional.professional?.certification_url) ? (
                                        <a 
                                          href={professional.certification_url || professional.professional?.certification_url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-primary-600 hover:text-primary-700"
                                        >
                                          View PDF
                                        </a>
                                      ) : 'Not uploaded'}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500">Uploaded:</span>
                                    <span className="ml-2 text-gray-900">
                                      {(professional.certification_uploaded_at || professional.professional?.certification_uploaded_at)
                                        ? formatDate(professional.certification_uploaded_at || professional.professional?.certification_uploaded_at)
                                        : 'N/A'
                                      }
                                    </span>
                                  </div>
                                </div>

                                {(professional.bio || professional.professional?.bio) && (
                                  <div className="mt-3">
                                    <span className="text-gray-500 text-sm">Bio:</span>
                                    <p className="text-gray-700 mt-1 text-sm">
                                      {professional.bio || professional.professional?.bio}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex flex-col space-y-2 lg:ml-6">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDetails(professional)}
                              className="w-full lg:w-auto"
                            >
                              <EyeIcon className="w-4 h-4 mr-1" />
                              View Details
                            </Button>
                            
                            <div className="flex space-x-2">
                              <Button
                                onClick={() => handleVerification(professional.uid, 'approve')}
                                disabled={processingId === professional.uid}
                                size="sm"
                                className="flex-1"
                                variant="primary"
                              >
                                <CheckCircleIcon className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                onClick={() => handleVerification(professional.uid, 'reject')}
                                disabled={processingId === professional.uid}
                                size="sm"
                                className="flex-1"
                                variant="danger"
                              >
                                <XCircleIcon className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'verified' && (
            <div>
              {verifiedProfessionals.length === 0 ? (
                <Card className="p-12">
                  <div className="text-center">
                    <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No verified professionals</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      No professionals have been verified yet.
                    </p>
                  </div>
                </Card>
              ) : (
                <div className="space-y-4">
                  {verifiedProfessionals.map((professional) => {
                    const statusInfo = getVerificationStatus(professional);
                    const StatusIcon = statusInfo.icon;

                    return (
                      <Card key={professional.uid} className="p-6">
                        <div className="flex items-start space-x-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
                            {professional.profilePicture ? (
                              <img
                                src={professional.profilePicture}
                                alt={professional.name}
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              <UserIcon className="w-6 h-6 text-white" />
                            )}
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">
                                {professional.name}
                              </h3>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                                <StatusIcon className="w-3 h-3 inline mr-1" />
                                {statusInfo.text}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Email:</span>
                                <span className="ml-2 text-gray-900">{professional.email}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Verified:</span>
                                <span className="ml-2 text-gray-900">
                                  {formatDate(professional.verifiedAt || professional.updatedAt)}
                                </span>
                              </div>
                              {professional.professional?.specializations && (
                                <div className="md:col-span-2">
                                  <span className="text-gray-500">Specializations:</span>
                                  <span className="ml-2 text-gray-900">
                                    {professional.professional.specializations.join(', ')}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewDetails(professional)}
                          >
                            <EyeIcon className="w-4 h-4 mr-1" />
                            View Details
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Logs Tab */}
          {activeTab === 'logs' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Verification Logs</h3>
                <Button
                  variant="outline"
                  onClick={fetchVerificationData}
                  disabled={loading}
                >
                  <ArrowPathIcon className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>

              {verificationLogs.length === 0 ? (
                <div className="text-center py-12">
                  <ListBulletIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No verification logs</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Verification actions will appear here.
                  </p>
                </div>
              ) : (
                <div className="bg-white shadow overflow-hidden sm:rounded-md">
                  <ul className="divide-y divide-gray-200">
                    {verificationLogs.map((log, index) => (
                      <li key={index} className="px-6 py-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              log.action === 'approved' ? 'bg-green-100' : 'bg-red-100'
                            }`}>
                              {log.action === 'approved' ? (
                                <CheckCircleIcon className="w-4 h-4 text-green-600" />
                              ) : (
                                <XCircleIcon className="w-4 h-4 text-red-600" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">
                                Professional {log.action === 'approved' ? 'Approved' : 'Rejected'}
                              </p>
                              <p className="text-sm text-gray-500">
                                {log.user_name || 'Unknown Professional'} ({log.user_email || 'No email'})
                              </p>
                              <p className="text-xs text-gray-400">
                                {formatDate(log.timestamp)}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-900">Admin ID: {log.admin_id}</p>
                            {log.notes && (
                              <p className="text-sm text-gray-500 mt-1 max-w-xs truncate">
                                {log.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Professional Details Modal */}
      {showDetails && selectedProfessional && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Professional Details</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={closeDetails}
                >
                  <XCircleIcon className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                    <p className="text-gray-900">{selectedProfessional.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <p className="text-gray-900">{selectedProfessional.email}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
                    <p className="text-gray-900">{selectedProfessional.role}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Registration Date</label>
                    <p className="text-gray-900">{formatDate(selectedProfessional.createdAt)}</p>
                  </div>
                </div>

                {/* Professional Details */}
                {selectedProfessional.professional && (
                  <>
                    {selectedProfessional.professional.bio && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
                        <p className="text-gray-900">{selectedProfessional.professional.bio}</p>
                      </div>
                    )}

                    {selectedProfessional.professional.specializations && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Specializations</label>
                        <div className="flex flex-wrap gap-2">
                          {selectedProfessional.professional.specializations.map((spec, index) => (
                            <span
                              key={index}
                              className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm"
                            >
                              {spec}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedProfessional.professional.education && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Education</label>
                        <p className="text-gray-900">{selectedProfessional.professional.education}</p>
                      </div>
                    )}

                    {selectedProfessional.professional.experience && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Experience</label>
                        <p className="text-gray-900">{selectedProfessional.professional.experience}</p>
                      </div>
                    )}

                    {selectedProfessional.professional.certifications && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Certifications</label>
                        <ul className="list-disc list-inside text-gray-900 space-y-1">
                          {selectedProfessional.professional.certifications.map((cert, index) => (
                            <li key={index}>{cert}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {/* Verification Status */}
                <div className="border-t pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Verification Status</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getVerificationStatus(selectedProfessional).color}`}>
                        {getVerificationStatus(selectedProfessional).text}
                      </span>
                    </div>
                    {selectedProfessional.verifiedAt && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Verified On</label>
                        <p className="text-gray-900">{formatDate(selectedProfessional.verifiedAt)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Certification PDF Viewer */}
                {selectedProfessional.certification_url && (
                  <div className="border-t pt-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">Certification Document</h4>
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <DocumentTextIcon className="w-5 h-5 text-blue-600" />
                          <span className="text-sm font-medium text-gray-900">Professional Certification</span>
                        </div>
                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              window.open(selectedProfessional.certification_url, '_blank');
                            }}
                          >
                            <EyeIcon className="w-4 h-4 mr-1" />
                            View PDF
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = selectedProfessional.certification_url;
                              link.download = `certification-${selectedProfessional.name}.pdf`;
                              link.target = '_blank';
                              link.click();
                            }}
                          >
                            <ArrowDownTrayIcon className="w-4 h-4 mr-1" />
                            Download PDF
                          </Button>
                        </div>
                      </div>
                      <div className="bg-white rounded border">
                        <div className="p-4 border-b">
                          <h5 className="text-lg font-medium text-gray-900 mb-2">Certification Document</h5>
                          <p className="text-sm text-gray-600 mb-3">
                            View the professional certification document below
                          </p>
                        </div>
                        <div className="relative" style={{ height: '600px' }}>
                          {/* PDF Viewer */}
                          <iframe
                            src={`${selectedProfessional.certification_url}#toolbar=0&navpanes=0&scrollbar=0&view=FitH&page=1&zoom=75`}
                            className="w-full h-full border-0 rounded-lg"
                            title="Professional Certification PDF"
                            style={{ 
                              border: 'none',
                              borderRadius: '8px'
                            }}
                          />
                          
                          {/* Fallback UI for when PDF doesn't load */}
                          <div 
                            id="pdf-fallback" 
                            className="absolute inset-0 bg-white border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center" 
                            style={{ display: 'none' }}
                          >
                            <div className="text-center p-8">
                              <DocumentTextIcon className="w-20 h-20 text-gray-400 mx-auto mb-4" />
                              <h5 className="text-xl font-semibold text-gray-900 mb-2">PDF Preview Not Available</h5>
                              <p className="text-gray-600 mb-4 max-w-md mx-auto">
                                The PDF cannot be displayed inline due to browser restrictions or CORS policies. 
                                This is common with external PDF hosting services.
                              </p>
                              <p className="text-sm text-gray-500 mb-6">
                                PDF URL: {selectedProfessional.certification_url ? 'Available' : 'Not found'}
                              </p>
                              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                <button 
                                  onClick={() => {
                                    console.log('🔍 Opening PDF in new tab:', selectedProfessional.certification_url);
                                    window.open(selectedProfessional.certification_url, '_blank');
                                  }}
                                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center transition-colors"
                                >
                                  <EyeIcon className="w-5 h-5 mr-2" />
                                  View PDF
                                </button>
                                <button 
                                  onClick={() => {
                                    console.log('📥 Downloading PDF:', selectedProfessional.certification_url);
                                    const link = document.createElement('a');
                                    link.href = selectedProfessional.certification_url;
                                    link.download = `certification-${selectedProfessional.name.replace(/\s+/g, '-')}.pdf`;
                                    link.target = '_blank';
                                    link.click();
                                  }}
                                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center justify-center transition-colors"
                                >
                                  <ArrowDownTrayIcon className="w-5 h-5 mr-2" />
                                  Download PDF
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {!selectedProfessional.isVerified && !selectedProfessional.verificationRejected && (
                  <div className="border-t pt-6">
                    <div className="flex space-x-3">
                      <Button
                        onClick={() => handleApproveClick(selectedProfessional)}
                        disabled={processingId === selectedProfessional.uid}
                        className="flex-1"
                        variant="primary"
                      >
                        <CheckCircleIcon className="w-4 h-4 mr-2" />
                        Approve Professional
                      </Button>
                      <Button
                        onClick={() => handleRejectClick(selectedProfessional)}
                        disabled={processingId === selectedProfessional.uid}
                        className="flex-1"
                        variant="danger"
                      >
                        <XCircleIcon className="w-4 h-4 mr-2" />
                        Reject Professional
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectionModal && selectedProfessional && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Reject Professional</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowRejectionModal(false);
                    setRejectionReason('');
                  }}
                >
                  <XCircleIcon className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  Are you sure you want to reject <strong>{selectedProfessional.name}</strong>'s application?
                </p>
                <p className="text-xs text-red-600 mb-4">
                  ⚠️ This action will permanently delete their account and all data. This cannot be undone.
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rejection Reason *
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Please provide a detailed reason for rejection..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  rows={4}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  This reason will be included in the rejection email sent to the professional.
                </p>
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectionModal(false);
                    setRejectionReason('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  onClick={handleRejectSubmit}
                  disabled={!rejectionReason.trim() || processingId === selectedProfessional.uid}
                  className="flex-1"
                >
                  {processingId === selectedProfessional.uid ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                      Rejecting...
                    </>
                  ) : (
                    <>
                      <XCircleIcon className="w-4 h-4 mr-2" />
                      Reject & Delete Account
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approval Modal */}
      {showApprovalModal && selectedProfessional && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Approve Professional</h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowApprovalModal(false);
                    setApprovalNotes('');
                  }}
                >
                  <XCircleIcon className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  Are you sure you want to approve <strong>{selectedProfessional.name}</strong>'s application?
                </p>
                <p className="text-xs text-green-600 mb-4">
                  ✅ This will grant them full access to the professional dashboard and features.
                </p>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Approval Notes (Optional)
                </label>
                <textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="Add any notes about this approval..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  rows={3}
                />
              </div>

              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowApprovalModal(false);
                    setApprovalNotes('');
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleApproveSubmit}
                  disabled={processingId === selectedProfessional.uid}
                  className="flex-1"
                >
                  {processingId === selectedProfessional.uid ? (
                    <>
                      <ArrowPathIcon className="w-4 h-4 mr-2 animate-spin" />
                      Approving...
                    </>
                  ) : (
                    <>
                      <CheckCircleIcon className="w-4 h-4 mr-2" />
                      Approve Professional
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVerificationPage; 