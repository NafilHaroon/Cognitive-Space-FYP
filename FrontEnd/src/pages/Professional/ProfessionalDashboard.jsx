import React from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const ProfessionalDashboard = () => {
  const { userData, loading } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-6"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Professional Dashboard</h1>
            
            {/* Welcome Message */}
            <div className="mb-6">
              <h2 className="text-lg font-medium text-gray-900">Welcome, {userData?.firstName}!</h2>
              <p className="text-gray-600">Manage your professional profile and verification status.</p>
            </div>

            {/* Verification Status */}
            <div className="mb-8">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Verification Status</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="h-5 w-5 text-blue-400 mr-2" />
                  <span className="text-blue-800">
                    Your certification was uploaded during registration and is currently under review. 
                    You will be notified once verification is complete.
                  </span>
                </div>
              </div>
            </div>

            {/* Information Message */}
            <div className="mb-8">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Next Steps</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Your certification is being reviewed by our admin team</li>
                  <li>• This process typically takes 1-3 business days</li>
                  <li>• You will receive an email notification once verified</li>
                  <li>• After verification, you can upload courses and accept appointments</li>
                </ul>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <button
                  onClick={() => navigate('/professional/profile')}
                  className="p-4 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <div className="font-medium">View Profile</div>
                    <div className="text-sm text-gray-500">View your professional information</div>
                  </div>
                </button>
                
                <button
                  onClick={() => navigate('/professional/profile/edit')}
                  className="p-4 text-left border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div>
                    <div className="font-medium">Edit Profile</div>
                    <div className="text-sm text-gray-500">Update your professional information</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalDashboard;