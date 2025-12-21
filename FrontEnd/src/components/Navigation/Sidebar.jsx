import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useSidebar } from '../../contexts/SidebarContext';
import {
  HomeIcon,
  BookOpenIcon,
  CalendarIcon,
  UserIcon,
  CurrencyDollarIcon,
  CloudArrowUpIcon,
  UsersIcon,
  ShieldCheckIcon,
  DocumentTextIcon,
  ChartBarIcon,
  CogIcon,
  ChatBubbleLeftRightIcon,
  SparklesIcon,
  ClockIcon,
  SwatchIcon,
  ChevronLeftIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';

const Sidebar = () => {
  const location = useLocation();
  const { userData } = useSelector((state) => state.auth);
  const { isMinimized, toggleSidebar } = useSidebar();

  if (!userData) return null;

  const isActive = (path) => location.pathname.startsWith(path);

  const studentLinks = [
    { 
      path: '/student/dashboard', 
      label: 'Dashboard', 
      icon: HomeIcon,
      description: 'Overview & progress'
    },
    { 
      path: '/student/courses', 
      label: 'My Courses', 
      icon: BookOpenIcon,
      description: 'Enrolled courses'
    },
    { 
      path: '/professionals', 
      label: 'Find Professionals', 
      icon: UsersIcon,
      description: 'Browse & book sessions'
    },
    { 
      path: '/student/bookings', 
      label: 'Appointments', 
      icon: CalendarIcon,
      description: 'Session bookings'
    },
    { 
      path: '/chat?type=global', 
      label: 'AI Assistant', 
      icon: ChatBubbleLeftRightIcon,
      description: 'Mental health support'
    },
    { 
      path: '/student/profile', 
      label: 'Profile', 
      icon: UserIcon,
      description: 'Account settings'
    },
  ];

  const getProfessionalLinks = () => {
    const isVerified = userData?.isVerified;
    
    console.log('🔍 Sidebar - userData.isVerified:', userData?.isVerified);
    
    // For verified professionals, show all features
    const verifiedLinks = [
      { 
        path: '/professional/dashboard', 
        label: 'Dashboard', 
        icon: HomeIcon,
        description: 'Overview & stats'
      },
      { 
        path: '/professional/courses', 
        label: 'My Courses', 
        icon: BookOpenIcon,
        description: 'Manage your courses'
      },
      { 
        path: '/professional/upload-course', 
        label: 'Upload Course', 
        icon: CloudArrowUpIcon,
        description: 'Create new course'
      },
      { 
        path: '/professional/bookings', 
        label: 'Appointments', 
        icon: CalendarIcon,
        description: 'Session management'
      },
      { 
        path: '/professional/earnings', 
        label: 'Earnings', 
        icon: CurrencyDollarIcon,
        description: 'Revenue tracking'
      },
      { 
        path: '/professional/availability', 
        label: 'Availability', 
        icon: ClockIcon,
        description: 'Schedule management'
      },
      { 
        path: '/professional/profile', 
        label: 'Profile', 
        icon: UserIcon,
        description: 'Account settings'
      }
    ];

    // For unverified professionals, ONLY show waiting page
    const unverifiedLinks = [
      { 
        path: '/professional/waiting', 
        label: 'Dashboard', 
        icon: HomeIcon,
        description: 'Verification status'
      }
    ];

    // Return appropriate links based on verification status
    return isVerified ? verifiedLinks : unverifiedLinks;
  };

  const adminLinks = [
    { 
      path: '/admin/dashboard', 
      label: 'Dashboard', 
      icon: HomeIcon,
      description: 'Platform overview'
    },
    { 
      path: '/admin/users', 
      label: 'Users', 
      icon: UsersIcon,
      description: 'User management'
    },
    { 
      path: '/admin/verification', 
      label: 'Verification', 
      icon: ShieldCheckIcon,
      description: 'Professional verification'
    },
    { 
      path: '/admin/revenue', 
      label: 'Revenue', 
      icon: CurrencyDollarIcon,
      description: 'Financial reports'
    },
    { 
      path: '/admin/analytics', 
      label: 'Analytics', 
      icon: ChartBarIcon,
      description: 'Platform insights'
    },
  ];

  const getLinks = () => {
    switch (userData.role) {
      case 'student':
        return studentLinks;
      case 'professional':
        return getProfessionalLinks();
      case 'admin':
        return adminLinks;
      default:
        return [];
    }
  };

  const getPortalTitle = () => {
    switch (userData.role) {
      case 'student':
        return 'Student Portal';
      case 'professional':
        return 'Professional Portal';
      case 'admin':
        return 'Admin Portal';
      default:
        return 'Portal';
    }
  };

  const links = getLinks();

  return (
    <>
      <aside className={`sidebar-theme shadow-lg border-r border-theme-border hidden lg:block min-h-screen transition-all duration-300 ease-in-out ${
        isMinimized ? 'w-0 overflow-hidden absolute left-0 z-10' : 'w-80 relative'
      }`}>
      <div className="px-4 sm:px-6 lg:px-8 py-6">
        {/* Portal Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center overflow-hidden">
                {userData?.profilePicture ? (
                  <img
                    src={userData.profilePicture}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {userData.role.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-theme-text">
                  {getPortalTitle()}
                </h2>
                <p className="text-sm text-theme-textSecondary">
                  Welcome back, {userData.firstName || 'User'}
                </p>
              </div>
            </div>
            
            {/* Minimize/Expand Button */}
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-theme-hover transition-colors duration-200 text-theme-textSecondary hover:text-theme-text"
              title={isMinimized ? 'Expand sidebar' : 'Minimize sidebar'}
            >
              {isMinimized ? (
                <ChevronRightIcon className="w-5 h-5" />
              ) : (
                <ChevronLeftIcon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
        
        {/* Navigation */}
        <nav className="space-y-1">
          {            links.map((link) => {
            const IconComponent = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={(e) => {
                  console.log('🔍 SIDEBAR LINK CLICKED:');
                  console.log('  - Link path:', link.path);
                  console.log('  - Link label:', link.label);
                  console.log('  - Current URL:', window.location.pathname);
                  console.log('  - userData:', userData);
                  console.log('  - userData.role:', userData?.role);
                  console.log('  - userData.isVerified:', userData?.isVerified);
                  console.log('  - About to navigate to:', link.path);
                  console.log('  - Event type:', e.type);
                  console.log('  - Event target:', e.target);
                  
                  // If this is the Profile link, add extra debugging
                  if (link.path === '/professional/profile') {
                    console.log('🚨 PROFILE LINK CLICKED - EXTRA DEBUG:');
                    console.log('  - Is authenticated:', userData ? 'YES' : 'NO');
                    console.log('  - User role:', userData?.role);
                    console.log('  - User ID:', userData?.uid);
                    console.log('  - Current location:', window.location.href);
                  }
                }}
                className={`group flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-200 ${
                  isActive(link.path)
                    ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white border-r-2 border-blue-600 shadow-sm'
                    : 'text-theme-textSecondary hover:bg-theme-background hover:text-theme-text hover:shadow-sm'
                }`}
              >
                <div className={`p-2 rounded-lg transition-colors ${
                  isActive(link.path)
                    ? 'bg-white bg-opacity-20 text-white'
                    : 'bg-theme-surface text-theme-textSecondary group-hover:bg-theme-background group-hover:text-theme-text'
                }`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <div className={`flex-1 p-2 rounded-lg transition-colors ${
                  isActive(link.path)
                    ? 'bg-gray-600 bg-opacity-40'
                    : ''
                }`}>
                  <div className="font-medium text-sm">
                    {link.label}
                  </div>
                  <div className={`text-xs transition-colors ${
                    isActive(link.path)
                      ? 'text-white text-opacity-80'
                      : 'text-theme-textSecondary group-hover:text-theme-textSecondary'
                  }`}>
                    {link.description}
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Quick Actions */}
        <div className="mt-8 pt-6 border-t border-theme-border">
          <h3 className="text-sm font-medium text-theme-text mb-3">Quick Actions</h3>
          <div className="space-y-2">
            {/* Only show Browse Courses for students (not professionals or admins) */}
            {userData?.role === 'student' && (
              <Link
                to="/courses"
                className="flex items-center space-x-3 px-4 py-2 text-sm text-theme-textSecondary hover:bg-theme-background hover:text-theme-text rounded-lg transition-colors"
              >
                <BookOpenIcon className="w-4 h-4" />
                <span>Browse Courses</span>
              </Link>
            )}
            
            {/* Theme Switcher - Available for all roles */}
            <Link
              to="/settings/theme"
              className="flex items-center space-x-3 px-4 py-2 text-sm text-theme-textSecondary hover:bg-theme-background hover:text-theme-text rounded-lg transition-colors"
            >
              <SwatchIcon className="w-4 h-4" />
              <span>Theme Settings</span>
            </Link>
          </div>
        </div>
      </div>
    </aside>

    {/* Floating Expand Button - Only visible when sidebar is minimized */}
    {isMinimized && (
      <button
        onClick={toggleSidebar}
        className="fixed left-4 top-20 z-50 p-3 bg-primary-500 hover:bg-primary-600 text-white rounded-full shadow-lg transition-all duration-300 ease-in-out hover:scale-110"
        title="Expand sidebar"
        style={{ zIndex: 1000 }}
      >
        <ChevronRightIcon className="w-5 h-5" />
      </button>
    )}
    </>
  );
};

export default Sidebar; 