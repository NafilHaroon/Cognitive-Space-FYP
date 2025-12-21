import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  UserIcon, 
  DocumentTextIcon, 
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  XMarkIcon,
  ArrowLeftIcon,
  PencilIcon
} from '@heroicons/react/24/outline';
import { authService } from '../../services/authService';
import { uploadProfilePicture } from '../../store/slices/authSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Form from '../../components/ui/Form';
import toast from 'react-hot-toast';

const ProfessionalProfileEditPage = () => {
  const { userData } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [professional, setProfessional] = useState(null);
  const [certificationStatus, setCertificationStatus] = useState(null);
  const [formData, setFormData] = useState({
    bio: '',
    categories: [],
    education: '',
    experience: '',
    specializations: [],
    languages: [],
    location: ''
  });
  const [errors, setErrors] = useState({});

  const professionalCategories = [
    { value: 'psychologist', label: 'Psychologist' },
    { value: 'psychiatrist', label: 'Psychiatrist' },
    { value: 'counselors', label: 'Counselors' },
    { value: 'mental_health_professional', label: 'Mental Health Professional' }
  ];

  // Helper function to format dates (handles Firebase Timestamp and regular Date)
  const formatDate = (dateValue) => {
    if (!dateValue) return 'N/A';
    
    console.log('🔍 Formatting date:', dateValue, 'Type:', typeof dateValue);
    
    try {
      let date;
      
      // Handle Firebase Timestamp with toDate() method
      if (dateValue && typeof dateValue.toDate === 'function') {
        console.log('📅 Firebase Timestamp with toDate method');
        date = dateValue.toDate();
      }
      // Handle Firebase Timestamp with seconds
      else if (dateValue.seconds) {
        console.log('📅 Firebase Timestamp with seconds:', dateValue.seconds);
        date = new Date(dateValue.seconds * 1000);
      }
      // Handle Firebase Timestamp with _seconds
      else if (dateValue._seconds) {
        console.log('📅 Firebase Timestamp with _seconds:', dateValue._seconds);
        date = new Date(dateValue._seconds * 1000);
      }
      // Handle ISO string
      else if (typeof dateValue === 'string') {
        console.log('📅 ISO String:', dateValue);
        date = new Date(dateValue);
      }
      // Handle timestamp number
      else if (typeof dateValue === 'number') {
        console.log('📅 Timestamp number:', dateValue);
        date = new Date(dateValue);
      }
      // Handle Date object
      else if (dateValue instanceof Date) {
        console.log('📅 Date object:', dateValue);
        date = dateValue;
      }
      else {
        console.log('📅 Unknown format, trying direct conversion:', dateValue);
        date = new Date(dateValue);
      }
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        console.error('❌ Invalid date created from:', dateValue);
        return 'Date not available';
      }
      
      const formatted = date.toLocaleDateString();
      console.log('✅ Successfully formatted date:', formatted);
      return formatted;
      
    } catch (error) {
      console.error('❌ Error formatting date:', error, 'Input:', dateValue);
      return 'Date not available';
    }
  };

  useEffect(() => {
    fetchProfessionalData();
  }, []);

  const fetchProfessionalData = async () => {
    try {
      setLoading(true);
      
      // Use Redux data as primary source, with smart API sync
      let userProfile, professionalData, certification;
      
      if (userData) {
        userProfile = userData;
        professionalData = userData.professional || {};
        
        // Use stored verification status from Redux - no need for additional API calls
        const storedVerificationStatus = authService.getStoredVerificationStatus();
        if (storedVerificationStatus && storedVerificationStatus.data) {
          console.log('🔍 Profile Edit - Using stored verification status from login');
          certification = storedVerificationStatus.data;
        } else {
          // Fallback: use userData from Redux if stored verification status is not available
          console.log('🔍 Profile Edit - Using userData from Redux as fallback');
          certification = {
            verification_status: userData.isVerified ? 'verified' : 'pending',
            isVerified: userData.isVerified || false,
            verification_rejected: userData.verification_rejected || false,
            verified_at: userData.verified_at,
            verification_notes: userData.verification_notes
          };
        }
      } else {
        // Fallback to API if no Redux data
        const [profileRes, certificationRes] = await Promise.all([
          authService.getProfile(),
          authService.getCertificationStatus()
        ]);
        
        userProfile = profileRes.data.user;
        professionalData = userProfile.professional || {};
        certification = certificationRes.data.certification || {};
        
        console.log('🔍 Profile Edit - API fallback:', { userProfile, professionalData, certification });
      }
      
      setProfessional(professionalData);
      setCertificationStatus(certification);
      console.log('🔍 Profile Edit - Final certification status:', certification);
      console.log('📊 Certification verification fields:', {
        isVerified: certification?.isVerified,
        verification_status: certification?.verification_status,
        status: certification?.status,
        verified_at: certification?.verified_at,
        uploaded_at: certification?.certification_uploaded_at || certification?.uploaded_at
      });
      
      setFormData({
        bio: professionalData.bio || '',
        categories: professionalData.categories || [],
        education: professionalData.education || '',
        experience: professionalData.experience || '',
        specializations: professionalData.specializations || [],
        languages: professionalData.languages || [],
        location: professionalData.location || ''
      });
    } catch (error) {
      console.error('Error fetching professional data:', error);
      // Fallback to Redux data if API fails
      if (userData) {
        console.log('Using Redux data as fallback');
        const professionalData = userData.professional || {};
        setProfessional(professionalData);
        setCertificationStatus({
          url: null,
          isVerified: false,
          verification_status: 'pending',
          message: 'Verification pending'
        });
        setFormData({
          bio: professionalData.bio || '',
          categories: professionalData.categories || [],
          education: professionalData.education || '',
          experience: professionalData.experience || '',
          specializations: professionalData.specializations || [],
          languages: professionalData.languages || [],
          location: professionalData.location || ''
        });
      } else {
        toast.error('Failed to load profile data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleCategoryChange = (category) => {
    setFormData(prev => {
      const newCategories = prev.categories.includes(category)
        ? prev.categories.filter(c => c !== category)
        : [...prev.categories, category];
      
      return {
        ...prev,
        categories: newCategories
      };
    });
  };

  const handleSpecializationAdd = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      e.preventDefault();
      const specialization = e.target.value.trim();
      if (!formData.specializations.includes(specialization)) {
        setFormData(prev => ({
          ...prev,
          specializations: [...prev.specializations, specialization]
        }));
      }
      e.target.value = '';
    }
  };

  const handleSpecializationRemove = (specialization) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations.filter(s => s !== specialization)
    }));
  };

  const handleLanguageAdd = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      e.preventDefault();
      const language = e.target.value.trim();
      if (!formData.languages.includes(language)) {
        setFormData(prev => ({
          ...prev,
          languages: [...prev.languages, language]
        }));
      }
      e.target.value = '';
    }
  };

  const handleLanguageRemove = (language) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.filter(l => l !== language)
    }));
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

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size too large. Please upload an image smaller than 5MB');
      return;
    }

    try {
      setSaving(true);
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
      setSaving(false);
    }
  };


  const handleSave = async () => {
    // Validate form
    const newErrors = {};
    
    if (!formData.bio.trim()) {
      newErrors.bio = 'Bio is required';
    }
    
    if (formData.categories.length === 0) {
      newErrors.categories = 'Please select at least one professional category';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setSaving(true);
      await authService.updateProfile({
        professional: formData
      });
      toast.success('Profile updated successfully!');
      navigate('/professional/profile');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const getVerificationStatus = () => {
    // Check if certification exists (handle different data structures)
    const hasCertification = certificationStatus && (
      certificationStatus.certification_url || 
      certificationStatus.url || 
      certificationStatus.verification_status !== 'no-certification'
    );

    if (!hasCertification) {
      return {
        status: 'no-certification',
        icon: ExclamationTriangleIcon,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        title: 'No Certification Uploaded',
        message: 'Upload your professional certification to begin verification.'
      };
    }

    // Check verification status (handle different data structures)
    const isVerified = certificationStatus?.isVerified || 
                      certificationStatus?.verification_status === 'verified' ||
                      certificationStatus?.status === 'verified';

    if (isVerified) {
      return {
        status: 'verified',
        icon: CheckCircleIcon,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        borderColor: 'border-green-200',
        title: 'Verified Professional',
        message: 'Your certification has been verified by our admin team.'
      };
    }

    return {
      status: 'pending',
      icon: ClockIcon,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      title: 'Verification Pending',
      message: 'Your certification is under review. We will notify you once verified.'
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading profile..." />
      </div>
    );
  }

  const verificationInfo = getVerificationStatus();
  const VerificationIcon = verificationInfo.icon;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button
              variant="outline"
              onClick={() => navigate('/professional/profile')}
              className="flex items-center"
            >
              <ArrowLeftIcon className="w-4 h-4 mr-2" />
              Back to Profile
            </Button>
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900">Edit Professional Profile</h1>
          <p className="text-gray-600 mt-2">
            Update your professional information and manage your certification
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Basic Information</h2>
              
              <div className="space-y-6">
                {/* Profile Picture Upload */}
                <Form.Group label="Profile Picture">
                  <div className="flex items-center space-x-6">
                    <div className="relative group">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                        {userData?.profilePicture ? (
                          <img
                            src={userData.profilePicture}
                            alt="Profile"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <UserIcon className="w-10 h-10 text-white" />
                        )}
                      </div>
                      <div className="absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfilePictureUpload}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          title="Upload profile picture"
                        />
                        <PencilIcon className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-600 mb-2">
                        Click on the profile picture to upload a new one
                      </p>
                      <p className="text-xs text-gray-500">
                        Supported formats: JPEG, PNG, GIF, WebP (Max 5MB)
                      </p>
                    </div>
                  </div>
                </Form.Group>
                <Form.Group label="Bio" required>
                  <Form.TextArea
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    placeholder="Tell us about your professional background and expertise..."
                    rows={4}
                    error={errors.bio}
                  />
                </Form.Group>

                <Form.Group label="Professional Categories" required>
                  <div className="grid grid-cols-2 gap-3">
                    {professionalCategories.map((category) => (
                      <label
                        key={category.value}
                        className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={formData.categories.includes(category.value)}
                          onChange={() => handleCategoryChange(category.value)}
                          className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm font-medium text-gray-900">
                          {category.label}
                        </span>
                      </label>
                    ))}
                  </div>
                  {errors.categories && (
                    <p className="text-sm text-red-600 mt-1">{errors.categories}</p>
                  )}
                </Form.Group>

                <Form.Group label="Education">
                  <Form.Input
                    name="education"
                    value={formData.education}
                    onChange={handleInputChange}
                    placeholder="Your educational background..."
                  />
                </Form.Group>

                <Form.Group label="Experience">
                  <Form.TextArea
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    placeholder="Describe your professional experience..."
                    rows={3}
                  />
                </Form.Group>

                <Form.Group label="Location">
                  <Form.Input
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    placeholder="City, Country"
                  />
                </Form.Group>
              </div>
            </Card>

            {/* Specializations */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Specializations</h2>
              
              <div className="space-y-4">
                <Form.Input
                  placeholder="Add a specialization and press Enter"
                  onKeyPress={handleSpecializationAdd}
                />
                
                {formData.specializations.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.specializations.map((spec, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-primary-100 text-primary-800"
                      >
                        {spec}
                        <button
                          type="button"
                          onClick={() => handleSpecializationRemove(spec)}
                          className="ml-2 text-primary-600 hover:text-primary-800"
                        >
                          <XMarkIcon className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Languages */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Languages</h2>
              
              <div className="space-y-4">
                <Form.Input
                  placeholder="Add a language and press Enter"
                  onKeyPress={handleLanguageAdd}
                />
                
                {formData.languages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.languages.map((lang, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800"
                      >
                        {lang}
                        <button
                          type="button"
                          onClick={() => handleLanguageRemove(lang)}
                          className="ml-2 text-gray-600 hover:text-gray-800"
                        >
                          <XMarkIcon className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Verification Status */}
            <Card className={`${verificationInfo.bgColor} ${verificationInfo.borderColor} border-2`}>
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-white mb-4">
                  <VerificationIcon className={`h-6 w-6 ${verificationInfo.color}`} />
                </div>
                
                <h3 className={`text-lg font-semibold mb-2 ${verificationInfo.color}`}>
                  {verificationInfo.title}
                </h3>
                
                <p className="text-sm text-gray-700 mb-4">
                  {verificationInfo.message}
                </p>

                {(certificationStatus?.certification_url || certificationStatus?.url) && (
                  <div className="text-xs text-gray-600">
                    <p>Uploaded: {formatDate(certificationStatus.certification_uploaded_at || certificationStatus.uploaded_at)}</p>
                    {(certificationStatus.verified_at || certificationStatus.verification_date) && (
                      <p>Verified: {formatDate(certificationStatus.verified_at || certificationStatus.verification_date)}</p>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {/* Certification Status */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Certification Status</h3>
              
              <div className="space-y-4">
                {verificationInfo.status === 'verified' ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2" />
                      <span className="text-green-800">
                        Your certification has been verified and approved by our admin team. 
                        You can view your current certification below.
                      </span>
                    </div>
                  </div>
                ) : verificationInfo.status === 'pending' ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <ClockIcon className="h-5 w-5 text-blue-400 mr-2" />
                      <span className="text-blue-800">
                        Your certification was uploaded during registration and is currently under review. 
                        You cannot upload a new certification at this time.
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center">
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mr-2" />
                      <span className="text-red-800">
                        No certification uploaded. Please upload your professional certification to begin verification.
                      </span>
                    </div>
                  </div>
                )}

                {(certificationStatus?.certification_url || certificationStatus?.url) && (
                  <div className="pt-4 border-t border-gray-200">
                    <p className="text-sm text-gray-600 mb-2">Current Certification:</p>
                    <a
                      href={certificationStatus.certification_url || certificationStatus.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm text-primary-600 hover:text-primary-700"
                    >
                      <DocumentTextIcon className="w-4 h-4 mr-1" />
                      View Current Certification
                    </a>
                  </div>
                )}
              </div>
            </Card>

            {/* Save Button */}
            <div className="space-y-3">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full"
                variant="primary"
                size="lg"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
              
              <Button
                onClick={() => navigate('/professional/profile')}
                className="w-full"
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalProfileEditPage;
