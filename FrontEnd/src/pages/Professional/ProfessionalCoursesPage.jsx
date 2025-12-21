import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusIcon, 
  EyeIcon, 
  PencilIcon, 
  TrashIcon,
  BookOpenIcon,
  PlayIcon,
  CurrencyDollarIcon,
  UsersIcon,
  CalendarIcon,
  FunnelIcon,
  XMarkIcon,
  CheckIcon,
  ClockIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { fetchProfessionalCourses, fetchProfessionalCourseStats, deleteCourse } from '../../store/slices/courseSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';

const ProfessionalCoursesPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const { professionalCourses, courseStats, loading, error } = useSelector((state) => state.courses);
  
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [filters, setFilters] = useState({
    type: 'all', // 'all', 'pdf', 'video'
    status: 'all', // 'all', 'approved', 'pending', 'rejected'
    search: ''
  });

  useEffect(() => {
    if (userData?.uid) {
      dispatch(fetchProfessionalCourses(userData.uid));
      dispatch(fetchProfessionalCourseStats(userData.uid));
    }
  }, [dispatch, userData?.uid]);

  const handleDeleteCourse = async () => {
    if (!selectedCourse) return;
    
    try {
      await dispatch(deleteCourse(selectedCourse.id)).unwrap();
      toast.success('Course deleted successfully');
      setShowDeleteModal(false);
      setSelectedCourse(null);
      // Refresh the courses list
      dispatch(fetchProfessionalCourses(userData.uid));
    } catch (error) {
      toast.error('Failed to delete course');
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const getTypeIcon = (type) => {
    return type === 'pdf' ? BookOpenIcon : PlayIcon;
  };

  const getTypeColor = (type) => {
    return type === 'pdf' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Filter courses based on current filters
  const filteredCourses = professionalCourses?.filter(course => {
    const matchesType = filters.type === 'all' || course.type === filters.type;
    const matchesStatus = filters.status === 'all' || course.status === filters.status;
    const matchesSearch = filters.search === '' || 
      course.title.toLowerCase().includes(filters.search.toLowerCase()) ||
      course.description.toLowerCase().includes(filters.search.toLowerCase());
    
    return matchesType && matchesStatus && matchesSearch;
  }) || [];

  const clearFilters = () => {
    setFilters({
      type: 'all',
      status: 'all',
      search: ''
    });
  };

  const hasActiveFilters = filters.type !== 'all' || filters.status !== 'all' || filters.search !== '';

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Courses</h1>
          <p className="text-gray-600 mt-1">Manage your uploaded courses ({filteredCourses.length} of {professionalCourses?.length || 0})</p>
        </div>
        <Link to="/professional/upload-course">
          <Button className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg">
            <PlusIcon className="w-5 h-5" />
            <span>Upload Course</span>
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card className="p-6 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-col sm:flex-row gap-4 flex-1">
            {/* Search */}
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search courses..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Type Filter */}
            <div className="flex gap-2">
              <select
                value={filters.type}
                onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                <option value="pdf">PDF Courses</option>
                <option value="video">Video Courses</option>
              </select>

              {/* Status Filter */}
              <select
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-4 h-4" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {filters.type !== 'all' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Type: {filters.type.toUpperCase()}
              </span>
            )}
            {filters.status !== 'all' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Status: {filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}
              </span>
            )}
            {filters.search && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                Search: "{filters.search}"
              </span>
            )}
          </div>
        )}
      </Card>

      {/* Statistics Cards */}
      {courseStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpenIcon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Courses</p>
                <p className="text-2xl font-bold text-gray-900">{courseStats.totalCourses}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckIcon className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-gray-900">{courseStats.approvedCourses}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <UsersIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900">{courseStats.totalSales}</p>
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
                <p className="text-2xl font-bold text-gray-900">${courseStats.totalRevenue?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Course Type Breakdown */}
      {courseStats && (courseStats.pdfCourses > 0 || courseStats.videoCourses > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <DocumentTextIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">PDF Courses</p>
                  <p className="text-2xl font-bold text-gray-900">{courseStats.pdfCourses}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Avg. Price</p>
                <p className="text-lg font-semibold">${courseStats.averagePrice?.toFixed(2) || '0.00'}</p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <PlayIcon className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Video Courses</p>
                  <p className="text-2xl font-bold text-gray-900">{courseStats.videoCourses}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Total Views</p>
                <p className="text-lg font-semibold">{courseStats.totalViews}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Courses List */}
      {professionalCourses && professionalCourses.length > 0 ? (
        filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
            const TypeIcon = getTypeIcon(course.type);
            return (
              <Card key={course.id} className="p-6 hover:shadow-lg transition-shadow">
                {/* Course Thumbnail */}
                {course.thumbnail_url && (
                  <div className="mb-4">
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="w-full h-32 object-contain rounded-lg bg-gray-100"
                    />
                  </div>
                )}

                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-gray-100 rounded-lg">
                      <TypeIcon className="w-6 h-6 text-gray-600" />
                    </div>
                    <div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(course.type)}`}>
                        {course.type.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(course.status)}`}>
                    {course.status}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                  {course.title}
                </h3>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                  {course.description}
                </p>

                <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center">
                      <CurrencyDollarIcon className="w-4 h-4 mr-1" />
                      {formatPrice(course.price)}
                    </span>
                    <span className="flex items-center">
                      <UsersIcon className="w-4 h-4 mr-1" />
                      {course.sold_count || 0} sales
                    </span>
                  </div>
                  <span className="flex items-center">
                    <CalendarIcon className="w-4 h-4 mr-1" />
                    {formatDate(course.createdAt)}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigate(`/professional/courses/${course.id}`)}
                    className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors flex items-center justify-center space-x-1"
                  >
                    <EyeIcon className="w-4 h-4" />
                    <span>View</span>
                  </button>
                  
                  <button
                    onClick={() => navigate(`/professional/courses/${course.id}/edit`)}
                    className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1"
                  >
                    <PencilIcon className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      setSelectedCourse(course);
                      setShowDeleteModal(true);
                    }}
                    className="bg-red-600 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors flex items-center justify-center"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <FunnelIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No courses match your filters</h3>
            <p className="text-gray-600 mb-6">Try adjusting your search criteria or clear the filters to see all courses.</p>
            <Button onClick={clearFilters} className="flex items-center space-x-2 mx-auto">
              <XMarkIcon className="w-5 h-5" />
              <span>Clear Filters</span>
            </Button>
          </Card>
        )
      ) : (
        <Card className="p-12 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <PlusIcon className="w-10 h-10 text-blue-600" />
          </div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No courses yet</h3>
          <p className="text-gray-600 mb-8 max-w-md mx-auto">
            Start by uploading your first course to share your expertise with students. You can create both PDF and video courses.
          </p>
          <Link to="/professional/upload-course">
            <Button className="flex items-center space-x-2 mx-auto bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg px-8 py-3 text-lg">
              <PlusIcon className="w-6 h-6" />
              <span>Upload Your First Course</span>
            </Button>
          </Link>
        </Card>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <div className="p-2 bg-red-100 rounded-lg">
                <TrashIcon className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900">Delete Course</h3>
                <p className="text-sm text-gray-600">This action cannot be undone.</p>
              </div>
            </div>
            
            <p className="text-gray-700 mb-6">
              Are you sure you want to delete "<strong>{selectedCourse?.title}</strong>"? 
              This will permanently remove the course and all associated data.
            </p>
            
            <div className="flex items-center justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCourse}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button for Upload Course */}
      <Link to="/professional/upload-course">
        <button className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center z-40 group">
          <PlusIcon className="w-6 h-6 group-hover:scale-110 transition-transform" />
          <span className="absolute right-16 bg-gray-900 text-white px-3 py-1 rounded-lg text-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            Upload Course
          </span>
        </button>
      </Link>
    </div>
  );
};

export default ProfessionalCoursesPage; 