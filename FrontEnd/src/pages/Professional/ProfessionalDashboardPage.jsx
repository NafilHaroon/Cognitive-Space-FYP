import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  CurrencyDollarIcon, 
  BookOpenIcon, 
  CalendarIcon, 
  UsersIcon,
  ChartBarIcon,
  PlusIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { fetchProfessionalCourses, fetchProfessionalCourseStats } from '../../store/slices/courseSlice';
import { fetchProfessionalBookings } from '../../store/slices/bookingSlice';
import { fetchProfessionalEarnings, fetchProfessionalWallet } from '../../store/slices/paymentSlice';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import api from '../../services/api';

const ProfessionalDashboardPage = () => {
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.auth);
  const { allCourses: courses, courseStats, loading: coursesLoading } = useSelector((state) => state.courses);
  const { bookings, loading: bookingsLoading } = useSelector((state) => state.bookings);
  const { earnings, professionalWallet, loading: earningsLoading } = useSelector((state) => state.payments);
  
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);

  useEffect(() => {
    if (userData?.uid) {
      dispatch(fetchProfessionalCourses(userData.uid));
      dispatch(fetchProfessionalCourseStats(userData.uid));
    }
    dispatch(fetchProfessionalBookings());
    dispatch(fetchProfessionalEarnings());
    dispatch(fetchProfessionalWallet());
    fetchAvailability();
  }, [dispatch, userData?.uid]);

  const fetchAvailability = async () => {
    try {
      setAvailabilityLoading(true);
      const response = await api.get('/availability/current');
      console.log('📅 Availability data received:', response.data);
      console.log('📅 Availability structure:', {
        hasAvailability: !!response.data.availability,
        availabilityType: typeof response.data.availability,
        availabilityKeys: response.data.availability ? Object.keys(response.data.availability) : 'N/A',
        availabilityValue: response.data.availability,
        hourlyRate: response.data.hourly_rate,
        isActive: response.data.is_active
      });
      setAvailability(response.data);
    } catch (error) {
      console.error('Failed to fetch availability:', error);
      setAvailability(null);
    } finally {
      setAvailabilityLoading(false);
    }
  };


  const publishedCourses = (courses || []).filter(course => course.status === 'approved');
  const pendingBookings = (bookings || []).filter(booking => 
    booking.status === 'pending' && booking.is_paid
  );
  const todayBookings = (bookings || []).filter(booking => {
    try {
      const bookingDate = new Date(`${booking.date} ${booking.time}`).toDateString();
      const today = new Date().toDateString();
      return bookingDate === today;
    } catch (error) {
      console.warn('Error parsing booking date:', booking.date, booking.time, error);
      return false;
    }
  });

  // Use wallet data for accurate earnings (includes both course sales and appointments)
  const totalEarnings = professionalWallet?.total_earnings || professionalWallet?.wallet_balance || courseStats?.totalRevenue || 0;
  const monthlyEarnings = professionalWallet?.monthly_earnings || (earnings || [])
    .filter(earning => {
      const earningDate = new Date(earning.date);
      const currentDate = new Date();
      return earningDate.getMonth() === currentDate.getMonth() && 
             earningDate.getFullYear() === currentDate.getFullYear();
    })
    .reduce((total, earning) => total + earning.amount, 0);

  // Debug booking and wallet data
  useEffect(() => {
    console.log('🔍 Professional Dashboard - Current bookings data:', bookings);
    console.log('🔍 Professional Dashboard - Bookings count:', bookings.length);
    if (bookings.length > 0) {
      console.log('🔍 Professional Dashboard - First booking details:', bookings[0]);
      console.log('🔍 Professional Dashboard - First booking status:', bookings[0].status);
      console.log('🔍 Professional Dashboard - First booking is_paid:', bookings[0].is_paid);
      console.log('🔍 Professional Dashboard - First booking date/time:', bookings[0].date, bookings[0].time);
    }
    console.log('🔍 Professional Dashboard - Pending bookings count:', pendingBookings.length);
    console.log('🔍 Professional Dashboard - Today bookings count:', todayBookings.length);
    
    // Debug wallet data
    console.log('💰 Professional Dashboard - Wallet data:', professionalWallet);
    console.log('💰 Professional Dashboard - Total earnings:', totalEarnings);
    console.log('💰 Professional Dashboard - Monthly earnings:', monthlyEarnings);
    console.log('💰 Professional Dashboard - Course stats:', courseStats);
  }, [bookings, pendingBookings, todayBookings, professionalWallet, totalEarnings, monthlyEarnings, courseStats]);

  if (coursesLoading || bookingsLoading || earningsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-theme-background">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {userData?.firstName || 'Professional'}!
        </h1>
        <p className="text-primary-100">
          Manage your courses, bookings, and track your earnings
        </p>
      </div>


      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-theme-surfaceSecondary rounded-lg">
              <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-theme-textSecondary">Total Earnings</p>
              <p className="text-2xl font-bold text-theme-text">${totalEarnings.toFixed(2)}</p>
              {professionalWallet?.earnings_breakdown && (
                <p className="text-xs text-theme-textSecondary mt-1">
                  Courses: ${professionalWallet.earnings_breakdown.course_sales.toFixed(2)} | 
                  Appointments: ${professionalWallet.earnings_breakdown.appointments.toFixed(2)}
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-theme-surfaceSecondary rounded-lg">
              <BookOpenIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-theme-textSecondary">Total Courses</p>
              <p className="text-2xl font-bold text-theme-text">{courseStats?.totalCourses || publishedCourses.length}</p>
              <p className="text-xs text-theme-textSecondary mt-1">
                {courseStats?.approvedCourses || publishedCourses.length} approved
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-theme-surfaceSecondary rounded-lg">
              <CalendarIcon className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-theme-textSecondary">Today's Sessions</p>
              <p className="text-2xl font-bold text-theme-text">{todayBookings.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-theme-surfaceSecondary rounded-lg">
              <UsersIcon className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-theme-textSecondary">Pending Bookings</p>
              <p className="text-2xl font-bold text-theme-text">{pendingBookings.length}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-theme-surfaceSecondary rounded-lg">
              <ClockIcon className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-theme-textSecondary">Availability</p>
              {availabilityLoading ? (
                <p className="text-sm text-gray-500">Loading...</p>
              ) : availability && availability.availability ? (
                (() => {
                  // Calculate total slots from availability object
                  let totalSlots = 0;
                  if (Array.isArray(availability.availability)) {
                    totalSlots = availability.availability.length;
                  } else if (typeof availability.availability === 'object') {
                    // Count slots from all days - handle both array and boolean object formats
                    Object.values(availability.availability).forEach(daySlots => {
                      if (Array.isArray(daySlots)) {
                        totalSlots += daySlots.length;
                      } else if (typeof daySlots === 'object') {
                        // Count true values in boolean object format
                        Object.values(daySlots).forEach(slot => {
                          if (slot === true) {
                            totalSlots++;
                          }
                        });
                      }
                    });
                  }
                  
                  console.log('📊 Calculated total slots:', totalSlots);
                  
                  return totalSlots > 0 ? (
                    <div>
                      <p className="text-lg font-bold text-theme-text">
                        {totalSlots} slots
                      </p>
                      <p className="text-xs text-green-600">${availability.hourly_rate || 0}/hr</p>
                    </div>
                  ) : (
                    <p className="text-sm text-red-600">Not set</p>
                  );
                })()
              ) : (
                <p className="text-sm text-red-600">Not set</p>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Earnings */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Earnings</h2>
            <Link 
              to="/professional/earnings" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View all
            </Link>
          </div>
          
          <div className="mb-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">This Month</span>
              <span className="text-lg font-bold text-green-600">${monthlyEarnings.toFixed(2)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${(monthlyEarnings / Math.max(totalEarnings, 1)) * 100}%` }}
              />
            </div>
          </div>
          
          {earnings.length === 0 ? (
            <div className="text-center py-8">
              <CurrencyDollarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No earnings yet</h3>
              <p className="mt-1 text-sm text-gray-500">
                Start earning by publishing courses and accepting bookings.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {earnings.slice(0, 5).map((earning) => (
                <div key={earning._id} className="flex items-center justify-between p-3 bg-theme-surface rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{earning.description}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(earning.date).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-bold text-green-600">${earning.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Today's Schedule */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Today's Schedule</h2>
            <Link 
              to="/professional/bookings" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View all
            </Link>
          </div>
          
          {todayBookings.length === 0 ? (
            <div className="text-center py-8">
              <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No sessions today</h3>
              <p className="mt-1 text-sm text-gray-500">
                You have a free day! Check your upcoming bookings.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayBookings.map((booking) => (
                <div key={booking._id} className="flex items-center justify-between p-3 bg-theme-surface rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{booking.student?.name}</p>
                    <p className="text-sm text-gray-600">
                      {(() => {
                        try {
                          const dateTime = new Date(`${booking.date} ${booking.time}`);
                          if (isNaN(dateTime.getTime())) {
                            return `${booking.time} • ${booking.duration} min`;
                          }
                          return dateTime.toLocaleTimeString([], { 
                            hour: 'numeric', 
                            minute: '2-digit',
                            hour12: true
                          }) + ` • ${booking.duration} min`;
                        } catch (error) {
                          return `${booking.time} • ${booking.duration} min`;
                        }
                      })()}
                    </p>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                    booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {booking.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Course Management */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Course Management</h2>
          <Link 
            to="/professional/upload-course" 
            className="btn-primary flex items-center"
          >
            <PlusIcon className="w-4 h-4 mr-2" />
            Upload Course
          </Link>
        </div>
        
        {publishedCourses.length === 0 ? (
          <div className="text-center py-8">
            <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No courses published</h3>
            <p className="mt-1 text-sm text-gray-500">
              Start sharing your knowledge by uploading your first course.
            </p>
            <div className="mt-6">
              <Link
                to="/professional/upload-course"
                className="btn-primary"
              >
                Create Your First Course
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publishedCourses.slice(0, 3).map((course) => (
              <div key={course._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-900 truncate">{course.title}</h3>
                  <span className="text-sm text-gray-600">${course.price}</span>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                  <span>{course.enrollments || 0} students</span>
                  <span>{course.rating || 0} ⭐</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    {course.status}
                  </span>
                  <Link
                    to={`/professional/courses/${course._id}`}
                    className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/professional/upload-course"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <PlusIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">Upload Course</h3>
              <p className="text-sm text-gray-600">Share your expertise</p>
            </div>
          </Link>

          <Link
            to="/professional/bookings"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CalendarIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">Manage Bookings</h3>
              <p className="text-sm text-gray-600">View and respond to requests</p>
            </div>
          </Link>

          <Link
            to="/professional/earnings"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ChartBarIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">View Analytics</h3>
              <p className="text-sm text-gray-600">Track your performance</p>
            </div>
          </Link>

          <Link
            to="/professional/availability"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <CalendarIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">Manage Availability</h3>
              <p className="text-sm text-gray-600">Set your schedule</p>
            </div>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default ProfessionalDashboardPage; 