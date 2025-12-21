import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  UserGroupIcon,
  AcademicCapIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  PlayIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { useTheme } from '../contexts/ThemeContext';


const HomePage = () => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  const { currentTheme } = useTheme();


  const getDashboardLink = () => {
    if (!userData) return '/login';
    switch (userData.role) {
      case 'student':
        return '/student/dashboard';
      case 'professional':
        return '/professional/waiting';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/login';
    }
  };

  const handleBrowseCourses = () => {
    if (isAuthenticated) {
      // Block professionals from browsing courses
      if (userData?.role === 'professional') {
        navigate('/professional/dashboard');
      } else {
        navigate('/courses');
      }
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen">
            {/* Hero Section */}
            <section className="hero-section relative text-white overflow-hidden min-h-screen">
        {/* Background Image */}
        <div className="hero-bg-image" style={{
          backgroundImage: 'url("/heroimage.jpg")',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed'
        }}></div>
        {/* Overlay for better text readability */}
        <div className="hero-overlay absolute inset-0 opacity-40" style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100%',
          height: '100%',
          minHeight: '100vh',
          backgroundColor: '#1E3A8A',
          opacity: 0.4,
          zIndex: -1
        }}></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24" style={{ zIndex: 10 }}>
          <div className="text-center">
            <div className="mb-4">
              <div className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-sm font-medium mb-3">
                <AcademicCapIcon className="w-4 h-4 mr-2" />
                COGNITIVE SPACE
              </div>
            </div>
            
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 leading-tight">
              COGNITIVE SPACE
              <span className="block text-primary-200 mt-1 text-sm sm:text-base md:text-lg">Professional Learning Hub for Mental Health</span>
            </h1>
            
            <p className="text-sm sm:text-base md:text-lg mb-6 text-white max-w-2xl mx-auto leading-relaxed px-4">
              Access professional courses, AI chatbots, and expert consultations.
            </p>
            
                   <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-8">
                     {isAuthenticated ? (
                       <Link
                         to={getDashboardLink()}
                         className="group bg-white text-blue-600 px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200 flex items-center justify-center hover:bg-blue-50"
                       >
                         <PlayIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                         Go to Dashboard
                       </Link>
                     ) : (
                       <>
                         <Link
                           to="/register"
                           className="group bg-white text-blue-600 px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-200 flex items-center justify-center hover:bg-blue-50"
                         >
                           <AcademicCapIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                           Get Started Free
                         </Link>
                         <button
                           onClick={handleBrowseCourses}
                           className="group border-2 border-white text-white px-6 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold text-base sm:text-lg hover:bg-white hover:text-blue-600 transition-all duration-200 flex items-center justify-center backdrop-blur-sm bg-white/10"
                         >
                           <BookOpenIcon className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                           Browse Courses
                         </button>
                       </>
                     )}
                   </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="text-xl font-bold mb-1">500+</div>
                <div className="text-primary-200 text-xs">Active Students</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold mb-1">50+</div>
                <div className="text-primary-200 text-xs">Expert Courses</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold mb-1">24/7</div>
                <div className="text-primary-200 text-xs">AI Support</div>
              </div>
            </div>
          </div>
        </div>
      </section>

            {/* Features Section */}
            <section className="py-12 bg-gray-50 theme-dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 theme-dark:text-white mb-3">
              Why Choose Cognitive Space?
            </h2>
            <p className="text-base text-gray-600 theme-dark:text-gray-300 max-w-xl mx-auto">
              Experience the future of mental health education
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center group">
              <div className="bg-gradient-to-br from-blue-100 to-blue-200 theme-dark:from-blue-800 theme-dark:to-blue-900 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-200">
                <BookOpenIcon className="w-6 h-6 text-blue-600 theme-dark:text-blue-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 theme-dark:text-white">Expert Courses</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs leading-relaxed">
                High-quality courses from licensed professionals.
              </p>
            </div>
            
            <div className="text-center group">
              <div className="bg-gradient-to-br from-green-100 to-green-200 theme-dark:from-green-800 theme-dark:to-green-900 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-200">
                <ChatBubbleLeftRightIcon className="w-6 h-6 text-green-600 theme-dark:text-green-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 theme-dark:text-white">AI Chatbots</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs leading-relaxed">
                Instant answers with AI assistants 24/7.
              </p>
            </div>
            
            <div className="text-center group">
              <div className="bg-gradient-to-br from-purple-100 to-purple-200 theme-dark:from-purple-800 theme-dark:to-purple-900 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-200">
                <UserGroupIcon className="w-6 h-6 text-purple-600 theme-dark:text-purple-300" />
              </div>
              <h3 className="text-lg font-semibold mb-2 text-gray-900 theme-dark:text-white">1-on-1 Consultations</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs leading-relaxed">
                Personalized sessions with professionals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-12 bg-white theme-dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 theme-dark:text-white mb-3">
              How It Works
            </h2>
            <p className="text-base text-gray-600 theme-dark:text-gray-300 max-w-xl mx-auto">
              Get started in three simple steps
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-gradient-to-br from-primary-600 to-primary-900 text-white w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold">
                1
              </div>
              <h3 className="text-base font-semibold mb-2 text-gray-900 theme-dark:text-white">Sign Up</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs">
                Create your account and choose your role.
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-gradient-to-br from-blue-600 to-blue-900 text-white w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold">
                2
              </div>
              <h3 className="text-base font-semibold mb-2 text-gray-900 theme-dark:text-white">Explore & Learn</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs">
                Browse courses and interact with AI chatbots.
              </p>
            </div>
            
            <div className="text-center">
              <div className="bg-gradient-to-br from-blue-600 to-blue-900 text-white w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-3 text-lg font-bold">
                3
              </div>
              <h3 className="text-base font-semibold mb-2 text-gray-900 theme-dark:text-white">Connect & Grow</h3>
              <p className="text-gray-600 theme-dark:text-gray-300 text-xs">
                Book consultations and join our community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 bg-gradient-to-br from-blue-600 to-blue-900">
        <div className="max-w-2xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
            Ready to Start Your Journey?
          </h2>
          <p className="text-base text-blue-100 mb-4">
            Join thousands of learners transforming their mental health knowledge.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            {isAuthenticated ? (
              <Link
                to={getDashboardLink()}
                className="bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-colors shadow-lg"
              >
                Continue Learning
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-colors shadow-lg"
                >
                  Get Started Free
                </Link>
                <button
                  onClick={handleBrowseCourses}
                  className="border-2 border-white text-white px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white hover:text-blue-600 transition-colors backdrop-blur-sm bg-white/10 shadow-lg"
                >
                  Browse Courses
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
