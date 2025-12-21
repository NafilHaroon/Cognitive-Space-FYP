import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpenIcon, 
  PlayIcon, 
  CalendarIcon, 
  CurrencyDollarIcon,
  EyeIcon,
  ChatBubbleLeftRightIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import GoogleMeetIntegration from '../../components/Meeting/GoogleMeetIntegration';
import { useSelector } from 'react-redux';

const StudentDashboardPage = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const [purchasedCourses, setPurchasedCourses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const isFetchingRef = useRef(false);

  const fetchDashboardData = useCallback(async () => {
    // Prevent multiple simultaneous calls
    if (isFetchingRef.current) {
      console.log('🚫 Dashboard fetch already in progress, skipping...');
      return;
    }
    
    try {
      isFetchingRef.current = true;
      setLoading(true);
      setError(null); // Clear previous errors
      
      console.log('🔄 Fetching dashboard data for UID:', userData?.uid);
      
      // Add individual timeout handling for each request
      const timeoutPromise = (promise, timeoutMs) => {
        return Promise.race([
          promise,
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error(`Request timeout after ${timeoutMs}ms`)), timeoutMs)
          )
        ]);
      };
      
      const [coursesRes, bookingsRes, paymentsRes] = await Promise.all([
        timeoutPromise(api.get(`/courses/purchased/${userData?.uid}`), 15000),
        timeoutPromise(api.get(`/bookings/student/${userData?.uid}`), 15000),
        timeoutPromise(api.get(`/payments/student/${userData?.uid}`), 15000)
      ]);
      
      setPurchasedCourses(coursesRes.data.courses || []);
      setBookings(bookingsRes.data.bookings || []);
      setPaymentHistory(paymentsRes.data.payments || []);
      
      console.log('✅ Dashboard data fetched successfully');
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      
      // Provide more specific error messages
      if (err.message.includes('timeout')) {
        setError('Request timed out. The server might be slow. Please try again.');
      } else if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error')) {
        setError('Cannot connect to server. Please check if the backend is running.');
      } else if (err.response?.status === 500) {
        setError('Server error occurred. Please try again later.');
      } else {
        setError(`Failed to load dashboard data: ${err.message}`);
      }
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [userData?.uid]);

  useEffect(() => {
    console.log('StudentDashboardPage mounted');
    console.log('User Data:', userData);
    
    // Only fetch data if we have a valid user UID
    if (userData?.uid) {
      fetchDashboardData();
    }
    
    // Cleanup function to reset ref on unmount
    return () => {
      isFetchingRef.current = false;
    };
  }, [userData?.uid]); // Only depend on UID to prevent multiple calls

  const getTypeIcon = (type) => {
    return type === 'pdf' ? BookOpenIcon : PlayIcon;
  };

  const getTypeColor = (type) => {
    return type === 'pdf' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  const getTypeDisplayName = (type) => {
    return type.toUpperCase();
  };

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    
    // Handle Firestore timestamp objects
    let date;
    if (timestamp.toDate && typeof timestamp.toDate === 'function') {
      date = timestamp.toDate();
    } else if (timestamp.seconds && timestamp.nanoseconds) {
      date = new Date(timestamp.seconds * 1000 + timestamp.nanoseconds / 1000000);
    } else if (timestamp._seconds && timestamp._nanoseconds) {
      date = new Date(timestamp._seconds * 1000 + timestamp._nanoseconds / 1000000);
    } else if (timestamp.toMillis && typeof timestamp.toMillis === 'function') {
      date = new Date(timestamp.toMillis());
    } else if (typeof timestamp === 'string') {
      date = new Date(timestamp);
    } else {
      date = new Date(timestamp);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getBookingStatus = (booking) => {
    if (booking.is_paid && new Date(booking.date) > new Date()) {
      return { status: 'upcoming', color: 'bg-blue-100 text-blue-800', icon: ClockIcon };
    } else if (booking.is_paid && new Date(booking.date) <= new Date()) {
      return { status: 'completed', color: 'bg-green-100 text-green-800', icon: CheckCircleIcon };
    } else {
      return { status: 'pending', color: 'bg-yellow-100 text-yellow-800', icon: XCircleIcon };
    }
  };

  const handleViewCourse = (courseId) => {
    navigate(`/courses/${courseId}`);
  };

  const handleViewBookings = () => {
    navigate('/student/bookings');
  };

  const handleViewCourses = () => {
    navigate('/student/bought-courses');
  };

  const handleBookAppointment = () => {
    navigate('/professionals');
  };

  const handleViewProfessionalProfile = (professionalId) => {
    navigate(`/professional/${professionalId}/profile`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={fetchDashboardData}>Retry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {userData?.firstName || userData?.name}!
          </h1>
          <p className="text-gray-600">Manage your courses, appointments, and learning journey.</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpenIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Purchased Courses</p>
                <p className="text-2xl font-bold text-gray-900">{purchasedCourses.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Bookings</p>
                <p className="text-2xl font-bold text-gray-900">{bookings.length}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <CheckCircleIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Completed Sessions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {bookings.filter(b => b.is_paid && new Date(b.date) <= new Date()).length}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <CurrencyDollarIcon className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(paymentHistory.reduce((sum, p) => sum + p.amount_paid, 0))}
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <nav className="flex space-x-8 border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', count: null },
              { id: 'courses', label: 'My Courses', count: purchasedCourses.length },
              { id: 'bookings', label: 'Appointments', count: bookings.length },
              { id: 'payments', label: 'Payment History', count: paymentHistory.length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Courses */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Courses</h3>
                  <Button variant="outline" size="sm" onClick={handleViewCourses}>
                    View All
                  </Button>
                </div>
                {purchasedCourses.length > 0 ? (
                  <div className="space-y-3">
                    {purchasedCourses.slice(0, 3).map((course) => (
                      <div key={course.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                        <div className={`p-2 rounded-lg ${getTypeColor(course.type)}`}>
                          {React.createElement(getTypeIcon(course.type), { className: 'w-4 h-4' })}
                        </div>
                        <div className="ml-3 flex-1">
                          <h4 className="font-medium text-gray-900">{course.title}</h4>
                          <p className="text-sm text-gray-600">{course.authorName}</p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewCourse(course.id)}
                        >
                          <EyeIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <BookOpenIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-4">No courses purchased yet</p>
                    <Button onClick={() => navigate('/courses')}>
                      Browse Courses
                    </Button>
                  </div>
                )}
              </Card>

              {/* Recent Bookings */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Recent Appointments</h3>
                  <Button variant="outline" size="sm" onClick={handleViewBookings}>
                    View All
                  </Button>
                </div>
                {bookings.length > 0 ? (
                  <div className="space-y-3">
                    {bookings.slice(0, 3).map((booking) => {
                      const statusInfo = getBookingStatus(booking);
                      return (
                        <div key={booking.id} className="flex items-center p-3 bg-gray-50 rounded-lg">
                          <div className={`p-2 rounded-lg ${statusInfo.color}`}>
                            {React.createElement(statusInfo.icon, { className: 'w-4 h-4' })}
                          </div>
                          <div className="ml-3 flex-1">
                            <h4 className="font-medium text-gray-900">
                              Session with {booking.professional_name}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {formatDate(booking.date)} at {booking.time}
                            </p>
                          </div>
                          <div className={`px-2 py-1 rounded text-xs font-medium ${statusInfo.color}`}>
                            {statusInfo.status}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <CalendarIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-600 mb-4">No appointments scheduled</p>
                    <Button onClick={handleBookAppointment}>
                      Book Appointment
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Courses Tab */}
          {activeTab === 'courses' && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">My Purchased Courses</h3>
                <Button onClick={() => navigate('/courses')}>
                  Browse More Courses
                </Button>
              </div>
              {purchasedCourses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {purchasedCourses.map((course) => (
                    <div key={course.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-3">
                        <div className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(course.type)}`}>
                          {getTypeDisplayName(course.type)}
                        </div>
                        {course.chatbot_index && (
                          <div className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                            AI Assistant
                          </div>
                        )}
                      </div>
                      <h4 className="font-semibold text-gray-900 mb-2">{course.title}</h4>
                      <p className="text-sm text-gray-600 mb-3">{course.description}</p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm text-gray-500">By {course.authorName}</span>
                        <span className="font-semibold text-green-600">{formatPrice(course.price)}</span>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewCourse(course.id)}
                          className="flex-1"
                        >
                          <EyeIcon className="w-4 h-4 mr-1" />
                          View Course
                        </Button>
                        {course.type === 'pdf' && course.chatbot_index && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/courses/${course.id}?tab=chatbot`)}
                          >
                            <ChatBubbleLeftRightIcon className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No courses purchased yet</h3>
                  <p className="text-gray-600 mb-6">Start your learning journey by exploring our course catalog</p>
                  <Button onClick={() => navigate('/courses')} size="lg">
                    Browse Courses
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Bookings Tab */}
          {activeTab === 'bookings' && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">My Appointments</h3>
                <Button onClick={handleBookAppointment}>
                  Book New Appointment
                </Button>
              </div>
              {bookings.length > 0 ? (
                <div className="space-y-4">
                  {bookings.map((booking) => {
                    const statusInfo = getBookingStatus(booking);
                    return (
                      <div key={booking.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${statusInfo.color}`}>
                              {React.createElement(statusInfo.icon, { className: 'w-5 h-5' })}
                            </div>
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                Session with {booking.professional_name}
                              </h4>
                              <p className="text-sm text-gray-600">
                                {formatDate(booking.date)} at {booking.time}
                              </p>
                            </div>
                          </div>
                          <div className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color}`}>
                            {statusInfo.status}
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                          <div>
                            <p className="text-xs text-gray-500">Duration</p>
                            <p className="font-medium">{booking.duration || 60} minutes</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Amount</p>
                            <p className="font-medium">{formatPrice(booking.amount || 0)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Payment</p>
                            <p className="font-medium">{booking.is_paid ? 'Paid' : 'Pending'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Professional</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewProfessionalProfile(booking.professional_id)}
                              className="text-xs p-1"
                            >
                              <UserIcon className="w-3 h-3 mr-1" />
                              View Profile
                            </Button>
                          </div>
                        </div>

                        {/* Enhanced Meeting Link Display with GoogleMeetIntegration */}
                        {booking.meeting_link && (
                          <div className="mb-4">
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

                        <div className="flex space-x-2">
                          {!booking.is_paid && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/student/bookings/${booking.id}/pay`)}
                            >
                              Pay Now
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/student/bookings/${booking.id}`)}
                          >
                            View Details
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CalendarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No appointments scheduled</h3>
                  <p className="text-gray-600 mb-6">Book a session with one of our professionals to get started</p>
                  <Button onClick={handleBookAppointment} size="lg">
                    Book Appointment
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Payments Tab */}
          {activeTab === 'payments' && (
            <Card>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900">Payment History</h3>
                <div className="text-right">
                  <p className="text-sm text-gray-600">Total Spent</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatPrice(paymentHistory.reduce((sum, p) => sum + p.amount_paid, 0))}
                  </p>
                </div>
              </div>
              {paymentHistory.length > 0 ? (
                <div className="space-y-4">
                  {paymentHistory.map((payment) => (
                    <div key={payment.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                            payment.type === 'course_purchase' 
                              ? 'bg-blue-100 text-blue-800' 
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {payment.type === 'course_purchase' ? (
                              <BookOpenIcon className="w-5 h-5" />
                            ) : (
                              <CalendarIcon className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900">
                              {payment.type === 'course_purchase' ? 'Course Purchase' : 'Appointment Booking'}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {formatDate(payment.timestamp)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{formatPrice(payment.amount_paid)}</p>
                          <p className="text-xs text-gray-500">Transaction ID: {payment.payment_intent?.slice(-8)}</p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Type</p>
                          <p className="font-medium capitalize">{payment.type.replace('_', ' ')}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Amount</p>
                          <p className="font-medium">{formatPrice(payment.amount_paid)}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Platform Fee</p>
                          <p className="font-medium">{formatPrice(payment.platform_fee)}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Status</p>
                          <p className="font-medium text-green-600">Completed</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <CurrencyDollarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No payment history</h3>
                  <p className="text-gray-600 mb-6">Your payment records will appear here after making purchases</p>
                  <Button onClick={() => navigate('/courses')} size="lg">
                    Browse Courses
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboardPage; 