import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpenIcon, 
  PlayIcon, 
  EyeIcon,
  ChatBubbleLeftRightIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';
import api from '../../config/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useSelector } from 'react-redux';

const BoughtCoursesPage = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  useEffect(() => {
    fetchPurchasedCourses();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, searchTerm, filterType, filterCategory]);

  const fetchPurchasedCourses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/courses/purchased/${userData?.uid}`);
      setCourses(response.data.courses || []);
    } catch (err) {
      setError('Failed to load purchased courses.');
      console.error('Fetch courses error:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterCourses = () => {
    let filtered = courses;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.authorName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter(course => course.type === filterType);
    }

    // Category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(course => course.category === filterCategory);
    }

    setFilteredCourses(filtered);
  };

  const handleViewCourse = (courseId) => {
    navigate(`/courses/${courseId}?tab=viewer`);
  };

  const handleChatbotAccess = (courseId) => {
    navigate(`/courses/${courseId}?tab=chatbot`);
  };

  const getTypeIcon = (type) => {
    return type === 'pdf' ? BookOpenIcon : PlayIcon;
  };

  const getTypeDisplayName = (type) => {
    return type.toUpperCase();
  };

  const getTypeColor = (type) => {
    return type === 'pdf' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800';
  };

  const getCategoryDisplayName = (category) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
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
        <Card className="p-8 text-center">
          <div className="text-red-500 mb-4">
            <BookOpenIcon className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Courses</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={fetchPurchasedCourses}>Try Again</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              onClick={() => navigate('/student/dashboard')}
              className="flex items-center gap-2"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Purchased Courses</h1>
          <p className="text-gray-600">
            Access all your purchased courses and learning materials
          </p>
        </div>

        {/* Search and Filters */}
        <Card className="p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search courses..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-5 h-5 text-gray-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Types</option>
                <option value="pdf">PDF</option>
                <option value="video">Video</option>
              </select>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Categories</option>
                <option value="psychology">Psychology</option>
                <option value="psychiatry">Psychiatry</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-gray-600">
            Showing {filteredCourses.length} of {courses.length} purchased courses
          </p>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const TypeIcon = getTypeIcon(course.type);
              return (
                <Card key={course.id} className="p-6 hover:shadow-lg transition-shadow">
                  {/* Course Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(course.type)}`}>
                        {getTypeDisplayName(course.type)}
                      </div>
                      <div className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        {getCategoryDisplayName(course.category)}
                      </div>
                    </div>
                    {course.chatbot_index && course.type === 'pdf' && (
                      <div className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                        AI Assistant
                      </div>
                    )}
                  </div>

                  {/* Course Info */}
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-3">
                      {course.description}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <span>By {course.authorName}</span>
                      <span className="font-semibold text-green-600">
                        {formatPrice(course.price)}
                      </span>
                    </div>
                  </div>

                  {/* Purchase Date */}
                  <div className="mb-4 text-xs text-gray-500">
                    <ClockIcon className="w-4 h-4 inline mr-1" />
                    Purchased on {formatDate(course.createdAt)}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleViewCourse(course.id)}
                      className="flex-1 flex items-center justify-center gap-2"
                    >
                      <EyeIcon className="w-4 h-4" />
                      View Course
                    </Button>
                    {course.type === 'pdf' && course.chatbot_index && (
                      <Button
                        variant="outline"
                        onClick={() => handleChatbotAccess(course.id)}
                        className="flex items-center justify-center gap-2"
                      >
                        <ChatBubbleLeftRightIcon className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  {/* Course Status */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-2 text-sm">
                      <CheckCircleIcon className="w-4 h-4 text-green-500" />
                      <span className="text-green-600 font-medium">Full Access</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <div className="text-gray-400 mb-4">
              <BookOpenIcon className="w-16 h-16 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {searchTerm || filterType !== 'all' || filterCategory !== 'all' 
                ? 'No courses match your filters' 
                : 'No courses purchased yet'
              }
            </h3>
            <p className="text-gray-600 mb-6">
              {searchTerm || filterType !== 'all' || filterCategory !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Start your learning journey by exploring our course catalog'
              }
            </p>
            <Button onClick={() => navigate('/courses')} size="lg">
              Browse Courses
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BoughtCoursesPage;