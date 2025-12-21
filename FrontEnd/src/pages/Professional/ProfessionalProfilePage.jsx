import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { 
  ClockIcon, 
  UserIcon, 
  AcademicCapIcon,
  MapPinIcon,
  CalendarIcon,
  CheckBadgeIcon,
  ExclamationTriangleIcon,
  PencilIcon,
  DocumentTextIcon,
  StarIcon
} from '@heroicons/react/24/solid';
import { 
  CalendarDaysIcon,
  BookOpenIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import { uploadProfilePicture } from '../../store/slices/authSlice';
import { authService } from '../../services/authService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const ProfessionalProfilePage = () => {
  const { professionalId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.auth);
  
  
  const [professional, setProfessional] = useState(null);
  const [certificationStatus, setCertificationStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  
  // State for reviews and courses
  const [reviews, setReviews] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [targetProfessionalId, setTargetProfessionalId] = useState(null);
  
  // State for availability
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      console.log('🔍 useEffect triggered:', { userData: !!userData, professionalId, isMounted });
      if (isMounted) {
        // Only fetch if we have userData or if we have a specific professionalId
        if (userData || professionalId) {
          console.log('🔍 About to call fetchProfessionalProfile');
          await fetchProfessionalProfile();
        } else {
          console.log('🔍 Not calling fetchProfessionalProfile - no userData or professionalId');
        }
      }
    };
    
    fetchData();
    
    return () => {
      isMounted = false;
    };
  }, [professionalId, userData]);

  const fetchAvailabilityData = async (professionalId) => {
    try {
      console.log('🔍 Fetching availability for professional:', professionalId);
      setAvailabilityLoading(true);
      const response = await api.get(`/availability/${professionalId}`);
      console.log('📥 Availability API response:', response.data);
      console.log('📥 Availability data type:', typeof response.data);
      console.log('📥 Availability data keys:', Object.keys(response.data || {}));
      console.log('📥 Availability.availability type:', typeof response.data?.availability);
      console.log('📥 Availability.availability keys:', Object.keys(response.data?.availability || {}));
      console.log('📥 Raw availability object:', JSON.stringify(response.data?.availability, null, 2));
      setAvailability(response.data);
      console.log('✅ Availability data loaded successfully');
    } catch (error) {
      console.error('❌ Error fetching availability:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      setAvailability(null);
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const formatTimeSlots = (availabilityData) => {
    console.log('🔍 Formatting time slots for data:', availabilityData);
    console.log('🔍 availabilityData type:', typeof availabilityData);
    console.log('🔍 availabilityData.availability type:', typeof availabilityData?.availability);
    console.log('🔍 availabilityData.availability isArray:', Array.isArray(availabilityData?.availability));
    
    if (!availabilityData || !availabilityData.availability) {
      console.log('❌ No availability data to format');
      return {};
    }

    // The actual day data is nested deeper: availabilityData.availability.availability
    const actualAvailabilityData = availabilityData.availability.availability;
    console.log('🔍 Actual availability data:', actualAvailabilityData);
    console.log('🔍 Actual availability data type:', typeof actualAvailabilityData);
    console.log('🔍 Actual availability data keys:', Object.keys(actualAvailabilityData || {}));

    if (!actualAvailabilityData) {
      console.log('❌ No actual availability data found');
      return {};
    }

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const formattedSlots = {};

    if (typeof actualAvailabilityData === 'object' && !Array.isArray(actualAvailabilityData)) {
      console.log('🔍 Processing new day-based structure');
      console.log('🔍 Day names in actual availability:', Object.keys(actualAvailabilityData));
      
      // New day-based structure
      dayNames.forEach(dayName => {
        console.log(`🔍 Checking ${dayName}:`, actualAvailabilityData[dayName]);
        if (actualAvailabilityData[dayName]) {
          const daySlots = actualAvailabilityData[dayName];
          console.log(`🔍 Processing ${dayName}:`, daySlots);
          console.log(`🔍 ${dayName} entries:`, Object.entries(daySlots));
          
          const availableSlots = Object.entries(daySlots)
            .filter(([timeSlot, isAvailable]) => {
              console.log(`🔍 ${dayName} ${timeSlot}: ${isAvailable} (type: ${typeof isAvailable})`);
              return isAvailable;
            })
            .map(([timeSlot]) => timeSlot);
          
          console.log(`🔍 ${dayName} available slots before sort:`, availableSlots);
          
          formattedSlots[dayName] = availableSlots.sort((a, b) => {
            const timeA = new Date(`2000-01-01 ${a}`);
            const timeB = new Date(`2000-01-01 ${b}`);
            return timeA - timeB;
          });
          
          console.log(`✅ ${dayName} formatted slots:`, formattedSlots[dayName]);
        } else {
          console.log(`❌ ${dayName} not found in actual availability data`);
        }
      });
    } else if (Array.isArray(actualAvailabilityData)) {
      console.log('🔍 Processing old array structure');
      // Old array structure
      actualAvailabilityData.forEach(slot => {
        const dayName = dayNames[slot.dayOfWeek];
        if (!formattedSlots[dayName]) {
          formattedSlots[dayName] = [];
        }
        formattedSlots[dayName].push(`${slot.startTime} - ${slot.endTime}`);
      });
    } else {
      console.log('❌ Unknown actual availability data structure:', typeof actualAvailabilityData);
    }

    console.log('✅ Final formatted slots:', formattedSlots);
    return formattedSlots;
  };

  const fetchProfessionalProfile = async () => {
    console.log('🔍 fetchProfessionalProfile called');
    try {
      console.log('🔍 fetchProfessionalProfile - setting loading to true');
      setLoading(true);
      
      // Determine the target professional ID
      const targetId = professionalId || userData?.uid;
      setTargetProfessionalId(targetId);
      
      console.log('🔍 Profile Debug:', {
        professionalId,
        userDataUid: userData?.uid,
        userDataRole: userData?.role,
        userDataName: userData?.firstName + ' ' + userData?.lastName,
        targetId,
        userDataExists: !!userData,
        userDataKeys: userData ? Object.keys(userData) : 'no userData'
      });
      
      if (!targetId) {
        console.error('❌ No target professional ID found:', { professionalId, userData });
        toast.error('Professional not found');
        return;
      }
      
      // Check if this is the user's own profile
      const isOwn = userData?.uid === targetId;
      setIsOwnProfile(isOwn);
      
      // Use Redux data as primary source for performance
      if (isOwn && userData) {
        console.log('✅ Setting professional from userData:', userData);
        setProfessional(userData);
        console.log('✅ Professional state set successfully');
      } else {
        // For viewing other profiles, fetch from API
        try {
          const profileRes = await api.get(`/users/${targetId}`);
          const professionalData = profileRes.data.user;
          console.log('🔍 API Profile Data for other user:', professionalData);
          setProfessional(professionalData);
        } catch (error) {
          console.error('Error fetching user profile:', error);
          toast.error('Failed to load professional profile');
          return;
        }
      }
      
      // Now that endpoints are public, we can safely make API calls
      try {
        // Fetch reviews and ratings (public endpoint)
        const reviewsRes = await api.get(`/bookings/reviews/${targetId}`);
        setReviews(reviewsRes.data.ratings || []);
        console.log('✅ Reviews loaded:', reviewsRes.data.ratings?.length || 0);
        
        // Fetch courses (public endpoint)
        const coursesRes = await api.get(`/courses/professional/${targetId}`);
        setCourses(coursesRes.data.courses || []);
        console.log('✅ Courses loaded:', coursesRes.data.courses?.length || 0);
        
        // Fetch availability data
        await fetchAvailabilityData(targetId);
        
      } catch (error) {
        console.error('Error fetching reviews/courses:', error);
        // Don't show error toast for public data - just log it
        setReviews([]);
        setCourses([]);
      }
      
      // If it's the user's own profile, use stored certification status from Redux
      if (isOwn) {
        // Always use stored verification status from login - no need for additional API calls
        const storedVerificationStatus = authService.getStoredVerificationStatus();
        if (storedVerificationStatus && storedVerificationStatus.data) {
          console.log('🔍 Using stored verification status from login');
          setCertificationStatus(storedVerificationStatus.data);
        } else {
          // Fallback: use userData from Redux if stored verification status is not available
          console.log('🔍 Using userData from Redux as fallback');
          setCertificationStatus({
            verification_status: userData.isVerified ? 'verified' : 'pending',
            isVerified: userData.isVerified || false,
            verification_rejected: userData.verification_rejected || false,
            verified_at: userData.verified_at,
            verification_notes: userData.verification_notes
          });
        }
      }
    } catch (error) {
      console.error('Error fetching professional profile:', error);
      toast.error('Failed to load professional profile');
    } finally {
      setLoading(false);
    }
  };

  const handleBookAppointment = () => {
    if (targetProfessionalId) {
      navigate(`/student/book/${targetProfessionalId}`);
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

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size too large. Please upload an image smaller than 5MB');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('profilePicture', file);

      // Use Redux action to upload profile picture
      const result = await dispatch(uploadProfilePicture(formData));
      
      if (uploadProfilePicture.fulfilled.match(result)) {
        // Update the professional state with new profile picture
        const newProfilePicture = result.payload.profilePicture?.url || result.payload.profilePicture;
        setProfessional(prev => ({
          ...prev,
          profilePicture: newProfilePicture
        }));
        toast.success('Profile picture updated successfully!');
      } else {
        toast.error('Failed to upload profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      toast.error('Failed to upload profile picture');
    } finally {
      setLoading(false);
    }
  };

  const handleViewCourses = () => {
    if (targetProfessionalId) {
      navigate(`/courses?professional=${targetProfessionalId}`);
    }
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <StarIcon
          key={i}
          className={`w-4 h-4 ${
            i <= rating ? 'text-yellow-400' : 'text-gray-300'
          }`}
        />
      );
    }
    return stars;
  };

  const getCategoryDisplayName = (category) => {
    const categoryMap = {
      'psychologist': 'Psychologist',
      'psychiatrist': 'Psychiatrist',
      'counselors': 'Counselors',
      'mental_health_professional': 'Mental Health Professional'
    };
    return categoryMap[category] || category;
  };

  const getCategoryColor = (category) => {
    const colorMap = {
      'psychologist': 'bg-blue-100 text-blue-800',
      'psychiatrist': 'bg-purple-100 text-purple-800',
      'counselors': 'bg-green-100 text-green-800',
      'mental_health_professional': 'bg-orange-100 text-orange-800'
    };
    return colorMap[category] || 'bg-gray-100 text-gray-800';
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
      month: 'long',
      day: 'numeric'
    });
  };

  const getVerificationStatus = () => {
    // Check both professional data and certification status
    const isVerified = professional?.professional?.isVerified || certificationStatus?.isVerified;
    
    if (isVerified) {
      return {
        status: 'verified',
        icon: CheckBadgeIcon,
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        text: 'Verified Professional'
      };
    } else {
      return {
        status: 'pending',
        icon: ExclamationTriangleIcon,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        text: 'Verification Pending'
      };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading professional profile..." />
      </div>
    );
  }

  if (!professional) {
    console.log('❌ Professional state is null/undefined:', {
      professional,
      userData,
      professionalId,
      loading
    });
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Professional not found</p>
          <Button onClick={() => navigate('/professionals')}>
            Back to Professionals
          </Button>
        </div>
      </div>
    );
  }

  const verificationInfo = getVerificationStatus();
  const VerificationIcon = verificationInfo.icon;

  return (
    <div className="min-h-screen bg-theme-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-theme-surface rounded-lg shadow-sm border border-theme-border p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between">
            {/* Professional Info */}
            <div className="flex items-start space-x-6 mb-6 lg:mb-0">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                  {professional.profilePicture || professional.professional?.profilePicture || userData?.profilePicture ? (
                    <img
                      src={professional.profilePicture || professional.professional?.profilePicture || userData?.profilePicture}
                      alt={professional.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-12 h-12 text-white" />
                  )}
                </div>
                {isOwnProfile && (
                  <div className="absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      title="Upload profile picture"
                    />
                    <PencilIcon className="w-6 h-6 text-white" />
                  </div>
                )}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h1 className="text-3xl font-bold text-gray-900">
                    {professional.name}
                  </h1>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${verificationInfo.bgColor} ${verificationInfo.color}`}>
                    <VerificationIcon className="w-4 h-4 inline mr-1" />
                    {verificationInfo.text}
                  </div>
                </div>
                
                <div className="flex items-center space-x-4 text-gray-600 mb-3">
                  <div className="flex items-center">
                    <ClockIcon className="w-4 h-4 mr-1" />
                    <span>Professional Member</span>
                  </div>
                  <div className="flex items-center">
                    <CheckBadgeIcon className="w-4 h-4 mr-1 text-green-600" />
                    <span>Verified Professional</span>
                  </div>
                  {reviews.length > 0 && (
                    <div className="flex items-center space-x-1">
                      <StarIcon className="w-4 h-4 text-yellow-400" />
                      <span className="font-medium">
                        {(reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)}
                      </span>
                      <span className="text-sm">({reviews.length})</span>
                    </div>
                  )}
                </div>

                {/* Categories */}
                <div className="flex flex-wrap gap-2">
                  {(professional.professional?.categories || professional.categories || []).map((category) => (
                    <span
                      key={category}
                      className={`px-3 py-1 text-sm font-medium rounded-full ${getCategoryColor(category)}`}
                    >
                      {getCategoryDisplayName(category)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col space-y-3">
              {isOwnProfile ? (
                <>
                  <Button
                    onClick={() => navigate('/professional/profile/edit')}
                    size="lg"
                    className="w-full lg:w-auto"
                    variant="primary"
                  >
                    <PencilIcon className="w-5 h-5 mr-2" />
                    Edit Profile
                  </Button>
                  
                  {certificationStatus?.certification_url && (
                    <Button
                      variant="outline"
                      onClick={() => window.open(certificationStatus.certification_url, '_blank')}
                      size="lg"
                      className="w-full lg:w-auto"
                    >
                      <DocumentTextIcon className="w-5 h-5 mr-2" />
                      View Certification
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button
                    onClick={handleBookAppointment}
                    size="lg"
                    className="w-full lg:w-auto"
                  >
                    <CalendarIcon className="w-5 h-5 mr-2" />
                    Book Appointment
                  </Button>
                  
                  {courses.length > 0 && (
                    <Button
                      onClick={() => navigate(`/courses?professional=${targetProfessionalId}`)}
                      variant="outline"
                      size="lg"
                      className="w-full lg:w-auto"
                    >
                      <BookOpenIcon className="w-5 h-5 mr-2" />
                      View Courses ({courses.length})
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <nav className="flex space-x-8 px-6 border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', icon: UserIcon },
              { id: 'reviews', label: 'Reviews', icon: ChatBubbleLeftRightIcon, count: reviews.length },
              { id: 'courses', label: 'Courses', icon: BookOpenIcon, count: courses.length },
              { id: 'availability', label: 'Availability', icon: CalendarDaysIcon }
            ].map((tab) => {
              const TabIcon = tab.icon;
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
                  <TabIcon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Professional Details */}
              <div className="lg:col-span-2 space-y-6">
                {/* Bio */}
                <Card>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">About</h3>
                  <p className="text-gray-700 leading-relaxed">
                    {professional.professional?.bio || professional.bio || 'No bio available.'}
                  </p>
                </Card>

                {/* Education & Experience */}
                <Card>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Education & Experience</h3>
                  <div className="space-y-4">
                    {(professional.professional?.education || professional.education) && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Education</h4>
                        <p className="text-gray-700">{professional.professional?.education || professional.education}</p>
                      </div>
                    )}
                    
                    {(professional.professional?.experience || professional.experience) && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Experience</h4>
                        <p className="text-gray-700">{professional.professional?.experience || professional.experience}</p>
                      </div>
                    )}
                    
                    {professional.professional?.certifications && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Certifications</h4>
                        <ul className="list-disc list-inside text-gray-700 space-y-1">
                          {professional.professional.certifications.map((cert, index) => (
                            <li key={index}>{cert}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Specializations */}
                {(professional.professional?.specializations || professional.specializations) && (
                  <Card>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Specializations</h3>
                    <div className="flex flex-wrap gap-2">
                      {(professional.professional?.specializations || professional.specializations || []).map((spec, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm font-medium"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Certification Status (for own profile) */}
                {isOwnProfile && certificationStatus && (
                  <Card>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Certification Status</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Status:</span>
                        <span className={`text-sm font-medium ${
                          certificationStatus.isVerified ? 'text-green-600' : 'text-yellow-600'
                        }`}>
                          {certificationStatus.isVerified ? 'Verified' : 'Under Review'}
                        </span>
                      </div>
                      
                      {certificationStatus.certification_uploaded_at && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-600">Uploaded:</span>
                          <span className="text-sm text-gray-900">
                            {formatDate(certificationStatus.certification_uploaded_at)}
                          </span>
                        </div>
                      )}
                      
                      {certificationStatus.verified_at && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-600">Verified:</span>
                          <span className="text-sm text-gray-900">
                            {formatDate(certificationStatus.verified_at)}
                          </span>
                        </div>
                      )}
                      
                      {certificationStatus.verification_notes && (
                        <div className="pt-3 border-t border-gray-200">
                          <span className="text-sm font-medium text-gray-600 block mb-2">Admin Notes:</span>
                          <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                            {certificationStatus.verification_notes}
                          </p>
                        </div>
                      )}
                    </div>
                  </Card>
                )}
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Quick Stats */}
                <Card>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Stats</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Rating</span>
                      <div className="flex items-center space-x-1">
                        <StarIcon className="w-4 h-4 text-yellow-400" />
                        <span className="font-semibold">
                          {reviews.length > 0 ? 
                            (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : 
                            'No ratings'
                          }
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Reviews</span>
                      <span className="font-semibold">{reviews.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Courses</span>
                      <span className="font-semibold">{courses.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Status</span>
                      <span className="font-semibold text-green-600">Verified Professional</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Member Since</span>
                      <span className="font-semibold">
                        {professional.createdAt ? formatDate(professional.createdAt) : 'N/A'}
                      </span>
                    </div>
                  </div>
                </Card>

                {/* Languages */}
                {(professional.professional?.languages || professional.languages) && (
                  <Card>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Languages</h3>
                    <div className="flex flex-wrap gap-2">
                      {(professional.professional?.languages || professional.languages || []).map((lang, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm"
                        >
                          {lang}
                        </span>
                      ))}
                    </div>
                  </Card>
                )}

                {/* Contact Info */}
                <Card>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
                  <div className="space-y-3">
                    <div className="flex items-center text-gray-600">
                      <UserIcon className="w-4 h-4 mr-2" />
                      <span>{professional.email}</span>
                    </div>
                    {(professional.professional?.location || professional.location) && (
                      <div className="flex items-center text-gray-600">
                        <MapPinIcon className="w-4 h-4 mr-2" />
                        <span>{professional.professional?.location || professional.location}</span>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Reviews Tab */}
          {activeTab === 'reviews' && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Reviews & Ratings</h3>
                <div className="flex items-center space-x-2">
                  <StarIcon className="w-5 h-5 text-yellow-400" />
                  <span className="text-lg font-semibold">
                    {reviews.length > 0 ? 
                      (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : 
                      'No ratings'
                    }
                  </span>
                  <span className="text-gray-500">({reviews.length} reviews)</span>
                </div>
              </div>
              
              {reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review, index) => (
                    <div key={index} className="border-b border-gray-200 pb-4 last:border-b-0">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-primary-600 font-medium text-sm">
                              {review.studentName?.charAt(0) || 'A'}
                            </span>
                          </div>
                          <span className="font-medium text-gray-900">{review.studentName || 'Anonymous'}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          {[...Array(5)].map((_, i) => (
                            <StarIcon
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.rating ? 'text-yellow-400' : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      {review.comment && (
                        <p className="text-gray-700 text-sm">{review.comment}</p>
                      )}
                      <p className="text-gray-500 text-xs mt-2">
                        {new Date(review.createdAt?.toDate ? review.createdAt.toDate() : review.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <ChatBubbleLeftRightIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No reviews yet</p>
                  <p className="text-gray-400 text-sm">Reviews will appear here once students rate this professional</p>
                </div>
              )}
            </Card>
          )}

          {/* Courses Tab */}
          {activeTab === 'courses' && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Courses</h3>
                {courses.length > 0 && (
                  <span className="text-gray-500">{courses.length} course{courses.length !== 1 ? 's' : ''}</span>
                )}
              </div>
              
              {courses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {courses.map((course) => (
                    <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      {/* Course Thumbnail */}
                      {course.thumbnail_url && (
                        <div className="mb-3">
                          <img
                            src={course.thumbnail_url}
                            alt={course.title}
                            className="w-full h-24 object-contain rounded-lg bg-gray-100"
                          />
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900 truncate">{course.title}</h4>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          course.type === 'pdf' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {course.type?.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">{course.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-primary-600 font-semibold">${course.price}</span>
                        <span className="text-gray-500 text-sm">
                          {course.sold_count || 0} sold
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <BookOpenIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No courses available</p>
                  <p className="text-gray-400 text-sm">This professional hasn't published any courses yet</p>
                </div>
              )}
            </Card>
          )}

          {/* Availability Tab */}
          {activeTab === 'availability' && (
            <Card>
              <div className="mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Availability</h3>
                {availability && (
                  <p className="text-sm text-gray-600 mt-1">
                    Hourly Rate: ${availability.availability?.oneHourRate || availability.availability?.hourly_rate || 'N/A'}
                  </p>
                )}
              </div>

              {availabilityLoading ? (
                <div className="text-center py-12">
                  <LoadingSpinner />
                  <p className="mt-2 text-sm text-gray-500">Loading availability...</p>
                </div>
              ) : availability && availability.availability ? (
                <div className="space-y-6">
                  {(() => {
                    console.log('🔍 Rendering availability display for:', availability);
                    const timeSlots = formatTimeSlots(availability);
                    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
                    
                    console.log('🔍 Formatted time slots for display:', timeSlots);
                    
                    return dayNames.map(dayName => {
                      const slots = timeSlots[dayName] || [];
                      console.log(`🔍 Rendering ${dayName} with ${slots.length} slots:`, slots);
                      
                      return (
                        <div key={dayName} className="border-b border-gray-200 pb-4 last:border-b-0">
                          <h4 className="text-lg font-medium text-gray-900 mb-3">{dayName}</h4>
                          {slots.length > 0 ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                              {slots.map((slot, index) => (
                                <div
                                  key={index}
                                  className="bg-green-50 border border-green-200 rounded-lg px-3 py-2 text-center"
                                >
                                  <span className="text-sm font-medium text-green-800">{slot}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 italic">No availability</p>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CalendarDaysIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No Availability Set</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    This professional hasn't set their availability yet.
                  </p>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfessionalProfilePage; 