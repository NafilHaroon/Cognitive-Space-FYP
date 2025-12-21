import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpenIcon, PlayIcon } from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const StudentCoursesPage = () => {
  const navigate = useNavigate();

  const handleViewBoughtCourses = () => {
    navigate('/student/bought-courses');
  };

  const handleBrowseCourses = () => {
    navigate('/courses');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Learning Dashboard</h1>
          <p className="text-gray-600">Access your purchased courses and learning materials</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="p-6">
            <div className="text-center">
              <BookOpenIcon className="w-16 h-16 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">My Purchased Courses</h3>
              <p className="text-gray-600 mb-4">
                Access all your purchased PDF and video courses with AI-powered learning assistance
              </p>
              <Button onClick={handleViewBoughtCourses} size="lg" className="w-full">
                View My Courses
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-center">
              <PlayIcon className="w-16 h-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Browse New Courses</h3>
              <p className="text-gray-600 mb-4">
                Discover new courses from verified professionals and expand your knowledge
              </p>
              <Button onClick={handleBrowseCourses} variant="outline" size="lg" className="w-full">
                Browse Courses
              </Button>
            </div>
          </Card>
        </div>

        {/* Features Overview */}
        <Card className="p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Learning Features</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <BookOpenIcon className="w-6 h-6 text-blue-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-2">PDF Courses</h4>
              <p className="text-sm text-gray-600">Comprehensive PDF materials with AI-powered chatbot assistance</p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <PlayIcon className="w-6 h-6 text-green-600" />
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Video Courses</h4>
              <p className="text-sm text-gray-600">High-quality video content for interactive learning</p>
            </div>
            

          </div>
        </Card>

        {/* Navigation to Other Student Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Appointments & Sessions</h4>
                <p className="text-sm text-gray-600">Manage your professional consultations</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => navigate('/student/bookings')}
              >
                View Bookings
              </Button>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium text-gray-900">Professional Profiles</h4>
                <p className="text-sm text-gray-600">Browse and connect with professionals</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => navigate('/professionals')}
              >
                Browse Professionals
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StudentCoursesPage; 