import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  BookOpenIcon, 
  PlayIcon, 
  DocumentTextIcon,
  ClockIcon,
  UserIcon,
  ArrowRightIcon,
  AcademicCapIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import api from '../../services/api';

const StudentBoughtCoursesPage = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPurchasedCourses();
  }, []);

  const fetchPurchasedCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get user's purchased courses using the correct API endpoint
      const response = await api.get(`/courses/purchased/${userData.uid}`);
      const courses = response.data.courses || [];
      
      setCourses(courses);
    } catch (error) {
      console.error('Error fetching purchased courses:', error);
      setError('Failed to load your courses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCourseAccess = (courseId) => {
    navigate(`/courses/${courseId}`);
  };

  const getCourseIcon = (type) => {
    switch (type) {
      case 'pdf':
        return <DocumentTextIcon className="w-8 h-8 text-blue-600" />;
      case 'video':
        return <PlayIcon className="w-8 h-8 text-green-600" />;
      default:
        return <BookOpenIcon className="w-8 h-8 text-gray-600" />;
    }
  };

  const getCourseTypeColor = (type) => {
    switch (type) {
      case 'pdf':
        return 'bg-blue-100 text-blue-800';
      case 'video':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading your courses..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-6 py-8">
          <Card className="p-8 text-center">
            <div className="text-red-600 mb-4">
              <BookOpenIcon className="w-16 h-16 mx-auto" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Courses</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchPurchasedCourses}>
              Try Again
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">My Purchased Courses</h1>
              <p className="text-gray-600">
                Access your learning materials and continue your educational journey
              </p>
            </div>
            <Button 
              variant="outline" 
              onClick={() => navigate('/courses')}
              className="flex items-center gap-2"
            >
              <BookOpenIcon className="w-4 h-4" />
              Browse More Courses
            </Button>
          </div>
        </div>

        {/* Courses Grid */}
        {courses.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-gray-400 mb-4">
              <AcademicCapIcon className="w-16 h-16 mx-auto" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Courses Yet</h2>
            <p className="text-gray-600 mb-6">
              You haven't purchased any courses yet. Start your learning journey by browsing our course catalog.
            </p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate('/courses')}>
                Browse Courses
              </Button>
              <Button variant="outline" onClick={() => navigate('/student/courses')}>
                Back to Dashboard
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <Card key={course.id} className="p-0 overflow-hidden hover:shadow-lg transition-shadow">
                {/* Course Thumbnail */}
                <div className="relative h-48 bg-gray-200">
                  {course.thumbnail_url ? (
                    <>
                      <img 
                        src={course.thumbnail_url} 
                        alt={course.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onLoad={(e) => {
                          // Hide loading placeholder when image loads
                          const loadingPlaceholder = e.target.nextSibling;
                          if (loadingPlaceholder) {
                            loadingPlaceholder.style.display = 'none';
                          }
                        }}
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'none'; // Hide loading placeholder
                          e.target.nextSibling.nextSibling.style.display = 'flex'; // Show fallback
                        }}
                      />
                      {/* Loading placeholder */}
                      <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center">
                        <div className="text-gray-400">
                          <BookOpenIcon className="w-8 h-8" />
                        </div>
                      </div>
                    </>
                  ) : null}
                  <div 
                    className={`absolute inset-0 flex items-center justify-center ${course.thumbnail_url ? 'hidden' : 'flex'}`}
                    style={{ display: course.thumbnail_url ? 'none' : 'flex' }}
                  >
                    <div className="text-center text-gray-500">
                      <div className="p-4 bg-white rounded-lg shadow-sm mb-3">
                        {getCourseIcon(course.type)}
                      </div>
                      <p className="text-sm font-medium text-gray-600">{course.type?.toUpperCase() || 'COURSE'}</p>
                    </div>
                  </div>
                  
                  {/* Course Type Badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCourseTypeColor(course.type)}`}>
                      {course.type?.toUpperCase() || 'COURSE'}
                    </span>
                  </div>
                  
                  {/* Price Badge */}
                  <div className="absolute top-3 right-3">
                    <span className="px-2 py-1 bg-white rounded-full text-sm font-bold text-gray-900 shadow-sm">
                      ${course.price}
                    </span>
                  </div>
                </div>

                {/* Course Content */}
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 overflow-hidden" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical'
                  }}>
                    {course.title}
                  </h3>
                  
                  <p className="text-gray-600 text-sm mb-4 overflow-hidden" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical'
                  }}>
                    {course.description}
                  </p>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <UserIcon className="w-4 h-4" />
                      <span>By {course.authorName || 'Professional'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <ClockIcon className="w-4 h-4" />
                      <span>Purchased {formatDate(course.purchasedAt)}</span>
                    </div>
                  </div>

                  <Button 
                    onClick={() => handleCourseAccess(course.id)}
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <BookOpenIcon className="w-4 h-4" />
                    Access Course
                    <ArrowRightIcon className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Learning Progress Summary */}
        {courses.length > 0 && (
          <Card className="p-6 mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Learning Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{courses.length}</div>
                <div className="text-sm text-gray-600">Total Courses</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {courses.filter(c => c.type === 'video').length}
                </div>
                <div className="text-sm text-gray-600">Video Courses</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {courses.filter(c => c.type === 'pdf').length}
                </div>
                <div className="text-sm text-gray-600">PDF Courses</div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default StudentBoughtCoursesPage;
