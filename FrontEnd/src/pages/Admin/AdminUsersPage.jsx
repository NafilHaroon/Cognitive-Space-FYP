import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  UsersIcon, 
  UserIcon, 
  AcademicCapIcon, 
  ShieldCheckIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  EyeIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { fetchAllUsers } from '../../store/slices/adminSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const AdminUsersPage = () => {
  const dispatch = useDispatch();
  const { allUsers: users, loading } = useSelector((state) => state.admin);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);

  useEffect(() => {
    dispatch(fetchAllUsers());
  }, [dispatch]);

  const handleRefresh = () => {
    dispatch(fetchAllUsers());
  };

  const handleViewUser = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'student':
        return UserIcon;
      case 'professional':
        return AcademicCapIcon;
      case 'admin':
        return ShieldCheckIcon;
      default:
        return UsersIcon;
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'student':
        return 'bg-blue-100 text-blue-800';
      case 'professional':
        return 'bg-green-100 text-green-800';
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateInput) => {
    if (!dateInput) return 'N/A';
    try {
      let date;
      
      // Handle Firestore timestamp objects
      if (dateInput && typeof dateInput === 'object' && dateInput.toDate) {
        date = dateInput.toDate();
      } else if (dateInput && typeof dateInput === 'object' && dateInput.seconds) {
        // Handle Firestore timestamp with seconds property
        date = new Date(dateInput.seconds * 1000);
      } else {
        // Handle regular date strings
        date = new Date(dateInput);
      }
      
      if (isNaN(date.getTime())) return 'Invalid Date';
      
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      console.error('Date formatting error:', error, 'Input:', dateInput);
      return 'Invalid Date';
    }
  };

  // Filter users based on search and filters
  const filteredUsers = users?.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    // Only apply verification filter for professionals
    let matchesVerification = true;
    if (roleFilter === 'professional' && verificationFilter !== 'all') {
      if (verificationFilter === 'verified') {
        matchesVerification = user.isVerified === true;
      } else if (verificationFilter === 'pending') {
        matchesVerification = user.isVerified !== true;
      }
    }
    
    return matchesSearch && matchesRole && matchesVerification;
  }) || [];

  // Calculate user statistics
  const userStats = {
    total: users?.length || 0,
    students: users?.filter(u => u.role === 'student').length || 0,
    professionals: users?.filter(u => u.role === 'professional').length || 0,
    admins: users?.filter(u => u.role === 'admin').length || 0,
    verifiedProfessionals: users?.filter(u => u.role === 'professional' && u.isVerified === true).length || 0,
    pendingProfessionals: users?.filter(u => u.role === 'professional' && u.isVerified !== true).length || 0
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading users..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">User Management</h1>
            <p className="text-gray-600">Manage platform users, roles, and account status</p>
          </div>
          <Button
            onClick={handleRefresh}
            disabled={loading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* User Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <UsersIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Users</p>
                <p className="text-2xl font-bold text-gray-900">{userStats.total}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <UserIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Students</p>
                <p className="text-2xl font-bold text-gray-900">{userStats.students}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <AcademicCapIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Professionals</p>
                <p className="text-2xl font-bold text-gray-900">{userStats.professionals}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <ShieldCheckIcon className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Admins</p>
                <p className="text-2xl font-bold text-gray-900">{userStats.admins}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Search and Filters */}
        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                // Reset verification filter when role changes
                if (e.target.value !== 'professional') {
                  setVerificationFilter('all');
                }
              }}
              className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="professional">Professionals</option>
              <option value="admin">Administrators</option>
            </select>

            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              disabled={roleFilter !== 'professional'}
              className={`border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                roleFilter !== 'professional' ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
              }`}
            >
              <option value="all">
                {roleFilter === 'professional' ? 'All Verification Status' : 'Select Role First'}
              </option>
              {roleFilter === 'professional' && (
                <>
                  <option value="verified">Verified</option>
                  <option value="pending">Pending Verification</option>
                </>
              )}
            </select>
          </div>
        </Card>

        {/* Users List */}
        <div className="space-y-4">
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <Card key={user.uid} className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-lg ${getRoleColor(user.role)}`}>
                      {React.createElement(getRoleIcon(user.role), { className: 'w-6 h-6' })}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{user.name || 'Unnamed User'}</h3>
                      <p className="text-gray-600">{user.email}</p>
                      <p className="text-sm text-gray-500">
                        Joined on {formatDate(user.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(user.status || 'active')}`}>
                      {user.status || 'active'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">Role</p>
                    <p className="font-medium capitalize">{user.role}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs text-gray-500 mb-1">Status</p>
                    <p className="font-medium capitalize">{user.status || 'active'}</p>
                  </div>
                </div>

                {/* Professional-specific info */}
                {user.role === 'professional' && (
                  <div className="bg-blue-50 rounded-lg p-4 mb-4">
                    <h4 className="font-medium text-blue-900 mb-2">Professional Information</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-blue-700">Verification Status</p>
                        <p className="font-medium">
                          {user.isVerified ? 'Verified' : 'Pending Verification'}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-blue-700">Specialization</p>
                        <p className="font-medium">{user.specialization || 'Not specified'}</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewUser(user)}
                  >
                    <EyeIcon className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            <Card className="text-center py-12">
              <UsersIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
              <p className="text-gray-600">
                {searchTerm || roleFilter !== 'all' || verificationFilter !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'No users have been registered yet'}
              </p>
            </Card>
          )}
        </div>

        {/* User Details Modal */}
        {showUserModal && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">User Details</h2>
                  <Button
                    variant="outline"
                    onClick={() => setShowUserModal(false)}
                  >
                    Close
                  </Button>
                </div>

                <div className="space-y-6">
                  {/* Basic Information */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Basic Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Name</p>
                        <p className="text-gray-900">{selectedUser.name || 'Unnamed User'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Email</p>
                        <p className="text-gray-900">{selectedUser.email}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Role</p>
                        <p className="text-gray-900 capitalize">{selectedUser.role}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Status</p>
                        <p className="text-gray-900 capitalize">{selectedUser.status || 'active'}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">Joined</p>
                        <p className="text-gray-900">{formatDate(selectedUser.createdAt)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Professional Details */}
                  {selectedUser.role === 'professional' && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-3">Professional Details</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Verification Status</p>
                          <p className={`font-medium ${selectedUser.professional?.isVerified ? 'text-green-600' : 'text-yellow-600'}`}>
                            {selectedUser.professional?.isVerified ? 'Verified' : 'Pending Verification'}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Specialization</p>
                          <p className="text-gray-900">
                            {selectedUser.professional?.categories?.length > 0 
                              ? selectedUser.professional.categories.join(', ') 
                              : 'Not specified'
                            }
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Bio</p>
                          <p className="text-gray-900">{selectedUser.professional?.bio || 'No bio provided'}</p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-700">Certification</p>
                          <p className="text-gray-900">
                            {selectedUser.professional?.certification_url ? 'Uploaded' : 'Not uploaded'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsersPage; 