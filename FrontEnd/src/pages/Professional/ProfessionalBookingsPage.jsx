import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon,
  CheckIcon,
  XMarkIcon,
  VideoCameraIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon as ClockOutlineIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { 
  fetchProfessionalBookings,
  updateBookingStatusThunk,
  fetchProfessionalAvailability
} from '../../store/slices/bookingSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { authService } from '../../services/authService';
import toast from 'react-hot-toast';
import api from '../../config/api';

const ProfessionalBookingsPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.auth);
  const { bookings, availability, loading } = useSelector((state) => state.bookings);
  
  const [activeTab, setActiveTab] = useState('upcoming');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    checkVerificationAndLoadData();
  }, [dispatch, userData?.uid]);

  const checkVerificationAndLoadData = async () => {
    try {
      // Use stored verification status from Redux - no need for additional API calls
      const storedVerificationStatus = authService.getStoredVerificationStatus();
      let isVerified = false;
      
      if (storedVerificationStatus && storedVerificationStatus.data) {
        isVerified = storedVerificationStatus.data.isVerified || false;
        console.log('🔍 Bookings - Using stored verification status from login:', isVerified);
      } else {
        // Fallback: use userData from Redux if stored verification status is not available
        isVerified = userData?.isVerified || false;
        console.log('🔍 Bookings - Using userData from Redux as fallback:', isVerified);
      }
      
      if (!isVerified) {
        // Redirect unverified professionals to waiting page
        navigate('/professional/waiting');
        return;
      }
      
      // Load data only if verified
      if (userData?.uid) {
        dispatch(fetchProfessionalBookings());
        dispatch(fetchProfessionalAvailability(userData.uid));
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
      // If we can't check status, redirect to waiting page for safety
      navigate('/professional/waiting');
    }
  };

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      await dispatch(updateBookingStatusThunk({ bookingId, status: newStatus })).unwrap();
      toast.success(`Booking ${newStatus} successfully`);
      // Refresh bookings
      dispatch(fetchProfessionalBookings());
    } catch (error) {
      toast.error(error || 'Failed to update booking status');
    }
  };

  const handleViewDetails = (booking) => {
    setSelectedBooking(booking);
    setShowDetails(true);
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedBooking(null);
  };

  const getStatusInfo = (status, isPaid) => {
    if (!isPaid) {
      return {
        status: 'pending_payment',
        color: 'bg-yellow-100 text-yellow-800',
        icon: ExclamationTriangleIcon,
        text: 'Payment Pending'
      };
    }

    switch (status) {
      case 'pending':
        return {
          status: 'pending',
          color: 'bg-blue-100 text-blue-800',
          icon: ClockOutlineIcon,
          text: 'Pending Confirmation'
        };
      case 'confirmed':
        return {
          status: 'confirmed',
          color: 'bg-green-100 text-green-800',
          icon: CheckIcon,
          text: 'Confirmed'
        };
      case 'completed':
        return {
          status: 'completed',
          color: 'bg-purple-100 text-purple-800',
          icon: CheckCircleIcon,
          text: 'Completed'
        };
      case 'cancelled':
        return {
          status: 'cancelled',
          color: 'bg-red-100 text-red-800',
          icon: XMarkIcon,
          text: 'Cancelled'
        };
      default:
        return {
          status: 'unknown',
          color: 'bg-gray-100 text-gray-800',
          icon: ClockOutlineIcon,
          text: 'Unknown'
        };
    }
  };

  const getUpcomingBookings = () => {
    return bookings.filter(booking => 
      booking.status === 'confirmed' && 
      new Date(`${booking.date} ${booking.time}`) > new Date()
    );
  };

  const getPendingBookings = () => {
    return bookings.filter(booking => 
      booking.status === 'pending' && 
      booking.is_paid
    );
  };

  const getCompletedBookings = () => {
    return bookings.filter(booking => 
      booking.status === 'completed'
    );
  };

  const getFilteredBookings = () => {
    const allBookings = [...bookings];
    
    if (statusFilter === 'upcoming') return getUpcomingBookings();
    if (statusFilter === 'pending') return getPendingBookings();
    if (statusFilter === 'completed') return getCompletedBookings();
    
    return allBookings;
  };

  const formatDateTime = (date, time) => {
    const dateObj = new Date(`${date} ${time}`);
    return {
      date: dateObj.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      time: dateObj.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    };
  };

  const isSessionTime = (date, time) => {
    const now = new Date();
    const sessionTime = new Date(`${date} ${time}`);
    const timeDiff = sessionTime - now;
    const minutesDiff = Math.floor(timeDiff / (1000 * 60));
    
    // Within 15 minutes before or after session time
    return minutesDiff >= -15 && minutesDiff <= 15;
  };

  const canJoinMeeting = (booking) => {
    return booking.status === 'confirmed' && 
           booking.is_paid && 
           isSessionTime(booking.date, booking.time) &&
           booking.meeting_link;
  };

  const handleJoinMeeting = (meetingLink) => {
    window.open(meetingLink, '_blank');
  };

  const handleSendReminder = async (bookingId) => {
    try {
      await api.post(`/bookings/${bookingId}/reminder`);
      toast.success('Reminder sent successfully');
    } catch (error) {
      toast.error('Failed to send reminder');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading bookings..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Appointment Management</h1>
          <p className="text-gray-600">
            Manage your client appointments and sessions
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <ClockOutlineIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getPendingBookings().length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getUpcomingBookings().length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CheckCircleIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {getCompletedBookings().length}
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
                <p className="text-sm font-medium text-gray-600">Payment Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {bookings.filter(b => !b.is_paid).length}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <nav className="flex space-x-8 px-6 border-b border-gray-200">
            {[
              { id: 'all', label: 'All Bookings', count: bookings.length },
              { id: 'pending', label: 'Pending', count: getPendingBookings().length },
              { id: 'upcoming', label: 'Upcoming', count: getUpcomingBookings().length },
              { id: 'completed', label: 'Completed', count: getCompletedBookings().length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  statusFilter === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.label}</span>
                <span className="bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Bookings List */}
        <div className="space-y-6">
          {getFilteredBookings().length === 0 ? (
            <Card className="p-12">
              <div className="text-center">
                <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  {statusFilter === 'all' 
                    ? 'You don\'t have any appointments yet.'
                    : `No ${statusFilter} appointments found.`
                  }
                </p>
              </div>
            </Card>
          ) : (
            getFilteredBookings().map((booking) => {
              const statusInfo = getStatusInfo(booking.status, booking.is_paid);
              const StatusIcon = statusInfo.icon;
              const { date, time } = formatDateTime(booking.date, booking.time);
              const canJoin = canJoinMeeting(booking);

              return (
                <Card key={booking.id} className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                    {/* Booking Info */}
                    <div className="flex-1 mb-4 lg:mb-0">
                      <div className="flex items-start space-x-4">
                        <div className={`p-2 rounded-lg ${statusInfo.color}`}>
                          <StatusIcon className="w-5 h-5" />
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              Session with {booking.student_name}
                            </h3>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                              {statusInfo.text}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <CalendarIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">{date}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <ClockIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">{time}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <UserIcon className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">{booking.duration || 60} minutes</span>
                            </div>
                          </div>

                          {booking.notes && (
                            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                              <p className="text-sm text-gray-700">
                                <strong>Notes:</strong> {booking.notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col space-y-2 lg:ml-6">
                      {canJoin && (
                        <Button
                          onClick={() => handleJoinMeeting(booking.meeting_link)}
                          className="w-full lg:w-auto"
                          variant="primary"
                        >
                          <VideoCameraIcon className="w-4 h-4 mr-2" />
                          Join Meeting
                        </Button>
                      )}

                      {booking.status === 'pending' && booking.is_paid && (
                        <div className="flex space-x-2">
                          <Button
                            onClick={() => handleStatusUpdate(booking.id, 'confirmed')}
                            size="sm"
                            className="flex-1"
                          >
                            <CheckIcon className="w-4 h-4 mr-1" />
                            Confirm
                          </Button>
                          <Button
                            onClick={() => handleStatusUpdate(booking.id, 'cancelled')}
                            variant="danger"
                            size="sm"
                            className="flex-1"
                          >
                            <XMarkIcon className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      )}

                      {booking.status === 'confirmed' && (
                        <div className="flex space-x-2">
                          <Button
                            onClick={() => handleStatusUpdate(booking.id, 'completed')}
                            size="sm"
                            className="flex-1"
                          >
                            <CheckCircleIcon className="w-4 h-4 mr-1" />
                            Mark Complete
                          </Button>
                          <Button
                            onClick={() => handleSendReminder(booking.id)}
                            variant="outline"
                            size="sm"
                            className="flex-1"
                          >
                            <ChatBubbleLeftRightIcon className="w-4 h-4 mr-1" />
                            Send Reminder
                          </Button>
                        </div>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(booking)}
                        className="w-full lg:w-auto"
                      >
                        View Details
                      </Button>
                    </div>
                  </div>

                  {/* Meeting Link Display */}
                  {booking.meeting_link && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <VideoCameraIcon className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-medium text-blue-900">Google Meet Link</span>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleJoinMeeting(booking.meeting_link)}
                        >
                          Join Meeting
                        </Button>
                      </div>
                      <p className="text-sm text-blue-700 mt-1">
                        {booking.meeting_link}
                      </p>
                    </div>
                  )}
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Booking Details Modal */}
      {showDetails && selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Booking Details</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={closeDetails}
                >
                  <XMarkIcon className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Client Name</label>
                    <p className="text-gray-900">{selectedBooking.student_name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Client Email</label>
                    <p className="text-gray-900">{selectedBooking.student_email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date</label>
                    <p className="text-gray-900">{formatDateTime(selectedBooking.date, selectedBooking.time).date}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Time</label>
                    <p className="text-gray-900">{formatDateTime(selectedBooking.date, selectedBooking.time).time}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Duration</label>
                    <p className="text-gray-900">{selectedBooking.duration || 60} minutes</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <p className="text-gray-900">{getStatusInfo(selectedBooking.status, selectedBooking.is_paid).text}</p>
                  </div>
                </div>

                {selectedBooking.notes && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Session Notes</label>
                    <p className="text-gray-900 mt-1">{selectedBooking.notes}</p>
                  </div>
                )}

                {selectedBooking.meeting_link && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Meeting Link</label>
                    <div className="mt-1 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-blue-700 break-all">{selectedBooking.meeting_link}</p>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200">
                  <div className="flex space-x-3">
                    {canJoinMeeting(selectedBooking) && (
                      <Button
                        onClick={() => handleJoinMeeting(selectedBooking.meeting_link)}
                        className="flex-1"
                      >
                        <VideoCameraIcon className="w-4 h-4 mr-2" />
                        Join Meeting
                      </Button>
                    )}
                    
                    {selectedBooking.status === 'pending' && selectedBooking.is_paid && (
                      <>
                        <Button
                          onClick={() => {
                            handleStatusUpdate(selectedBooking.id, 'confirmed');
                            closeDetails();
                          }}
                          className="flex-1"
                        >
                          <CheckIcon className="w-4 h-4 mr-2" />
                          Confirm Appointment
                        </Button>
                        <Button
                          onClick={() => {
                            handleStatusUpdate(selectedBooking.id, 'cancelled');
                            closeDetails();
                          }}
                          variant="danger"
                          className="flex-1"
                        >
                          <XMarkIcon className="w-4 h-4 mr-2" />
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessionalBookingsPage; 