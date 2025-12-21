import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon,
  XCircleIcon,
  CurrencyDollarIcon,
  VideoCameraIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { 
  CheckIcon,
  StarIcon
} from '@heroicons/react/24/solid';
import { fetchStudentBookings } from '../../store/slices/bookingSlice';
import { paymentService } from '../../services/paymentService';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import GoogleMeetIntegration from '../../components/Meeting/GoogleMeetIntegration';
import EmailNotificationsList from '../../components/Booking/EmailNotificationsList';
import RatingModal from '../../components/Rating/RatingModal';
import toast from 'react-hot-toast';

const StudentBookingsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const { bookings, loading } = useSelector((state) => state.bookings);
  
  const [paymentLoading, setPaymentLoading] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Debug booking data
  useEffect(() => {
    console.log('🔍 Current bookings data:', bookings);
    console.log('🔍 Bookings count:', bookings.length);
    if (bookings.length > 0) {
      console.log('🔍 First booking details:', bookings[0]);
      console.log('🔍 First booking is_paid:', bookings[0].is_paid);
      console.log('🔍 First booking payment_status:', bookings[0].payment_status);
      console.log('🔍 First booking amount:', bookings[0].amount);
    }
  }, [bookings]);

  useEffect(() => {
    console.log('🔄 Initial bookings fetch on component mount');
    dispatch(fetchStudentBookings()).then(() => {
      console.log('✅ Initial bookings fetch completed');
    });
  }, [dispatch]);

  // Add refresh mechanism when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log('🔄 Page became visible, refreshing bookings...');
        dispatch(fetchStudentBookings()).then(() => {
          console.log('✅ Auto-refresh on visibility change completed');
        });
      }
    };

    const handleFocus = () => {
      console.log('🔄 Window focused, refreshing bookings...');
      dispatch(fetchStudentBookings()).then(() => {
        console.log('✅ Auto-refresh on focus completed');
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [dispatch]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      console.log('🔄 Manual refresh triggered - fetching latest bookings...');
      await dispatch(fetchStudentBookings());
      console.log('✅ Bookings refreshed successfully!');
      toast.success('Bookings refreshed successfully!');
    } catch (error) {
      console.error('❌ Failed to refresh bookings:', error);
      toast.error('Failed to refresh bookings');
    } finally {
      setRefreshing(false);
    }
  };

  const handleFixPaymentFields = async (bookingId) => {
    try {
      console.log('🔧 Fixing payment fields for booking:', bookingId);
      const response = await api.patch(`/bookings/${bookingId}/fix-payment-fields`);
      console.log('✅ Payment fields fixed:', response.data);
      toast.success('Payment fields fixed successfully!');
      
      // Refresh bookings after fixing
      await dispatch(fetchStudentBookings());
    } catch (error) {
      console.error('❌ Failed to fix payment fields:', error);
      toast.error('Failed to fix payment fields');
    }
  };

  const handlePayment = async (bookingId, amount) => {
    try {
      setPaymentLoading(prev => ({ ...prev, [bookingId]: true }));
      const response = await paymentService.createAppointmentCheckoutSession({
        bookingId,
        amount
      });
      
      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (error) {
      toast.error('Failed to initiate payment. Please try again.');
      console.error('Payment error:', error);
    } finally {
      setPaymentLoading(prev => ({ ...prev, [bookingId]: false }));
    }
  };

  const getBookingStatus = (booking) => {
    // Check if booking is paid (either is_paid or payment_status)
    const isPaid = booking.is_paid === true || booking.payment_status === 'paid';
    
    if (isPaid && new Date(booking.date) > new Date()) {
      return { 
        status: 'upcoming', 
        color: 'bg-blue-100 text-blue-800', 
        icon: ClockIcon,
        label: 'Upcoming'
      };
    } else if (isPaid && new Date(booking.date) <= new Date()) {
      return { 
        status: 'completed', 
        color: 'bg-green-100 text-green-800', 
        icon: CheckIcon,
        label: 'Completed'
      };
    } else {
      return { 
        status: 'pending', 
        color: 'bg-yellow-100 text-yellow-800', 
        icon: ExclamationTriangleIcon,
        label: 'Payment Pending'
      };
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const time = new Date();
    time.setHours(hours, minutes, 0, 0);
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const handleBookNew = () => {
    navigate('/professionals');
  };

  const handleViewProfessional = (professionalId) => {
    navigate(`/professional/${professionalId}/profile`);
  };

  const handleRateProfessional = (booking) => {
    setSelectedBooking(booking);
    setShowRatingModal(true);
  };

  const handleRatingSubmitted = () => {
    // Refresh bookings after rating submission
    dispatch(fetchStudentBookings());
    toast.success('Thank you for your rating!');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Appointments</h1>
              <p className="text-gray-600">Manage your scheduled sessions and payments</p>
            </div>
            <Button
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing || loading}
              className="flex items-center gap-2"
            >
              <ArrowPathIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                <p className="text-2xl font-bold text-gray-900">{bookings.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {bookings.filter(b => b.is_paid && new Date(b.date) <= new Date()).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <ExclamationTriangleIcon className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending Payment</p>
                <p className="text-2xl font-bold text-gray-900">
                  {bookings.filter(b => !b.is_paid).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CurrencyDollarIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(bookings.filter(b => b.is_paid).reduce((sum, b) => sum + (b.amount || 0), 0))}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Action Button */}
        <div className="mb-6">
          <Button onClick={handleBookNew} size="lg">
            Book New Appointment
          </Button>
        </div>

        {/* Bookings List */}
        {bookings.length > 0 ? (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const statusInfo = getBookingStatus(booking);
              return (
                <Card key={booking.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-lg ${statusInfo.color}`}>
                        {React.createElement(statusInfo.icon, { className: 'w-6 h-6' })}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Session with {booking.professional_name}
                        </h3>
                        <p className="text-gray-600">
                          {formatDate(booking.date)} at {formatTime(booking.time)}
                        </p>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>
                      {statusInfo.label}
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Professional</p>
                      <p className="font-medium text-gray-900">{booking.professional_name}</p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewProfessional(booking.professional_id)}
                        className="mt-2"
                      >
                        View Profile
                      </Button>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Duration</p>
                      <p className="font-medium text-gray-900">{booking.duration || 60} minutes</p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Amount</p>
                      <p className="font-medium text-gray-900">{formatPrice(booking.amount || 0)}</p>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-500 mb-1">Payment Status</p>
                      <p className={`font-medium ${booking.is_paid ? 'text-green-600' : 'text-yellow-600'}`}>
                        {booking.is_paid ? 'Paid' : 'Pending'}
                      </p>
                    </div>
                  </div>

                  {/* Enhanced Meeting Link with GoogleMeetIntegration */}
                  {booking.meeting_link && (
                    <div className="mb-6">
                      <GoogleMeetIntegration
                        meetingLink={booking.meeting_link}
                        sessionTime={`${booking.date} ${booking.time}`}
                        sessionDuration={booking.duration || 60}
                        professionalName={booking.professional_name}
                        studentName={userData?.firstName || userData?.name}
                        status={booking.is_paid ? 'confirmed' : 'pending'}
                        showReminderButton={false}
                      />
                    </div>
                  )}

                  {/* Email Notifications */}
                  {booking.is_paid && (
                    <div className="mb-6">
                      <EmailNotificationsList bookingId={booking.id} />
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3">
                    {!booking.is_paid && booking.payment_status === 'paid' && (
                      <Button
                        onClick={() => handleFixPaymentFields(booking.id)}
                        className="bg-orange-600 hover:bg-orange-700"
                      >
                        🔧 Fix Payment Status
                      </Button>
                    )}
                    
                    {!booking.is_paid && booking.payment_status !== 'paid' && (
                      <Button
                        onClick={() => handlePayment(booking.id, booking.amount)}
                        disabled={paymentLoading[booking.id]}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        {paymentLoading[booking.id] ? (
                          <LoadingSpinner size="sm" color="white" />
                        ) : (
                          <>
                            <CurrencyDollarIcon className="w-4 h-4 mr-2" />
                            Pay Now
                          </>
                        )}
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/student/bookings/${booking.id}`)}
                    >
                      View Details
                    </Button>

                    {booking.is_paid && new Date(booking.date) > new Date() && (
                      <Button
                        variant="outline"
                        onClick={() => window.open(booking.meeting_link, '_blank')}
                        className="bg-blue-600 text-white hover:bg-blue-700 border-blue-600"
                      >
                        <VideoCameraIcon className="w-4 h-4 mr-2" />
                        Join Meeting
                      </Button>
                    )}

                    {(() => {
                      const isPaid = booking.is_paid === true || booking.payment_status === 'paid';
                      const isCompleted = new Date(booking.date) <= new Date();
                      const hasRating = !!booking.rating;
                      
                      if (isPaid && isCompleted && !hasRating) {
                        return (
                          <Button
                            onClick={() => handleRateProfessional(booking)}
                            className="bg-yellow-600 hover:bg-yellow-700 text-white"
                          >
                            <StarIcon className="w-4 h-4 mr-2" />
                            Rate Session
                          </Button>
                        );
                      } else if (isPaid && isCompleted && hasRating) {
                        return (
                          <Button
                            variant="outline"
                            disabled
                            className="bg-green-100 text-green-800 border-green-200"
                          >
                            <CheckIcon className="w-4 h-4 mr-2" />
                            Rated
                          </Button>
                        );
                      }
                      return null;
                    })()}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="text-center py-12">
            <CalendarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments scheduled</h3>
            <p className="text-gray-600 mb-6">
              Book a session with one of our professionals to get personalized guidance and support.
            </p>
            <Button onClick={handleBookNew} size="lg">
              Book Your First Appointment
            </Button>
          </Card>
        )}
      </div>

      {/* Rating Modal */}
      {showRatingModal && selectedBooking && (
        <RatingModal
          isOpen={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          professionalId={selectedBooking.professional_id}
          professionalName={selectedBooking.professional_name}
          appointmentId={selectedBooking.id}
          onRatingSubmitted={handleRatingSubmitted}
        />
      )}
    </div>
  );
};

export default StudentBookingsPage; 