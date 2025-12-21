import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CurrencyDollarIcon, 
  ChartBarIcon,
  CalendarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  UsersIcon,
  DocumentTextIcon,
  CreditCardIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { adminService } from '../../services/adminService';
import toast from 'react-hot-toast';

const PlatformRevenuePage = () => {
  const navigate = useNavigate();
  const [revenueData, setRevenueData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('current');

  useEffect(() => {
    fetchRevenueData();
  }, []);

  const fetchRevenueData = async () => {
    try {
      setLoading(true);
      const response = await adminService.getPlatformRevenue();
      setRevenueData(response.data);
    } catch (error) {
      console.error('Failed to fetch revenue data:', error);
      setError('Failed to load revenue data');
      toast.error('Failed to load revenue data');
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
    return new Date(timestamp.toDate()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getTransactionIcon = (type) => {
    switch (type) {
      case 'course_purchase':
        return '📚';
      case 'appointment':
        return '📅';
      default:
        return '💰';
    }
  };

  const getTransactionColor = (type) => {
    switch (type) {
      case 'course_purchase':
        return 'text-blue-600 bg-blue-100';
      case 'appointment':
        return 'text-green-600 bg-green-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getMonthlyRevenueData = () => {
    if (!revenueData?.monthly_data) return [];
    
    return Object.entries(revenueData.monthly_data)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6) // Last 6 months
      .map(([month, data]) => ({
        month,
        total: data.total,
        course: data.course,
        appointment: data.appointment
      }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading revenue data..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{error}</p>
        <Button onClick={fetchRevenueData}>
          Try Again
        </Button>
      </div>
    );
  }

  if (!revenueData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">No revenue data available</p>
      </div>
    );
  }

  const monthlyData = getMonthlyRevenueData();

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Platform Revenue Dashboard</h1>
        <p className="text-primary-100">
          Total payments received from all transactions
        </p>
      </div>

      {/* Revenue Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Payments */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Payments</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(revenueData.total_payments)}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CreditCardIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        {/* Current Month */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">This Month</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(revenueData.current_month_payments)}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <CalendarIcon className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        {/* Total Transactions */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Transactions</p>
              <p className="text-3xl font-bold text-gray-900">
                {revenueData.total_transactions}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <ChartBarIcon className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        {/* Average per Transaction */}
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg per Transaction</p>
              <p className="text-3xl font-bold text-gray-900">
                {formatCurrency(
                  revenueData.total_transactions > 0 
                    ? revenueData.total_payments / revenueData.total_transactions 
                    : 0
                )}
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <ArrowTrendingUpIcon className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Type */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Revenue by Type</h2>
          <div className="space-y-4">
            {/* Course Revenue */}
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">📚</span>
                </div>
                <div>
                  <p className="font-medium text-blue-900">Course Sales</p>
                  <p className="text-sm text-blue-700">Total payments from course purchases</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(revenueData.payment_breakdown.course_payments)}
                </p>
                <p className="text-sm text-blue-700">
                  {revenueData.total_payments > 0 
                    ? `${Math.round((revenueData.payment_breakdown.course_payments / revenueData.total_payments) * 100)}%`
                    : '0%'
                  }
                </p>
              </div>
            </div>

            {/* Appointment Revenue */}
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">📅</span>
                </div>
                <div>
                  <p className="font-medium text-green-900">Appointments</p>
                  <p className="text-sm text-green-700">Total payments from appointments</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(revenueData.payment_breakdown.appointment_payments)}
                </p>
                <p className="text-sm text-green-700">
                  {revenueData.total_payments > 0 
                    ? `${Math.round((revenueData.payment_breakdown.appointment_payments / revenueData.total_payments) * 100)}%`
                    : '0%'
                  }
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* Commission Breakdown */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Commission Breakdown</h2>
          <div className="space-y-4">
            {/* Total Commission */}
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">💰</span>
                </div>
                <div>
                  <p className="font-medium text-yellow-900">Total Commission</p>
                  <p className="text-sm text-yellow-700">10% of all payments</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-yellow-600">
                  {formatCurrency(revenueData.commission_breakdown.total_commission)}
                </p>
                <p className="text-sm text-yellow-700">
                  {revenueData.total_payments > 0 
                    ? `${Math.round((revenueData.commission_breakdown.total_commission / revenueData.total_payments) * 100)}%`
                    : '0%'
                  }
                </p>
              </div>
            </div>

            {/* Course Commission */}
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">📚</span>
                </div>
                <div>
                  <p className="font-medium text-blue-900">Course Commission</p>
                  <p className="text-sm text-blue-700">10% of course sales</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(revenueData.commission_breakdown.course_commission)}
                </p>
              </div>
            </div>

            {/* Appointment Commission */}
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-lg">📅</span>
                </div>
                <div>
                  <p className="font-medium text-green-900">Appointment Commission</p>
                  <p className="text-sm text-green-700">10% of appointment payments</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(revenueData.commission_breakdown.appointment_commission)}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Monthly Trend */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Monthly Revenue Trend</h2>
        <div className="space-y-3">
          {monthlyData.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No monthly data available</p>
          ) : (
            monthlyData.map((monthData, index) => (
              <div key={monthData.month} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">
                    {new Date(monthData.month + '-01').toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long' 
                    })}
                  </p>
                  <div className="flex space-x-4 text-sm text-gray-600">
                    <span>Course: {formatCurrency(monthData.course)}</span>
                    <span>Appointment: {formatCurrency(monthData.appointment)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">
                    {formatCurrency(monthData.total)}
                  </p>
                </div>
              </div>
            ))
          )}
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

        {revenueData.recent_transactions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <DocumentTextIcon className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions yet</h3>
            <p className="text-gray-600">
              Transaction history will appear here once payments are processed.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {revenueData.recent_transactions.map((transaction, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getTransactionColor(transaction.type)}`}>
                    <span className="text-lg">{getTransactionIcon(transaction.type)}</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 capitalize">
                      {transaction.type.replace('_', ' ')}
                    </p>
                    <p className="text-sm text-gray-600">
                      {transaction.course_title || `Appointment on ${transaction.appointment_date}`}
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
                    Total Payment
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Actions */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={() => navigate('/admin/wallet')}
            variant="secondary"
          >
            View Admin Wallet
          </Button>
          <Button
            onClick={() => navigate('/admin/professionals')}
            variant="secondary"
          >
            Manage Professionals
          </Button>
          <Button
            onClick={fetchRevenueData}
            variant="secondary"
          >
            Refresh Data
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default PlatformRevenuePage;
