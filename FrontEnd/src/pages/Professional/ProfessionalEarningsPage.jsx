import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  CurrencyDollarIcon, 
  ChartBarIcon,
  CalendarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ClockIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { paymentService } from '../../services/paymentService';
import { authService } from '../../services/authService';
import { fetchProfessionalCourseStats } from '../../store/slices/courseSlice';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';

const ProfessionalEarningsPage = () => {
  const dispatch = useDispatch();
  const { userData } = useSelector((state) => state.auth);
  const { courseStats } = useSelector((state) => state.courses);
  const navigate = useNavigate();
  const [walletData, setWalletData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState(null);

  useEffect(() => {
    checkVerificationStatus();
  }, []);

  const checkVerificationStatus = async () => {
    try {
      // Use stored verification status from Redux - no need for additional API calls
      const storedVerificationStatus = authService.getStoredVerificationStatus();
      let status = null;
      
      if (storedVerificationStatus && storedVerificationStatus.data) {
        status = storedVerificationStatus.data;
        console.log('🔍 Earnings - Using stored verification status from login');
      } else {
        // Fallback: use userData from Redux if stored verification status is not available
        status = {
          verification_status: userData?.isVerified ? 'verified' : 'pending',
          isVerified: userData?.isVerified || false,
          verification_rejected: userData?.verification_rejected || false,
          verified_at: userData?.verified_at,
          verification_notes: userData?.verification_notes
        };
        console.log('🔍 Earnings - Using userData from Redux as fallback');
      }
      
      if (!status.isVerified) {
        // Redirect unverified professionals to waiting page
        navigate('/professional/waiting');
        return;
      }
      
      setVerificationStatus(status);
      fetchWalletData();
      // Fetch course statistics for comprehensive earnings data
      dispatch(fetchProfessionalCourseStats(userData.uid));
    } catch (error) {
      console.error('Error checking verification status:', error);
      // If we can't check status, redirect to waiting page for safety
      navigate('/professional/waiting');
    }
  };

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const response = await paymentService.getProfessionalWallet(userData.uid);
      console.log('💰 Professional Earnings - Raw wallet response:', response.data);
      console.log('💰 Professional Earnings - Transaction history:', response.data.transaction_history);
      setWalletData(response.data);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
      setError('Failed to load earnings data');
      toast.error('Failed to load earnings data');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (timestamp) => {
    try {
      // Handle both Firestore Timestamp and JavaScript Date objects
      let date;
      if (timestamp && typeof timestamp.toDate === 'function') {
        // Firestore Timestamp
        date = timestamp.toDate();
      } else if (timestamp instanceof Date) {
        // JavaScript Date
        date = timestamp;
      } else if (timestamp) {
        // Try to parse as date string or timestamp
        date = new Date(timestamp);
      } else {
        return 'Unknown';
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
    } catch (error) {
      console.error('Error formatting date:', error, 'Timestamp:', timestamp);
      return 'Error';
    }
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'course_sale':
        return '📚';
      case 'appointment':
        return '📅';
      default:
        return '💰';
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'course_sale':
        return 'text-blue-600 bg-blue-100';
      case 'appointment':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading earnings data..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={fetchWalletData}>
          Try Again
        </Button>
      </div>
    );
  }

  if (!walletData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No earnings data available</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Earnings Dashboard</h1>
        <p className="text-primary-100">
          Track your earnings and transaction history
        </p>
      </div>

      {/* Earnings Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Balance */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Balance</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(walletData.wallet_balance)}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        {/* Total Revenue from Course Stats */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(courseStats?.totalRevenue || 0)}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <ChartBarIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        {/* Total Sales */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Sales</p>
              <p className="text-3xl font-bold text-gray-900">
                {courseStats?.totalSales || 0}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <ArrowTrendingUpIcon className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        {/* Monthly Earnings */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(walletData.monthly_earnings)}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Course Performance Overview */}
      {courseStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Courses</p>
                <p className="text-2xl font-bold text-gray-900">
                  {courseStats.totalCourses}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {courseStats.approvedCourses} approved
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <ChartBarIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Price</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(courseStats.averagePrice || 0)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  per course
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                <CurrencyDollarIcon className="w-6 h-6 text-yellow-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Course Types</p>
                <p className="text-2xl font-bold text-gray-900">
                  {courseStats.pdfCourses + courseStats.videoCourses}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {courseStats.pdfCourses} PDF, {courseStats.videoCourses} Video
                </p>
              </div>
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                <ArrowTrendingUpIcon className="w-6 h-6 text-indigo-600" />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Monthly Revenue Breakdown */}
      {courseStats?.monthlyRevenue && Object.keys(courseStats.monthlyRevenue).length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Revenue Breakdown</h3>
          <div className="space-y-3">
            {Object.entries(courseStats.monthlyRevenue)
              .sort(([a], [b]) => b.localeCompare(a))
              .slice(0, 6)
              .map(([month, revenue]) => (
                <div key={month} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">
                    {new Date(month + '-01').toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long' 
                    })}
                  </span>
                  <span className="text-sm font-bold text-gray-900">
                    {formatCurrency(revenue)}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* Top Performing Courses */}
      {courseStats?.topCourses && courseStats.topCourses.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Courses</h3>
          <div className="space-y-3">
            {courseStats.topCourses.map((course, index) => (
              <div key={course.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-primary-600">#{index + 1}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{course.title}</p>
                    <p className="text-sm text-gray-500">
                      {course.type.toUpperCase()} • {course.sales} sales
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900">{formatCurrency(course.revenue)}</p>
                  <p className="text-sm text-gray-500">{formatCurrency(course.price)} each</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Transaction History Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Earnings</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(walletData.total_earnings)}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <ChartBarIcon className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        {/* Total Transactions */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Transactions</p>
              <p className="text-3xl font-bold text-gray-900">
                {walletData.total_transactions}
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <ClockIcon className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Earnings Breakdown */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Earnings Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Course Sales */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-blue-900">Course Sales</h3>
              <span className="text-2xl">📚</span>
            </div>
            <p className="text-3xl font-bold text-blue-600">
              {formatCurrency(walletData.earnings_breakdown.course_sales)}
            </p>
            <p className="text-sm text-blue-700 mt-1">
              {walletData.earnings_breakdown.course_sales > 0 
                ? `${Math.round((walletData.earnings_breakdown.course_sales / walletData.total_earnings) * 100)}% of total earnings`
                : 'No course sales yet'
              }
            </p>
          </div>

          {/* Appointments */}
          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-green-900">Appointments</h3>
              <span className="text-2xl">📅</span>
            </div>
            <p className="text-3xl font-bold text-green-600">
              {formatCurrency(walletData.earnings_breakdown.appointments)}
            </p>
            <p className="text-sm text-green-700 mt-1">
              {walletData.earnings_breakdown.appointments > 0 
                ? `${Math.round((walletData.earnings_breakdown.appointments / walletData.total_earnings) * 100)}% of total earnings`
                : 'No appointments yet'
              }
            </p>
          </div>
        </div>
      </Card>

      {/* Recent Transactions */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
          <Button variant="secondary" size="sm">
            View All
          </Button>
        </div>

        {walletData.transaction_history.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ClockIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-600">
              Your transaction history will appear here once you start earning.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {walletData.transaction_history && walletData.transaction_history.length > 0 ? (
              walletData.transaction_history.map((transaction, index) => {
                console.log('💰 Processing transaction:', transaction);
                return (
                  <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getTransactionColor(transaction.type)}`}>
                        <span className="text-lg">{getTransactionIcon(transaction.type)}</span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 capitalize">
                          {transaction.type ? transaction.type.replace('_', ' ') : 'Unknown'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {transaction.course_title || `Appointment on ${transaction.appointment_date || 'Unknown Date'}`}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(transaction.timestamp)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">
                        +{formatCurrency(transaction.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {transaction.status || 'Unknown'}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No transaction history available</p>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={() => navigate('/professional/availability')}
            variant="secondary"
          >
            Manage Availability
          </Button>
          <Button
            onClick={() => navigate('/professional/courses')}
            variant="secondary"
          >
            Manage Courses
          </Button>
          <Button
            onClick={fetchWalletData}
            variant="secondary"
          >
            Refresh Data
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default ProfessionalEarningsPage;