import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { 
  UsersIcon, 
  BookOpenIcon, 
  CurrencyDollarIcon, 
  ShieldCheckIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { adminService } from '../../services/adminService';
import Card from '../../components/ui/Card';
import LoadingSpinner from '../../components/ui/LoadingSpinner';


const AdminDashboardPage = () => {
  const { userData } = useSelector((state) => state.auth);
  
  // Simplified state management
  const [stats, setStats] = useState({});
  const [adminWallet, setAdminWallet] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simplified - fetch data directly without Redux
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [statsRes, walletRes, platformRevenueRes] = await Promise.all([
        fetch('http://localhost:5000/api/admin/dashboard').then(res => res.json()),
        adminService.getAdminWallet(),
        adminService.getPlatformRevenue()
      ]);
      
      // Set data directly
      setStats(statsRes.stats || {});
      setAdminWallet(walletRes.data || {});
      
      // Update stats with correct revenue data
      if (platformRevenueRes.data) {
        setStats(prevStats => ({
          ...prevStats,
          totalRevenue: platformRevenueRes.data.total_payments || 0,
          monthlyRevenue: platformRevenueRes.data.current_month_revenue || 0,
          courseSales: platformRevenueRes.data.course_payments || 0,
          activeSubscriptions: platformRevenueRes.data.appointment_payments || 0
        }));
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get pending verifications from the verification endpoint
  const [pendingVerifications, setPendingVerifications] = useState([]);
  
  useEffect(() => {
    fetchPendingVerifications();
  }, []);

  const fetchPendingVerifications = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/admin/verification').then(res => res.json());
      setPendingVerifications(res.verificationQueue || []);
    } catch (error) {
      console.error('Error fetching pending verifications:', error);
    }
  };
  // Course moderation removed - courses are auto-approved for verified professionals
  const totalRevenue = stats?.totalRevenue || 0;
  const monthlyRevenue = stats?.monthlyRevenue || 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {userData?.firstName || 'Admin'}!
        </h1>
        <p className="text-primary-100">
          Monitor platform activity and manage system operations
        </p>
      </div>

      {/* Platform Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <UsersIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalUsers || 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <CurrencyDollarIcon className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">${totalRevenue.toFixed(2)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BookOpenIcon className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Courses</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalCourses || 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-orange-100 rounded-lg">
              <ShieldCheckIcon className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Actions</p>
              <p className="text-2xl font-bold text-gray-900">
                {pendingVerifications.length}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Admin Wallet Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <CurrencyDollarIcon className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Admin Commission</p>
              <p className="text-2xl font-bold text-gray-900">
                ${adminWallet?.total_commission?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <BookOpenIcon className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Course Commission</p>
              <p className="text-2xl font-bold text-gray-900">
                ${adminWallet?.commission_breakdown?.course_commission?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center">
            <div className="p-2 bg-pink-100 rounded-lg">
              <ChartBarIcon className="w-6 h-6 text-pink-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-2xl font-bold text-gray-900">
                ${adminWallet?.current_month_commission?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Overview */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Revenue Overview</h2>
            <Link 
              to="/admin/revenue" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View details
            </Link>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">This Month</p>
                <p className="text-2xl font-bold text-green-600">${monthlyRevenue.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Platform Fee</p>
                <p className="text-lg font-semibold text-gray-900">15%</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600">Active Subscriptions</p>
                <p className="text-xl font-bold text-blue-600">{stats?.activeSubscriptions || 0}</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600">Course Sales</p>
                <p className="text-xl font-bold text-green-600">{stats?.courseSales || 0}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Pending Actions */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Pending Actions</h2>
            <Link 
              to="/admin/verification" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              View all
            </Link>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
              <div className="flex items-center">
                <ExclamationTriangleIcon className="w-5 h-5 text-yellow-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Professional Verifications</p>
                  <p className="text-sm text-gray-600">Awaiting approval</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-yellow-600">{pendingVerifications.length}</p>
                <Link 
                  to="/admin/verification" 
                  className="text-sm text-primary-600 hover:text-primary-700"
                >
                  Review
                </Link>
              </div>
            </div>
            
            {/* Course moderation removed - courses are auto-approved for verified professionals */}
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          <Link 
            to="/admin/analytics" 
            className="text-primary-600 hover:text-primary-700 text-sm font-medium"
          >
            View analytics
          </Link>
        </div>
        
        <div className="space-y-4">
          {stats?.recentActivity?.length === 0 ? (
            <div className="text-center py-8">
              <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No recent activity</h3>
              <p className="mt-1 text-sm text-gray-500">
                Activity will appear here as users interact with the platform.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {(stats?.recentActivity || []).slice(0, 5).map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                      {activity.type === 'user' && <UsersIcon className="w-4 h-4 text-primary-600" />}
                      {activity.type === 'course' && <BookOpenIcon className="w-4 h-4 text-primary-600" />}
                      {activity.type === 'payment' && <CurrencyDollarIcon className="w-4 h-4 text-primary-600" />}
                      {activity.type === 'professional_verification' && <ShieldCheckIcon className="w-4 h-4 text-primary-600" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{activity.description}</p>
                      {activity.type === 'professional_verification' && activity.details && (
                        <p className="text-xs text-gray-500 mt-1">
                          Admin: {activity.details.admin_id} • Notes: {activity.details.notes || 'None'}
                        </p>
                      )}
                      <p className="text-sm text-gray-600">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                    activity.status === 'completed' ? 'bg-green-100 text-green-800' :
                    activity.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {activity.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Quick Actions */}
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/admin/users"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <UsersIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">Manage Users</h3>
              <p className="text-sm text-gray-600">View and manage all users</p>
            </div>
          </Link>

          <Link
            to="/admin/verification"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ShieldCheckIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">Verify Professionals</h3>
              <p className="text-sm text-gray-600">Review verification requests</p>
            </div>
          </Link>

          {/* Course moderation removed - courses are auto-approved for verified professionals */}

          <Link
            to="/admin/analytics"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ChartBarIcon className="w-6 h-6 text-primary-600 mr-3" />
            <div>
              <h3 className="font-medium text-gray-900">View Analytics</h3>
              <p className="text-sm text-gray-600">Platform performance data</p>
            </div>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboardPage; 