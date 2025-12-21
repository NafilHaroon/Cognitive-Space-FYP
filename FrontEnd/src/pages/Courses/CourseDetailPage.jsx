import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useSidebar } from '../../contexts/SidebarContext';
import { 
  ArrowLeftIcon,
  BookOpenIcon,
  PlayIcon,
  UserIcon,
  AcademicCapIcon,
  EyeIcon,
  LockClosedIcon,
  CheckIcon,
  XMarkIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { fetchCourseById, fetchCoursePreview, clearCurrentCourse, clearCurrentPreview } from '../../store/slices/courseSlice';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import VideoPlayer from '../../components/Course/VideoPlayer';
import EnhancedCourseChatbot from '../../components/Chatbot/EnhancedCourseChatbot';
import PurchasedCourseViewer from '../../components/Course/PurchasedCourseViewer';
import toast from 'react-hot-toast';
import api from '../../services/api';

const CourseDetailPage = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { currentCourse, currentPreview, loading, error } = useSelector(state => state.courses);
  const { userData, isAuthenticated } = useSelector(state => state.auth);
  const { isMinimized } = useSidebar();
  
  const [showPreview, setShowPreview] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [showChatbot, setShowChatbot] = useState(false);
  const [autoLoadPreview, setAutoLoadPreview] = useState(true);

  // Check for testChatbot query parameter
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const testChatbot = urlParams.get('testChatbot');
    
    if (testChatbot === 'true') {
      setShowChatbot(true);
    }
  }, [location.search]);

  useEffect(() => {
    if (courseId) {
      dispatch(fetchCourseById(courseId));
    }

    return () => {
      dispatch(clearCurrentCourse());
      dispatch(clearCurrentPreview());
    };
  }, [dispatch, courseId]);

  // Auto-load preview when course is loaded
  useEffect(() => {
    if (currentCourse && autoLoadPreview && !currentPreview && currentCourse.accessLevel !== 'full') {
      handlePreviewClick();
    }
  }, [currentCourse, autoLoadPreview, currentPreview]);

  const handlePreviewClick = async () => {
    if (!currentCourse) return;
    
    setPreviewLoading(true);
    try {
      await dispatch(fetchCoursePreview(courseId)).unwrap();
      setShowPreview(true);
    } catch (error) {
      toast.error('Failed to load preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handlePurchase = async () => {
    try {
      console.log('🛒 Starting purchase for course:', courseId);
      console.log('🔍 Current auth state:', { 
        isAuthenticated,
        userData,
        token: localStorage.getItem('cognitivespace_auth_token') ? 'Present' : 'Missing'
      });
      
      const response = await api.post('/payments/course-checkout', { courseId });
      console.log('✅ Purchase response:', response.data);
      
      if (response.data && response.data.url) {
        console.log('🔄 Redirecting to Stripe checkout:', response.data.url);
        // Redirect to Stripe checkout
        window.location.href = response.data.url;
      } else {
        console.error('❌ No checkout URL in response:', response.data);
        toast.error('Failed to get checkout URL. Please try again.');
      }
    } catch (error) {
      console.error('❌ Purchase error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      console.error('❌ Error message:', error.message);
      
      // Check if this is an authentication error
      if (error.response?.status === 401) {
        console.error('🚨 Authentication error detected - token may be invalid');
        toast.error('Authentication failed. Please log in again.');
        // Don't redirect here, let the auth system handle it
        return;
      }
      
      if (error.response?.status === 400) {
        toast.error(error.response.data.error || 'Invalid request. Please try again.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. Please check your account status.');
      } else if (error.response?.status === 404) {
        toast.error('Course not found. Please refresh and try again.');
      } else {
        toast.error('Failed to initiate purchase. Please try again.');
      }
    }
  };

  const handleBack = () => {
    navigate('/courses');
  };

  const getCategoryDisplayName = (category) => {
    return category.charAt(0).toUpperCase() + category.slice(1);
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

  const formatPrice = (price) => {
    return `$${price.toFixed(2)}`;
  };

  const renderPreview = () => {
    if (!currentPreview) return null;

    const { type, storage_url, accessLevel, accessType, title } = currentPreview;

    if (type === 'pdf') {
      return (
        <div className="w-full h-96 border border-gray-300 rounded-lg overflow-hidden relative">
          <iframe
            src={`${storage_url}#toolbar=0&navpanes=0&scrollbar=0&view=FitH&page=1&zoom=75`}
            className="w-full h-full"
            title="PDF Preview"
            style={{ border: 'none' }}
          />
          {accessLevel === 'preview' && (
            <>
              {/* Overlay to block content beyond first 2 pages */}
              <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-transparent to-white/20 pointer-events-none"></div>
              <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-white/80 to-transparent pointer-events-none"></div>
              
              {/* Purchase overlay */}
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                <div className="bg-white/95 backdrop-blur-sm p-6 rounded-lg text-center max-w-sm mx-4 shadow-lg">
                  <LockClosedIcon className="w-8 h-8 text-gray-600 mx-auto mb-3" />
                  <p className="text-sm font-medium text-gray-800 mb-2">Preview: First 2 pages only</p>
                  <p className="text-xs text-gray-600 mb-4">Purchase to view full content</p>
                  <Button
                    onClick={handlePurchase}
                    size="sm"
                    className="w-full"
                  >
                    Purchase Course
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    if (type === 'video') {
      return (
        <VideoPlayer
          src={storage_url}
          title={title || 'Video Course'}
          isPreview={accessLevel === 'preview'}
          previewDuration={30}
          onPreviewEnd={() => {
            toast.info('Preview ended. Purchase to watch the full video.');
          }}
          className="w-full h-96"
        />
      );
    }

    return null;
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
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Course not found'}</p>
          <Button onClick={handleBack}>
            Back to Courses
          </Button>
        </div>
      </div>
    );
  }

  const { 
    title, 
    description, 
    price, 
    type, 
    category, 
    authorName, 
    accessLevel,
    accessType,
    createdAt,
    chatbot_index 
  } = currentCourse;

  // If it's a purchased PDF course, show the special viewer layout
  if (accessLevel === 'full' && type === 'pdf') {
    return (
      <div className="h-screen flex flex-col">
        {/* Back Button */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            Back to Courses
          </Button>
        </div>

        {/* Full Height Course Viewer */}
        <div className="flex-1 overflow-hidden">
          <PurchasedCourseViewer
            course={currentCourse}
            hasAccess={accessLevel === 'full'}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Back Button */}
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={handleBack}
          className="flex items-center gap-2"
        >
          <ArrowLeftIcon className="w-4 h-4" />
          Back to Courses
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2">
          {/* Course Header */}
          <div className="mb-6">
            {/* Course Thumbnail */}
            {currentCourse?.thumbnail_url && (
              <div className="mb-4">
                <img
                  src={currentCourse.thumbnail_url}
                  alt={title}
                  className="w-full h-48 object-contain rounded-lg bg-gray-100"
                />
              </div>
            )}

            <div className="flex items-center gap-2 mb-3">
              <div className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(type)}`}>
                {getTypeDisplayName(type)}
              </div>
              <div className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                {getCategoryDisplayName(category)}
              </div>
              {accessLevel === 'full' && (
                <div className={`px-2 py-1 rounded text-xs font-medium flex items-center gap-1 ${
                  accessType === 'author' 
                    ? 'bg-blue-100 text-blue-800' 
                    : 'bg-green-100 text-green-800'
                }`}>
                  <CheckIcon className="w-3 h-3" />
                  {accessType === 'author' ? 'Your Course' : 'Purchased'}
                </div>
              )}
            </div>
            
            <h1 className="text-3xl font-bold text-gray-900 mb-3">{title}</h1>
            
            <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
              <div className="flex items-center gap-1">
                <UserIcon className="w-4 h-4" />
                <span>By {authorName}</span>
              </div>
              <div>
                Created {(() => {
                  const formatDate = (dateInput) => {
                    if (!dateInput) return 'N/A';
                    
                    let date;
                    
                    // Handle Firebase timestamp objects
                    if (dateInput._seconds) {
                      date = new Date(dateInput._seconds * 1000);
                    } else if (typeof dateInput === 'string') {
                      date = new Date(dateInput);
                    } else if (dateInput instanceof Date) {
                      date = dateInput;
                    } else {
                      return 'N/A';
                    }
                    
                    // Check if date is valid
                    if (isNaN(date.getTime())) {
                      return 'N/A';
                    }
                    
                    return date.toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    });
                  };
                  
                  return formatDate(createdAt);
                })()}
              </div>
            </div>
          </div>

          {/* Course Preview */}
          <Card className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Course Preview</h3>
              {currentPreview && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowPreview(false);
                    dispatch(clearCurrentPreview());
                    setAutoLoadPreview(false);
                  }}
                >
                  <XMarkIcon className="w-4 h-4" />
                  Hide Preview
                </Button>
              )}
            </div>
            
            {currentPreview ? (
              renderPreview()
            ) : previewLoading ? (
              <div className="text-center py-12">
                <LoadingSpinner size="lg" />
                <p className="text-gray-600 mt-4">Loading preview...</p>
              </div>
            ) : (
              <div className="text-center py-12">
                {React.createElement(getTypeIcon(type), { className: "w-16 h-16 text-gray-400 mx-auto mb-4" })}
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {accessLevel === 'full' 
                    ? (accessType === 'author' ? 'Your Course - Full Access' : 'Full Access Available')
                    : 'Preview Loading...'
                  }
                </h3>
                <p className="text-gray-600 mb-4">
                  {accessLevel === 'full' 
                    ? (accessType === 'author' 
                        ? 'This is your course. You have full access to all content and features.'
                        : 'You have full access to this course content.'
                      )
                    : type === 'pdf' 
                      ? 'Loading preview of the first 2 pages of this PDF course...'
                      : 'Loading preview of the first 30 seconds of this video course...'
                  }
                </p>
                {accessLevel === 'full' && (
                  <Button
                    onClick={() => navigate(`/courses/${courseId}?tab=viewer`)}
                    className="flex items-center gap-2"
                  >
                    <EyeIcon className="w-4 h-4" />
                    {accessType === 'author' ? 'View Your Course' : 'View Full Course'}
                  </Button>
                )}
              </div>
            )}
          </Card>

                      {/* Course Description */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Description</h3>
              <div className="prose prose-gray max-w-none">
                <p className="text-gray-700 leading-relaxed">{description}</p>
              </div>
            </Card>



            {/* Course Assistant - For PDF courses */}
            {type === 'pdf' && (
              <Card>
                {accessLevel === 'full' ? (
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <ChatBubbleLeftRightIcon className="w-8 h-8 text-primary-600" />
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">AI Course Assistant</h3>
                          <p className="text-sm text-gray-600">Ask questions about this course content</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => setShowChatbot(!showChatbot)}
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                      >
                        <ChatBubbleLeftRightIcon className="w-4 h-4" />
                        {showChatbot ? 'Close Chat' : 'Open Chat'}
                      </Button>
                    </div>
                    
                    <div className={`border rounded-lg p-4 mb-4 ${
                      accessType === 'author' 
                        ? 'bg-blue-50 border-blue-200' 
                        : 'bg-green-50 border-green-200'
                    }`}>
                      <div className={`flex items-center gap-2 text-sm ${
                        accessType === 'author' ? 'text-blue-800' : 'text-green-800'
                      }`}>
                        <CheckIcon className="w-4 h-4" />
                        <span className="font-medium">Chatbot Available</span>
                      </div>
                      <p className={`text-sm mt-1 ${
                        accessType === 'author' ? 'text-blue-700' : 'text-green-700'
                      }`}>
                        {accessType === 'author' 
                          ? 'You can test and demonstrate your course\'s AI assistant to students.'
                          : 'You can now ask questions about this course content using our AI assistant.'
                        }
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-6">
                    <ChatBubbleLeftRightIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">AI Course Assistant</h3>
                    <p className="text-gray-600 text-sm mb-4">
                      Purchase this course to unlock the AI-powered learning assistant that can answer questions about the course content.
                    </p>
                    <Button
                      onClick={handlePurchase}
                      className="w-full"
                      variant="primary"
                    >
                      Purchase Course to Unlock Assistant
                    </Button>
                  </div>
                )}
              </Card>
            )}
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <Card className="sticky top-6">
            {/* Price and Purchase - Hide for authors */}
            {accessType !== 'author' && (
              <div className="text-center mb-6">
                <div className="text-3xl font-bold text-primary-600 mb-2">
                  {formatPrice(price)}
                </div>
                {accessLevel === 'full' ? (
                  <div className="text-green-600 text-sm font-medium mb-4">
                    ✓ You own this course
                  </div>
                ) : (
                  <Button
                    onClick={handlePurchase}
                    className="w-full mb-4"
                    size="lg"
                  >
                    Purchase Course
                  </Button>
                )}
              </div>
            )}

            {/* Author-specific information */}
            {accessType === 'author' && (
              <div className="text-center mb-6">
                <div className="text-2xl font-bold text-blue-600 mb-2">
                  Your Course
                </div>
                <div className="text-blue-600 text-sm font-medium mb-4">
                  ✓ Full access to all features
                </div>
                <div className="text-gray-600 text-sm">
                  Price: {formatPrice(price)}
                </div>
              </div>
            )}

            {/* Course Features */}
            <div className="space-y-3 mb-6">
              <h4 className="font-semibold text-gray-900">
                {accessType === 'author' ? 'Course Features:' : 'What\'s included:'}
              </h4>
              <div className="space-y-2">
                {accessType === 'author' ? (
                  <>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-blue-500" />
                      <span>Full course content</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-blue-500" />
                      <span>AI Course Assistant</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-blue-500" />
                      <span>Download & Share</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-blue-500" />
                      <span>Edit & Manage</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-green-500" />
                      <span>Full course content</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-green-500" />
                      <span>Lifetime access</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <CheckIcon className="w-4 h-4 text-green-500" />
                      <span>Downloadable resources</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Course Info */}
            <div className="border-t pt-4">
              <h4 className="font-semibold text-gray-900 mb-3">Course Information</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Type:</span>
                  <span className="font-medium">{getTypeDisplayName(type)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Category:</span>
                  <span className="font-medium">{getCategoryDisplayName(category)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Instructor:</span>
                  <span className="font-medium">{authorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created:</span>
                  <span className="font-medium">{(() => {
                    const formatDate = (dateInput) => {
                      if (!dateInput) return 'N/A';
                      
                      let date;
                      
                      // Handle Firebase timestamp objects
                      if (dateInput._seconds) {
                        date = new Date(dateInput._seconds * 1000);
                      } else if (typeof dateInput === 'string') {
                        date = new Date(dateInput);
                      } else if (dateInput instanceof Date) {
                        date = dateInput;
                      } else {
                        return 'N/A';
                      }
                      
                      // Check if date is valid
                      if (isNaN(date.getTime())) {
                        return 'N/A';
                      }
                      
                      return date.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      });
                    };
                    
                    return formatDate(createdAt);
                  })()}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
      
      {/* Course Chatbot - Optimized for full-screen viewing */}
      {showChatbot && accessLevel === 'full' && type === 'pdf' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`bg-white rounded-lg shadow-xl flex flex-col transition-all duration-300 ease-in-out ${
            isMinimized 
              ? 'w-full h-full max-w-none max-h-none' 
              : 'w-full max-w-4xl h-5/6'
          }`} style={{ height: isMinimized ? '100vh' : '90vh' }}>
            <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
              <h3 className="text-lg font-semibold">Course Assistant</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowChatbot(false)}
              >
                <XMarkIcon className="w-4 h-4" />
              </Button>
            </div>
            <div className={`flex-1 transition-all duration-300 ease-in-out ${
              isMinimized ? 'p-2' : 'p-4'
            }`} style={{ height: 'calc(100% - 60px)' }}>
              <EnhancedCourseChatbot
                courseId={courseId}
                courseTitle={title}
                pdfUrl={currentCourse.storage_url}
                hasAccess={accessLevel === 'full'}
                pdfName={currentCourse.pdf_name}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseDetailPage; 