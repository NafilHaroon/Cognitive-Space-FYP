import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  UserIcon, 
  CameraIcon,
  CloudArrowUpIcon,
  TrashIcon,
  EyeIcon,
  BookOpenIcon,
  CalendarIcon,
  AcademicCapIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { updateUserProfile, uploadProfilePicture, deleteProfilePicture, restoreUserSession } from '../../store/slices/authSlice';
import Form from '../../components/ui/Form';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const StudentProfilePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userData, loading } = useSelector((state) => state.auth);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: ''
  });
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (userData) {
      setFormData({
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        phone: userData.phone || ''
      });
    }
  }, [userData]);

  // Auto-refresh session if createdAt is missing (for existing users)
  useEffect(() => {
    if (userData && !userData.createdAt) {
      console.log('🔄 Missing createdAt - refreshing user session to get latest data');
      dispatch(restoreUserSession());
    }
  }, [userData, dispatch]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleProfilePictureUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload a valid image file (JPEG, PNG, GIF, or WebP)');
      return;
    }

    // Validate file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size too large. Please upload an image smaller than 10MB');
      return;
    }

    try {
      setUploadingPicture(true);
      const formData = new FormData();
      formData.append('profilePicture', file);

      // Use Redux action to upload profile picture
      const result = await dispatch(uploadProfilePicture(formData));
      
      if (uploadProfilePicture.fulfilled.match(result)) {
        toast.success('Profile picture updated successfully!');
        // The Redux store will be automatically updated with the new profile picture
      } else {
        toast.error('Failed to upload profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      toast.error('Failed to upload profile picture');
    } finally {
      setUploadingPicture(false);
    }
  };


  const handleDeleteProfilePicture = async () => {
    if (!userData?.profilePicture) {
      toast.error('No profile picture to delete');
      return;
    }

    if (!window.confirm('Are you sure you want to delete your profile picture? This action cannot be undone.')) {
      return;
    }

    try {
      await dispatch(deleteProfilePicture()).unwrap();
      toast.success('Profile picture deleted successfully');
      // The Redux store will be automatically updated
    } catch (error) {
      toast.error(error?.message || 'Failed to delete profile picture');
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const updateData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone
      };

      await dispatch(updateUserProfile(updateData)).unwrap();
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error(error || 'Failed to update profile');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Student Profile</h1>
        <p className="text-blue-100">
          Manage your profile information and settings
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Picture */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <CameraIcon className="w-5 h-5 mr-2" />
            Profile Picture
          </h2>
          
          <div className="space-y-4">
            {/* Profile Picture */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative group">
                {userData?.profilePicture ? (
                  <img
                    src={userData.profilePicture}
                    alt="Profile"
                    className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center">
                    <UserIcon className="w-16 h-16 text-gray-400" />
                  </div>
                )}
                
                {/* Upload overlay - exactly like professional */}
                <div className="absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePictureUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    title="Upload profile picture"
                    disabled={uploadingPicture}
                  />
                  {uploadingPicture ? (
                    <LoadingSpinner size="sm" color="white" />
                  ) : (
                    <PencilIcon className="w-6 h-6 text-white" />
                  )}
                </div>
              </div>
              
              {userData?.profilePicture && (
                <div className="flex items-center space-x-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => window.open(userData.profilePicture, '_blank')}
                  >
                    <EyeIcon className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleDeleteProfilePicture}
                  >
                    <TrashIcon className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              )}
              
              <p className="text-xs text-gray-500 text-center">
                Hover over profile picture to upload a new one
              </p>
            </div>
          </div>
        </Card>

        {/* Profile Information */}
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <UserIcon className="w-5 h-5 mr-2" />
            Profile Information
          </h2>
          
          <Form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Form.Group label="First Name" error={errors.firstName} required>
                  <Form.Input
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    placeholder="Enter first name"
                  />
                </Form.Group>

                <Form.Group label="Last Name" error={errors.lastName} required>
                  <Form.Input
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    placeholder="Enter last name"
                  />
                </Form.Group>
              </div>

              <Form.Group label="Email">
                <Form.Input
                  name="email"
                  value={userData?.email || ''}
                  disabled
                  className="bg-gray-50"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Email cannot be changed
                </p>
              </Form.Group>

              <Form.Group label="Phone Number" error={errors.phone}>
                <Form.Input
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="Enter phone number"
                />
              </Form.Group>

              <Button
                type="submit"
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <LoadingSpinner size="sm" color="white" />
                ) : (
                  'Update Profile'
                )}
              </Button>
            </div>
          </Form>
        </Card>
      </div>

      {/* Account Information */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700">Account Type</h3>
            <p className="text-lg font-semibold text-gray-900 capitalize">
              {userData?.role || 'Student'}
            </p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700">Member Since</h3>
            <p className="text-lg font-semibold text-gray-900">
              {(() => {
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
                    month: 'long',
                    day: 'numeric'
                  });
                };
                
                const memberSince = formatDate(userData?.createdAt);
                console.log('📅 Member Since display:', {
                  rawCreatedAt: userData?.createdAt,
                  formattedDate: memberSince,
                  hasCreatedAt: !!userData?.createdAt
                });
                return memberSince;
              })()}
            </p>
          </div>
        </div>
      </Card>

      {/* Quick Navigation to Student Features */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <AcademicCapIcon className="w-5 h-5 mr-2" />
          Quick Access
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            variant="outline"
            onClick={() => navigate('/student/bought-courses')}
            className="h-auto p-4 flex flex-col items-center space-y-2"
          >
            <BookOpenIcon className="w-8 h-8 text-blue-600" />
            <span className="font-medium">My Courses</span>
            <span className="text-sm text-gray-600">Access purchased courses</span>
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate('/student/bookings')}
            className="h-auto p-4 flex flex-col items-center space-y-2"
          >
            <CalendarIcon className="w-8 h-8 text-green-600" />
            <span className="font-medium">Appointments</span>
            <span className="text-sm text-gray-600">Manage sessions</span>
          </Button>

          <Button
            variant="outline"
            onClick={() => navigate('/professionals')}
            className="h-auto p-4 flex flex-col items-center space-y-2"
          >
            <UserIcon className="w-8 h-8 text-purple-600" />
            <span className="font-medium">Professionals</span>
            <span className="text-sm text-gray-600">Browse experts</span>
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default StudentProfilePage; 