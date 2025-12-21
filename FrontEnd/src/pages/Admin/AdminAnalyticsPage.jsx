import React, { useState, useEffect } from 'react';
import { 
  ChartBarIcon, 
  UsersIcon, 
  BookOpenIcon, 
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CalendarIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const AdminAnalyticsPage = () => {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/admin/dashboard?timeRange=${timeRange}`);
      const data = await response.json();
      setStats(data.stats || {});
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US').format(num);
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading analytics..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Platform Analytics</h1>
          <p className="text-gray-600">Comprehensive insights into platform performance and user behavior</p>
        </div>

        {/* Time Range Selector */}
        <div className="mb-6">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Time Range:</label>
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="1y">Last Year</option>
            </select>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <nav className="flex space-x-8 border-b border-gray-200">
            {[
              { id: 'overview', label: 'Overview', icon: ChartBarIcon },
              { id: 'users', label: 'User Analytics', icon: UsersIcon },
              { id: 'revenue', label: 'Revenue Analytics', icon: CurrencyDollarIcon },
              { id: 'content', label: 'Content Analytics', icon: BookOpenIcon }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <>
              {/* Key Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Users</p>
                      <p className="text-2xl font-bold text-gray-900">{formatNumber(stats?.totalUsers || 0)}</p>
                    </div>
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <UsersIcon className="w-6 h-6 text-blue-600" />
                    </div>
                  </div>
                                     <div className="mt-4 flex items-center text-sm">
                     <ArrowTrendingUpIcon className="w-4 h-4 text-green-500 mr-1" />
                     <span className="text-green-600">+{stats?.userGrowth || 0}%</span>
                     <span className="text-gray-500 ml-1">from last month</span>
                   </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalRevenue || 0)}</p>
                    </div>
                    <div className="p-2 bg-green-100 rounded-lg">
                      <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                                     <div className="mt-4 flex items-center text-sm">
                     <ArrowTrendingUpIcon className="w-4 h-4 text-green-500 mr-1" />
                     <span className="text-green-600">+{stats?.revenueGrowth || 0}%</span>
                     <span className="text-gray-500 ml-1">from last month</span>
                   </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Total Courses</p>
                      <p className="text-2xl font-bold text-gray-900">{formatNumber(stats?.totalCourses || 0)}</p>
                    </div>
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <BookOpenIcon className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                                     <div className="mt-4 flex items-center text-sm">
                     <ArrowTrendingUpIcon className="w-4 h-4 text-green-500 mr-1" />
                     <span className="text-green-600">+{stats?.courseGrowth || 0}%</span>
                     <span className="text-gray-500 ml-1">from last month</span>
                   </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Active Sessions</p>
                      <p className="text-2xl font-bold text-gray-900">{formatNumber(stats?.activeSessions || 0)}</p>
                    </div>
                    <div className="p-2 bg-yellow-100 rounded-lg">
                      <ClockIcon className="w-6 h-6 text-yellow-600" />
                    </div>
                  </div>
                  <div className="mt-4 flex items-center text-sm">
                    <ArrowTrendingDownIcon className="w-4 h-4 text-red-500 mr-1" />
                    <span className="text-red-600">{stats?.sessionGrowth >= 0 ? '+' : ''}{stats?.sessionGrowth || 0}%</span>
                    <span className="text-gray-500 ml-1">from last month</span>
                  </div>
                </Card>
              </div>
            </>
          )}

          {/* User Analytics Tab */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">User Demographics</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600 mb-2">
                      {stats?.studentPercentage || 0}%
                    </div>
                    <div className="text-sm text-gray-600">Students</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600 mb-2">
                      {stats?.professionalPercentage || 0}%
                    </div>
                    <div className="text-sm text-gray-600">Professionals</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600 mb-2">
                      {stats?.adminPercentage || 0}%
                    </div>
                    <div className="text-sm text-gray-600">Administrators</div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Revenue Analytics Tab */}
          {activeTab === 'revenue' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Breakdown</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Course Sales</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">PDF Courses</span>
                        <span className="font-medium">{formatCurrency(stats?.pdfCourseRevenue || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Video Courses</span>
                        <span className="font-medium">{formatCurrency(stats?.videoCourseRevenue || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Course Revenue</span>
                        <span className="font-medium">{formatCurrency(stats?.totalCourseRevenue || 0)}</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Appointment Bookings</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Completed Sessions</span>
                        <span className="font-medium">{formatCurrency(stats?.appointmentRevenue || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Platform Fee (10%)</span>
                        <span className="font-medium">{formatCurrency(stats?.platformFee || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Appointment Revenue</span>
                        <span className="font-medium">{formatCurrency(stats?.totalAppointmentRevenue || 0)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Revenue Trend</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Current Month</span>
                    <span className="font-medium">{formatCurrency(stats?.monthlyRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Previous Month</span>
                    <span className="font-medium">{formatCurrency(stats?.previousMonthRevenue || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm text-gray-600">Growth</span>
                    <span className={`font-medium ${stats?.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {stats?.revenueGrowth >= 0 ? '+' : ''}{stats?.revenueGrowth || 0}%
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Content Analytics Tab */}
          {activeTab === 'content' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Performance</h3>
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3">Course Types</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">PDF Courses</span>
                        <span className="font-medium">{formatNumber(stats?.pdfCourses || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Video Courses</span>
                        <span className="font-medium">{formatNumber(stats?.videoCourses || 0)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Courses</span>
                        <span className="font-medium">{formatNumber(stats?.totalCourses || 0)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage; 