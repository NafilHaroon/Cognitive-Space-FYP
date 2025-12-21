import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { 
  BookOpenIcon, 
  PlayIcon, 
  ChatBubbleLeftRightIcon,
  ArrowLeftIcon,
  ArrowDownTrayIcon,
  EyeIcon,
  ClockIcon,
  UserIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import api from '../../config/api';
import Card from '../ui/Card';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import PDFPreview from './PDFPreview';
import VideoPlayer from './VideoPlayer';
import ChatbotInterface from './ChatbotInterface';
import { useSelector } from 'react-redux';

const CourseViewer = () => {
  const { courseId } = useParams();
  const [searchParams] = useSearchParams();
  const { userData } = useSelector((state) => state.auth);
  
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('viewer');
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    // Set initial tab from URL params
    const tab = searchParams.get('tab');
    if (tab && ['viewer', 'chatbot'].includes(tab)) {
      setActiveTab(tab);
    }
    
    fetchCourse();
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/courses/${courseId}`);
      const courseData = response.data.course;
      
      setCourse(courseData);
      setHasAccess(courseData.accessLevel === 'full');
      
      // If chatbot tab is requested but course doesn't have chatbot, switch to viewer
      if (activeTab === 'chatbot' && (!courseData.chatbot_index || courseData.type !== 'pdf')) {
        setActiveTab('viewer');
      }
      
    } catch (err) {
      setError('Failed to load course.');
      console.error('Fetch course error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (course?.storage_url) {
      const link = document.createElement('a');
      link.href = course.storage_url;
      link.download = `${course.title}.${course.type === 'pdf' ? 'pdf' : 'mp4'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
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
      month: 'long',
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

  if (error || !course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center">
          <div className="text-red-500 mb-4">
            <BookOpenIcon className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Course Not Found</h2>
          <p className="text-gray-600 mb-6">{error || 'The requested course could not be found.'}</p>
          <Button onClick={() => window.history.back()}>Go Back</Button>
        </Card>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="p-8 text-center">
          <div className="text-yellow-500 mb-4">
            <EyeIcon className="w-16 h-16 mx-auto" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Purchase Required</h2>
          <p className="text-gray-600 mb-6">You need to purchase this course to access the full content.</p>
          <Button onClick={() => window.history.back()}>Go Back</Button>
        </Card>
      </div>
    );
  }

  const TypeIcon = getTypeIcon(course.type);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button
              variant="outline"
              onClick={() => window.history.back()}
              className="flex items-center gap-2"
            >
              <ArrowLeftIcon className="w-4 h-4" />
              Back
            </Button>
          </div>
          
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className={`px-2 py-1 rounded text-xs font-medium ${getTypeColor(course.type)}`}>
                  {getTypeDisplayName(course.type)}
                </div>
                <div className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                  {getCategoryDisplayName(course.category)}
                </div>
                {course.chatbot_index && course.type === 'pdf' && (
                  <div className="px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-800">
                    AI Assistant Available
                  </div>
                )}
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{course.title}</h1>
              <p className="text-gray-600 text-lg">{course.description}</p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm text-gray-500">By {course.authorName}</div>
                <div className="text-sm text-gray-500">
                  <ClockIcon className="w-4 h-4 inline mr-1" />
                  Created {formatDate(course.createdAt)}
                </div>
              </div>
              <Button
                variant="outline"
                onClick={handleDownload}
                className="flex items-center gap-2"
              >
                <ArrowDownTrayIcon className="w-4 h-4" />
                Download
              </Button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('viewer')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'viewer'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <TypeIcon className="w-4 h-4" />
                  Course Content
                </div>
              </button>
              
              {course.type === 'pdf' && course.chatbot_index && (
                <button
                  onClick={() => setActiveTab('chatbot')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'chatbot'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <ChatBubbleLeftRightIcon className="w-4 h-4" />
                    AI Assistant
                  </div>
                </button>
              )}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="bg-white rounded-lg shadow-sm">
          {activeTab === 'viewer' && (
            <div className="p-6">
              {course.type === 'pdf' ? (
                <PDFPreview 
                  pdfUrl={course.storage_url}
                  title={course.title}
                  allowFullAccess={true}
                />
              ) : (
                <VideoPlayer 
                  videoUrl={course.storage_url}
                  title={course.title}
                  allowFullAccess={true}
                />
              )}
            </div>
          )}
          
          {activeTab === 'chatbot' && course.type === 'pdf' && course.chatbot_index && (
            <div className="p-6">
              <ChatbotInterface 
                courseId={courseId}
                courseTitle={course.title}
                pdfName={course.pdf_name}
              />
            </div>
          )}
        </div>

        {/* Course Info Footer */}
        <div className="mt-8">
          <Card className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <TypeIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">Course Type</div>
                  <div className="text-sm text-gray-600">{getTypeDisplayName(course.type)}</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <UserIcon className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">Author</div>
                  <div className="text-sm text-gray-600">{course.authorName}</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <CheckCircleIcon className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <div className="font-medium text-gray-900">Access Level</div>
                  <div className="text-sm text-gray-600">Full Access</div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CourseViewer;