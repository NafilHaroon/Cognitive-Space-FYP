import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  ChevronDownIcon,
  ArrowRightOnRectangleIcon,
  BookOpenIcon,
  HomeIcon,
  SwatchIcon,
  SunIcon,
  MoonIcon
} from '@heroicons/react/24/outline';
import { logout } from '../../store/slices/authSlice';
import { useVerificationStatus } from '../../hooks/useVerificationStatus';
import { useTheme } from '../../contexts/ThemeContext';
import logo from '../../assets/logo.png';

// Preload logo image for instant display
const preloadLogo = () => {
  const img = new Image();
  img.src = logo;
  return img;
};

const Navbar = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  // TEMPORARILY DISABLED: const { isVerified } = useVerificationStatus();
  const isVerified = true; // Force verified for now
  const { currentTheme, changeTheme } = useTheme();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Preload logo for instant display
  useEffect(() => {
    preloadLogo();
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
    setIsUserMenuOpen(false);
  };


  const getDashboardLink = () => {
    if (!userData) return '/login';
    switch (userData.role) {
      case 'student':
        return '/student/dashboard';
      case 'professional':
        // For professionals, check verification status
        return isVerified ? '/professional/dashboard' : '/professional/waiting';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/login';
    }
  };


  const getUserDisplayName = () => {
    if (userData?.firstName && userData?.lastName) {
      return `${userData.firstName} ${userData.lastName}`;
    }
    return userData?.email || 'User';
  };

  const getUserRoleDisplay = () => {
    switch (userData?.role) {
      case 'student':
        return 'Student';
      case 'professional':
        return 'Professional';
      case 'admin':
        return 'Administrator';
      default:
        return 'User';
    }
  };

  const handleCoursesClick = () => {
    if (isAuthenticated) {
      // Route based on user role
      if (userData?.role === 'professional') {
        // Redirect professionals to waiting page - they can't access courses until verified
        navigate('/professional/waiting');
      } else if (userData?.role === 'admin') {
        // Redirect admins to admin dashboard
        navigate('/admin/dashboard');
      } else {
        navigate('/courses');
      }
    } else {
      navigate('/login');
    }
  };

  const handleThemeToggle = () => {
    const newTheme = currentTheme.name.toLowerCase() === 'light' ? 'dark' : 'light';
    changeTheme(newTheme);
  };

  return (
    <nav className="bg-theme-surface shadow-lg border-b border-theme-border sticky top-0 z-50">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-200 overflow-hidden">
              <img 
                src={logo} 
                alt="Cognitive Space Logo" 
                className="h-10 w-10 object-contain"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold text-theme-text group-hover:text-blue-600 transition-colors">
                Cognitive Space
              </span>
              <span className="text-xs text-theme-textSecondary -mt-1">AI-Powered Learning</span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center space-x-8">
            <Link 
              to="/" 
              className="flex items-center space-x-2 text-theme-textSecondary hover:text-theme-primary transition-colors font-medium"
            >
              <HomeIcon className="w-4 h-4" />
              <span>Home</span>
            </Link>
            {/* Only show Courses link for students */}
            {userData?.role === 'student' && (
              <button 
                onClick={handleCoursesClick}
                className="flex items-center space-x-2 text-theme-textSecondary hover:text-theme-primary transition-colors font-medium"
              >
                <BookOpenIcon className="w-4 h-4" />
                <span>Courses</span>
              </button>
            )}
          </div>

          {/* Auth Section */}
          <div className="flex items-center space-x-4">
            {/* Theme Toggle - Available for all users */}
            <button
              onClick={handleThemeToggle}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              title={`Switch to ${currentTheme.name.toLowerCase() === 'light' ? 'Dark' : 'Light'} theme`}
            >
              {currentTheme.name.toLowerCase() === 'light' ? (
                <MoonIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              ) : (
                <SunIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              )}
            </button>

            {isAuthenticated ? (
              <div className="relative">
                {/* User Menu Button */}
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-theme-background transition-colors focus:outline-none focus:ring-2 focus:ring-theme-primary"
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden">
                    {userData?.profilePicture ? (
                      <img
                        src={userData.profilePicture}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {getUserDisplayName().charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium text-theme-text">
                      {getUserDisplayName()}
                    </div>
                    <div className="text-xs text-theme-textSecondary">
                      {getUserRoleDisplay()}
                    </div>
                  </div>
                  <ChevronDownIcon className={`w-4 h-4 text-theme-textSecondary transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* User Dropdown Menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-theme-surface rounded-lg shadow-xl border border-theme-border py-2 z-50">
                    <div className="px-4 py-3 border-b border-theme-border">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden">
                          {userData?.profilePicture ? (
                            <img
                              src={userData.profilePicture}
                              alt="Profile"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center">
                              <span className="text-white font-bold text-sm">
                                {getUserDisplayName().charAt(0).toUpperCase()}
                              </span>
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-theme-text">
                            {getUserDisplayName()}
                          </div>
                          <div className="text-xs text-theme-textSecondary">
                            {getUserRoleDisplay()}
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="py-1">
                      <Link
                        to={getDashboardLink()}
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center px-4 py-2 text-sm text-theme-text hover:bg-theme-background transition-colors"
                      >
                        <HomeIcon className="w-4 h-4 mr-3" />
                        Dashboard
                      </Link>
                      
                      <Link
                        to="/settings/theme"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center px-4 py-2 text-sm text-theme-text hover:bg-theme-background transition-colors"
                      >
                        <SwatchIcon className="w-4 h-4 mr-3" />
                        Theme Settings
                      </Link>
                    </div>
                    
                    <div className="border-t border-theme-border pt-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-theme-error hover:bg-theme-error hover:bg-opacity-10 transition-colors"
                      >
                        <ArrowRightOnRectangleIcon className="w-4 h-4 mr-3" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link 
                  to="/login" 
                  className="text-theme-textSecondary hover:text-primary-600 transition-colors font-medium"
                >
                  Sign In
                </Link>
                <Link 
                  to="/register" 
                  className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg font-medium transition-colors shadow-md hover:shadow-lg"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu (simplified for desktop focus) */}
      <div className="lg:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1">
          {/* Only show Courses link for students */}
          {userData?.role === 'student' && (
            <button 
              onClick={handleCoursesClick}
              className="block px-3 py-2 text-base font-medium text-theme-textSecondary hover:text-primary-600 hover:bg-theme-background rounded-md"
            >
              Courses
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar; 