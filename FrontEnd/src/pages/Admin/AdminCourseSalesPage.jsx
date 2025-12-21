import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { 
  ChartBarIcon,
  CurrencyDollarIcon,
  ShoppingCartIcon,
  CalendarIcon,
  FunnelIcon,
  UsersIcon,
  BuildingOfficeIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';
import { fetchAllCourseSales, fetchCourseSalesStats } from '../../store/slices/salesSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

const AdminCourseSalesPage = () => {
  const dispatch = useDispatch();
  const { allSales, stats, loading, error } = useSelector(state => state.sales);
  const [timeRange, setTimeRange] = useState('all');
  const [selectedCourse, setSelectedCourse] = useState(null);

  useEffect(() => {
    dispatch(fetchAllCourseSales({ timeRange }));
    dispatch(fetchCourseSalesStats(timeRange));
  }, [dispatch, timeRange]);

  const timeRangeOptions = [
    { id: 'all', name: 'All Time', icon: CalendarIcon },
    { id: 'today', name: 'Today', icon: CalendarIcon },
    { id: 'week', name: 'This Week', icon: CalendarIcon },
    { id: 'month', name: 'This Month', icon: CalendarIcon },
    { id: 'year', name: 'This Year', icon: CalendarIcon }
  ];

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp.toDate()).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading.allSales || loading.stats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error.allSales || error.stats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center">
          <div className="text-red-500 mb-4">
            <ChartBarIcon className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Sales Data</h2>
          <p className="text-gray-600 mb-6">{error.allSales || error.stats}</p>
          <Button onClick={() => {
            dispatch(fetchAllCourseSales({ timeRange }));
            dispatch(fetchCourseSalesStats(timeRange));
          }}>
            Try Again
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Course Sales Analytics</h1>
          <p className="text-gray-600">
            Monitor all course sales across the platform
          </p>
        </div>

        {/* Time Range Filter */}
        <Card className="p-6 mb-8">
          <div className="flex items-center gap-4 mb-4">
            <FunnelIcon className="w-5 h-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">Filter by time range:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {timeRangeOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => setTimeRange(option.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
                  timeRange === option.id
                    ? 'bg-primary-500 text-white border-primary-500'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <option.icon className="w-4 h-4" />
                {option.name}
              </button>
            ))}
          </div>
        </Card>

        {/* Platform Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Courses</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalCourses}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <ChartBarIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Professionals</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalProfessionals}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <UsersIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(stats.totalRevenue)}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <CurrencyDollarIcon className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Platform Fee</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(stats.totalPlatformFee)}
                </p>
              </div>
              <div className="p-3 bg-orange-100 rounded-lg">
                <BuildingOfficeIcon className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Sales Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  {allSales.summary.totalSales}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <ShoppingCartIcon className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Courses with Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  {allSales.summary.totalCourses}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <ChartBarIcon className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Recent Sales (30 days)</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.recentSales}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <ArrowTrendingUpIcon className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>
        </div>

        {/* Course Sales List */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Course Sales Breakdown</h2>
          
          {allSales.courses.length === 0 ? (
            <div className="text-center py-12">
              <ChartBarIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Sales Data</h3>
              <p className="text-gray-600">
                {timeRange === 'all' 
                  ? 'No course sales have been made yet.'
                  : `No sales found for ${timeRangeOptions.find(opt => opt.id === timeRange)?.name.toLowerCase()}.`
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {allSales.courses.map((course) => (
                <div
                  key={course.courseId}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setSelectedCourse(selectedCourse === course.courseId ? null : course.courseId)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">
                        {course.courseTitle}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>By: {course.professionalName}</span>
                        <span>Price: {formatPrice(course.coursePrice)}</span>
                        <span>Sales: {course.totalSales}</span>
                        <span>Revenue: {formatPrice(course.totalRevenue)}</span>
                        <span>Platform Fee: {formatPrice(course.totalPlatformFee)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-gray-600">
                        {course.totalSales} sold
                      </span>
                    </div>
                  </div>

                  {/* Expanded Sales Details */}
                  {selectedCourse === course.courseId && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <h4 className="text-sm font-medium text-gray-900 mb-3">Recent Sales</h4>
                      {course.sales.length === 0 ? (
                        <p className="text-sm text-gray-500">No sales in this time period</p>
                      ) : (
                        <div className="space-y-2">
                          {course.sales.slice(0, 5).map((sale, index) => (
                            <div key={index} className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded">
                              <span className="text-gray-600">
                                Sale #{index + 1}
                              </span>
                              <span className="font-medium text-green-600">
                                {formatPrice(sale.amount)}
                              </span>
                              <span className="text-gray-500">
                                Platform: {formatPrice(sale.platformFee)}
                              </span>
                              <span className="text-gray-500">
                                {formatDate(sale.timestamp)}
                              </span>
                            </div>
                          ))}
                          {course.sales.length > 5 && (
                            <p className="text-xs text-gray-500 text-center">
                              ... and {course.sales.length - 5} more sales
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AdminCourseSalesPage;
