import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { 
  ArrowLeftIcon,
  BookOpenIcon,
  PlayIcon,
  UserIcon,
  StarIcon,
  AcademicCapIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  ChatBubbleLeftRightIcon,
  CurrencyDollarIcon,
  UsersIcon,
  CalendarIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import { fetchCourseById, clearCurrentCourse } from '../../store/slices/courseSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import VideoPlayer from '../../components/Course/VideoPlayer';
import toast from 'react-hot-toast';

const ProfessionalCourseDetailPage = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { currentCourse, loading, error } = useSelector(state => state.courses);
  const { userData } = useSelector(state => state.auth);

  useEffect(() => {
    if (courseId) {
      dispatch(fetchCourseById(courseId));
    }

    return () => {
      dispatch(clearCurrentCourse());
    };
  }, [dispatch, courseId]);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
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

  if (loading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !currentCourse) {
    return (
      <div className="container mx-auto px-6 py-8">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Course Not Found</h2>
          <p className="text-gray-600 mb-6">The course you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button onClick={() => navigate('/professional/courses')}>
            Back to My Courses
          </Button>
        </Card>
      </div>
    );
  }

  // Check if this is the course author
  const isAuthor = currentCourse.author === userData?.uid;
  
  if (!isAuthor) {
    return (
      <div className="container mx-auto px-6 py-8">
        <Card className="p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">You can only view courses that you have created.</p>
          <Button onClick={() => navigate('/professional/courses')}>
            Back to My Courses
          </Button>
        </Card>
      </div>
    );
  }

  const TypeIcon = getTypeIcon(currentCourse.type);

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Button
            onClick={() => navigate('/professional/courses')}
            variant="outline"
            className="flex items-center space-x-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Back to Courses</span>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{currentCourse.title}</h1>
            <p className="text-gray-600 mt-1">Course Management Dashboard</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button
            onClick={() => navigate(`/professional/courses/${courseId}/edit`)}
            className="flex items-center space-x-2"
          >
            <PencilIcon className="w-4 h-4" />
            <span>Edit Course</span>
          </Button>
        </div>
      </div>

      {/* Course Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          <Card className="p-6 mb-6">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-gray-100 rounded-lg">
                  <TypeIcon className="w-8 h-8 text-gray-600" />
                </div>
                <div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(currentCourse.type)}`}>
                    {currentCourse.type.toUpperCase()}
                  </span>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ml-2 ${getStatusColor(currentCourse.status)}`}>
                    {currentCourse.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Course Thumbnail */}
            {currentCourse?.thumbnail_url && (
              <div className="mb-6">
                <img
                  src={currentCourse.thumbnail_url}
                  alt={currentCourse.title}
                  className="w-full h-48 object-contain rounded-lg bg-gray-100"
                />
              </div>
            )}

            <h2 className="text-2xl font-semibold text-gray-900 mb-4">{currentCourse.title}</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">{currentCourse.description}</p>

            {/* Course Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <CurrencyDollarIcon className="w-6 h-6 text-green-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Price</p>
                <p className="text-lg font-semibold">{formatPrice(currentCourse.price)}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <UsersIcon className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Sales</p>
                <p className="text-lg font-semibold">{currentCourse.sold_count || 0}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Created</p>
                <p className="text-lg font-semibold">{formatDate(currentCourse.createdAt)}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <EyeIcon className="w-6 h-6 text-orange-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Views</p>
                <p className="text-lg font-semibold">{currentCourse.views || 0}</p>
              </div>
            </div>

            {/* Course Content */}
            {currentCourse.type === 'pdf' ? (
              <div className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <DocumentTextIcon className="w-5 h-5 mr-2" />
                    PDF Course Material
                  </h3>
                  <Button
                    onClick={() => window.open(currentCourse.storage_url, '_blank')}
                    variant="outline"
                    className="flex items-center space-x-2"
                  >
                    <EyeIcon className="w-4 h-4" />
                    <span>View PDF</span>
                  </Button>
                </div>
                <p className="text-gray-600 text-sm">
                  Students can download and view this PDF course material. 
                  {currentCourse.chatbotEnabled && ' AI chatbot is available for this course.'}
                </p>
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <PlayIcon className="w-5 h-5 mr-2" />
                  Video Course Material
                </h3>
                <VideoPlayer 
                  src={currentCourse.storage_url}
                  title={currentCourse.title}
                />
              </div>
            )}
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Course Actions */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Actions</h3>
            <div className="space-y-3">
              <Button
                onClick={() => navigate(`/professional/courses/${courseId}/edit`)}
                className="w-full flex items-center justify-center space-x-2"
              >
                <PencilIcon className="w-4 h-4" />
                <span>Edit Course</span>
              </Button>
              
              {currentCourse.type === 'pdf' && currentCourse.chatbotEnabled && (
                <Button
                  onClick={() => navigate(`/courses/${courseId}?testChatbot=true`)}
                  variant="outline"
                  className="w-full flex items-center justify-center space-x-2"
                >
                  <ChatBubbleLeftRightIcon className="w-4 h-4" />
                  <span>Test Chatbot</span>
                </Button>
              )}
              
              <Button
                onClick={() => window.open(currentCourse.storage_url, '_blank')}
                variant="outline"
                className="w-full flex items-center justify-center space-x-2"
              >
                <EyeIcon className="w-4 h-4" />
                <span>Preview Course</span>
              </Button>
            </div>
          </Card>

          {/* Course Info */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Information</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Category:</span>
                <span className="font-medium">{currentCourse.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Type:</span>
                <span className="font-medium">{currentCourse.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status:</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(currentCourse.status)}`}>
                  {currentCourse.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Created:</span>
                <span className="font-medium">{formatDate(currentCourse.createdAt)}</span>
              </div>
              {currentCourse.updatedAt && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Updated:</span>
                  <span className="font-medium">{formatDate(currentCourse.updatedAt)}</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalCourseDetailPage;
