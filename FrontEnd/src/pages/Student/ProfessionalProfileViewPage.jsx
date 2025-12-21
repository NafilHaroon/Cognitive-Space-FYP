import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  StarIcon, 
  ClockIcon, 
  UserIcon, 
  AcademicCapIcon,
  ArrowLeftIcon,
  CalendarIcon,
  ChatBubbleLeftRightIcon,
  MapPinIcon,
  GlobeAltIcon,
  CheckIcon
} from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import api from '../../config/api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import RatingModal from '../../components/Rating/RatingModal';
import toast from 'react-hot-toast';

const ProfessionalProfileViewPage = () => {
  const { professionalId } = useParams();
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  
  const [professional, setProfessional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviews, setReviews] = useState([]);
  const [completedAppointments, setCompletedAppointments] = useState([]);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  useEffect(() => {
    console.log('🔍 ProfessionalProfileViewPage useEffect triggered:', {
      professionalId,
      userData: !!userData,
      userDataUid: userData?.uid,
      userDataRole: userData?.role
    });
    
    if (userData && professionalId) {
      fetchProfessionalProfile();
      fetchReviews();
      fetchCompletedAppointments();
    }
  }, [professionalId, userData]);

  const fetchProfessionalProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/bookings/professionals/${professionalId}`);
      setProfessional(response.data.professional);
    } catch (error) {
      console.error('Error fetching professional profile:', error);
      setError('Failed to load professional profile');
      toast.error('Failed to load professional profile');
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const response = await api.get(`/bookings/reviews/${professionalId}`);
      console.log('🔍 Reviews API response:', response.data);
      const reviews = response.data.ratings || [];
      console.log('📋 Reviews data:', reviews);
      
      reviews.forEach((review, index) => {
        console.log(`📋 Review ${index + 1}:`, {
          rating: review.rating,
          comment: review.comment,
          studentName: review.studentName,
          createdAt: review.createdAt,
          createdAtType: typeof review.createdAt
        });
      });
      
      setReviews(reviews);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setReviews([]);
    }
  };

  const fetchCompletedAppointments = async () => {
    try {
      console.log('🔍 Fetching completed appointments for user:', userData.uid);
      const response = await api.get('/bookings/student/' + userData.uid);
      const appointments = response.data.bookings || [];
      console.log('📋 All appointments:', appointments);
      
      const completed = appointments.filter(appointment => {
        const isSameProfessional = appointment.professional_id === professionalId;
        const isPaid = appointment.is_paid === true || appointment.payment_status === 'paid';
        const isCompleted = new Date(appointment.date) <= new Date();
        const notRated = !appointment.rating;
        
        console.log('🔍 Appointment filter:', {
          id: appointment.id,
          professional_id: appointment.professional_id,
          isSameProfessional,
          is_paid: appointment.is_paid,
          payment_status: appointment.payment_status,
          isPaid,
          date: appointment.date,
          isCompleted,
          hasRating: !!appointment.rating,
          notRated
        });
        
        return isSameProfessional && isPaid && isCompleted && notRated;
      });
      
      console.log('✅ Completed appointments found:', completed);
      setCompletedAppointments(completed);
    } catch (error) {
      console.error('Error fetching completed appointments:', error);
      setCompletedAppointments([]);
    }
  };

  const handleBookAppointment = () => {
    navigate(`/student/book/${professionalId}`);
  };

  const handleBackToProfessionals = () => {
    navigate('/professionals');
  };

  const handleRateProfessional = (appointment) => {
    setSelectedAppointment(appointment);
    setShowRatingModal(true);
  };

  const handleRatingSubmitted = () => {
    // Refresh reviews and completed appointments
    fetchReviews();
    fetchCompletedAppointments();
    toast.success('Thank you for your rating!');
  };

  const renderStars = (rating) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <StarIcon
          key={i}
          className={`w-5 h-5 ${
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading professional profile..." />
      </div>
    );
  }

  if (error || !professional) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Professional not found</h3>
          <p className="mt-1 text-sm text-gray-500">
            The professional profile you're looking for doesn't exist or has been removed.
          </p>
          <div className="mt-6">
            <Button onClick={handleBackToProfessionals}>
              Back to Professionals
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <Button
            variant="secondary"
            onClick={handleBackToProfessionals}
            className="flex items-center space-x-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to Professionals</span>
          </Button>
        </div>

        {/* Profile Header */}
        <Card className="p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center space-y-6 md:space-y-0 md:space-x-6">
            {/* Profile Picture */}
            <div className="flex-shrink-0">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                {professional.profilePicture ? (
                  <img
                    src={professional.profilePicture}
                    alt={professional.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <UserIcon className="w-12 h-12 text-white" />
                )}
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {professional.name}
                  </h1>
                  
                  {/* Categories */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {professional.categories?.map((category) => (
                      <span
                        key={category}
                        className={`px-3 py-1 text-sm font-medium rounded-full ${getCategoryColor(category)}`}
                      >
                        {getCategoryDisplayName(category)}
                      </span>
                    ))}
                  </div>

                  {/* Rating */}
                  <div className="flex items-center space-x-2 mb-4">
                    <div className="flex items-center">
                      {renderStars(professional.averageRating || 0)}
                    </div>
                    <span className="text-sm text-gray-600">
                      {professional.averageRating?.toFixed(1) || '0.0'} ({professional.totalRatings || 0} reviews)
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button
                    onClick={handleBookAppointment}
                    className="flex items-center justify-center space-x-2"
                  >
                    <CalendarIcon className="w-4 h-4" />
                    <span>Book Appointment</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Profile Details */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* About */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">About</h2>
              <p className="text-gray-600 leading-relaxed">
                {professional.bio || 'No bio available.'}
              </p>
            </Card>

            {/* Experience & Education */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Experience & Education</h2>
              <div className="space-y-4">
                {professional.experience && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Experience</h3>
                    <p className="text-gray-600">{professional.experience}</p>
                  </div>
                )}
                {professional.education && (
                  <div>
                    <h3 className="font-medium text-gray-900 mb-2">Education</h3>
                    <p className="text-gray-600">{professional.education}</p>
                  </div>
                )}
                {!professional.experience && !professional.education && (
                  <p className="text-gray-500 italic">No experience or education information available.</p>
                )}
              </div>
            </Card>

            {/* Specializations */}
            {professional.specializations && professional.specializations.length > 0 && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Specializations</h2>
                <div className="flex flex-wrap gap-2">
                  {professional.specializations.map((specialization, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-primary-100 text-primary-800 text-sm font-medium rounded-full"
                    >
                      {specialization}
                    </span>
                  ))}
                </div>
              </Card>
            )}

            {/* Rating Section */}
            {completedAppointments.length > 0 && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Rate Your Experience</h2>
                <p className="text-gray-600 mb-4">
                  You have completed sessions with this professional. Share your experience to help others.
                </p>
                <div className="space-y-3">
                  {completedAppointments.map((appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">
                          Session on {new Date(appointment.date).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-gray-600">
                          {appointment.time} - {appointment.duration || 60} minutes
                        </p>
                      </div>
                      <Button
                        onClick={() => handleRateProfessional(appointment)}
                        className="flex items-center space-x-2"
                      >
                        <StarIcon className="w-4 h-4" />
                        <span>Rate Session</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Reviews Section */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Reviews & Ratings</h2>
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
                        {(() => {
                          console.log('🔍 Formatting date for review:', {
                            createdAt: review.createdAt,
                            type: typeof review.createdAt,
                            isValid: review.createdAt ? !isNaN(new Date(review.createdAt).getTime()) : false
                          });
                          
                          if (!review.createdAt) {
                            return 'Date not available';
                          }
                          
                          const date = new Date(review.createdAt);
                          if (isNaN(date.getTime())) {
                            console.error('❌ Invalid date:', review.createdAt);
                            return 'Invalid date';
                          }
                          
                          return date.toLocaleDateString();
                        })()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <StarOutlineIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No reviews yet. Be the first to share your experience!</p>
                </div>
              )}
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Contact Info */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h3>
              <div className="space-y-3">
                {professional.email && (
                  <div className="flex items-center space-x-3">
                    <GlobeAltIcon className="w-5 h-5 text-gray-400" />
                    <span className="text-sm text-gray-600">{professional.email}</span>
                  </div>
                )}
                {professional.location && (
                  <div className="flex items-center space-x-3">
                    <MapPinIcon className="w-5 h-5 text-gray-400" />
                    <span className="text-sm text-gray-600">{professional.location}</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Stats */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistics</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Sessions</span>
                  <span className="font-medium">{professional.totalRatings || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Average Rating</span>
                  <div className="flex items-center space-x-1">
                    <StarIcon className="w-4 h-4 text-yellow-400" />
                    <span className="font-medium">{professional.averageRating?.toFixed(1) || '0.0'}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Response Time</span>
                  <span className="font-medium">Within 24 hours</span>
                </div>
              </div>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Button
                  onClick={handleBookAppointment}
                  className="w-full flex items-center justify-center space-x-2"
                >
                  <CalendarIcon className="w-4 h-4" />
                  <span>Book Session</span>
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/chat?type=global')}
                  className="w-full flex items-center justify-center space-x-2"
                >
                  <ChatBubbleLeftRightIcon className="w-4 h-4" />
                  <span>Ask Question</span>
                </Button>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Rating Modal */}
      {showRatingModal && selectedAppointment && (
        <RatingModal
          isOpen={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          professionalId={professionalId}
          professionalName={professional.name}
          appointmentId={selectedAppointment.id}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </div>
  );
};

export default ProfessionalProfileViewPage;
