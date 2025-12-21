import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { store } from './store/index';
import Button from './components/ui/Button';
import Navbar from './components/Navigation/Navbar';
import Sidebar from './components/Navigation/Sidebar';
import LogoPreloader from './components/LogoPreloader';
import { authService } from './services/authService';
import { ThemeProvider } from './contexts/ThemeContext';
import { SidebarProvider, useSidebar } from './contexts/SidebarContext';
import './styles/themes.css';
import logo from './assets/logo.png';

// DEBUG: Route change logger
const RouteLogger = () => {
  const location = useLocation();
  useEffect(() => {
    console.log('🔍 ROUTE CHANGE DETECTED:');
    console.log('  - New path:', location.pathname);
    console.log('  - Search params:', location.search);
    console.log('  - Hash:', location.hash);
    console.log('  - Full location:', location);
  }, [location]);
  return null;
};

// Aggressive logo preloading for instant display
const preloadLogoAggressively = () => {
  // Create multiple image instances to ensure caching
  const img1 = new Image();
  const img2 = new Image();
  const img3 = new Image();
  
  // Set source to trigger immediate loading
  img1.src = logo;
  img2.src = logo;
  img3.src = logo;
  
  // Force load completion
  img1.onload = () => {};
  img2.onload = () => {};
  img3.onload = () => {};
  
  return { img1, img2, img3 };
};

// Import actual page components
import HomePage from './pages/HomePage';
import LoginPage from './pages/Auth/LoginPage';
import RegisterPage from './pages/Auth/RegisterPage';
import CourseListPage from './pages/Courses/CourseListPage';
import CourseDetailPage from './pages/Courses/CourseDetailPage';
import PaymentSuccessPage from './pages/Payment/PaymentSuccessPage';
import AppointmentCheckoutPage from './pages/Payment/AppointmentCheckoutPage';

// Import Professional pages
import ProfessionalWaitingPage from './pages/Professional/ProfessionalWaitingPage';
import ProfessionalDashboardPage from './pages/Professional/ProfessionalDashboardPage';
import ProfessionalCoursesPage from './pages/Professional/ProfessionalCoursesPage';
import ProfessionalBookingsPage from './pages/Professional/ProfessionalBookingsPage';
import ProfessionalEarningsPage from './pages/Professional/ProfessionalEarningsPage';
import CourseUploadPage from './pages/Professional/CourseUploadPage';
import ProfessionalCourseDetailPage from './pages/Professional/ProfessionalCourseDetailPage';
import ProfessionalCourseEditPage from './pages/Professional/ProfessionalCourseEditPage';
import ProfessionalsPage from './pages/Student/ProfessionalsPage';
import ProfessionalProfileViewPage from './pages/Student/ProfessionalProfileViewPage';
import ProfessionalProfilePage from './pages/Professional/ProfessionalProfilePage';
import ProfessionalProfileEditPage from './pages/Professional/ProfessionalProfileEditPage';
import ProfessionalAvailabilityPage from './pages/Professional/ProfessionalAvailabilityPage';

// Import Student pages
import StudentDashboardPage from './pages/Student/StudentDashboardPage';
import StudentCoursesPage from './pages/Student/StudentCoursesPage';
import StudentBoughtCoursesPage from './pages/Student/StudentBoughtCoursesPage';
import StudentBookingsPage from './pages/Student/StudentBookingsPage';
import StudentProfilePage from './pages/Student/StudentProfilePage';
import StudentBookingPage from './pages/Student/StudentBookingPage';

// Import Chat pages
import GlobalChatPage from './pages/GlobalChatPage';

// Import Admin pages
import AdminDashboardPage from './pages/Admin/AdminDashboardPage';
import AdminVerificationPage from './pages/Admin/AdminVerificationPage';
import AdminUsersPage from './pages/Admin/AdminUsersPage';
import AdminCourseSalesPage from './pages/Admin/AdminCourseSalesPage';
import AdminRevenuePage from './pages/Admin/AdminRevenuePage';
import AdminAnalyticsPage from './pages/Admin/AdminAnalyticsPage';

// Import Settings pages
import ThemeSwitcherPage from './pages/Settings/ThemeSwitcherPage';

const TestPage = () => (
  <div style={{ padding: '20px', textAlign: 'center' }}>
    <h1 style={{ color: '#333' }}>🧪 Test Page</h1>
    <p>This is a test page to verify routing works.</p>
    <p style={{ color: '#666', fontSize: '14px', marginBottom: '20px' }}>
      Testing external component import...
    </p>
    <Button 
      onClick={() => alert('External Button component works!')}
      style={{ marginRight: '10px' }}
    >
      External Button
    </Button>
    <button 
      onClick={() => alert('Inline button works!')}
      style={{ 
        padding: '10px 20px', 
        backgroundColor: '#007bff', 
        color: 'white', 
        border: 'none', 
        borderRadius: '5px',
        cursor: 'pointer'
      }}
    >
      Inline Button
    </button>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, userData, loading } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  console.log('🔍 PROTECTED ROUTE RENDER:');
  console.log('  - isAuthenticated:', isAuthenticated);
  console.log('  - loading:', loading);
  console.log('  - userData:', userData);
  console.log('  - userData.role:', userData?.role);
  console.log('  - currentPath:', window.location.pathname);
  console.log('  - Route component: ProtectedRoute');
  console.log('  - Children type:', typeof children);
  
  useEffect(() => {
    console.log('🔍 PROTECTED ROUTE useEffect:');
    console.log('  - isAuthenticated:', isAuthenticated);
    console.log('  - loading:', loading);
    console.log('  - userData:', userData);
    console.log('  - userData.role:', userData?.role);
    console.log('  - currentPath:', window.location.pathname);
    
    // Don't redirect if still loading
    if (loading) {
      console.log('⏳ PROTECTED ROUTE: Still loading, waiting...');
      return;
    }
    
    if (!isAuthenticated) {
      console.log('🚪 PROTECTED ROUTE: Not authenticated, redirecting to login');
      navigate('/login', { replace: true });
      return;
    }
    
    // If user is a professional and we're on waiting page, redirect to dashboard ONLY if verified
    if (userData?.role === 'professional' && window.location.pathname === '/professional/waiting' && userData?.isVerified) {
      console.log('🚀 PROTECTED ROUTE: Verified professional on waiting page, redirecting to dashboard');
      navigate('/professional/dashboard', { replace: true });
      return;
    }
    
    console.log('✅ PROTECTED ROUTE: Authenticated, allowing access');
  }, [isAuthenticated, loading, navigate, userData?.role]);
  
  // Don't render anything if still loading
  if (loading) {
    console.log('⏳ PROTECTED ROUTE: Still loading, returning loading spinner');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    console.log('❌ PROTECTED ROUTE: Not authenticated, returning null');
    return null;
  }
  
  console.log('✅ PROTECTED ROUTE: Rendering children');
  return children;
};

// Professional Blocked Route Component (blocks professionals from accessing)
const ProfessionalBlockedRoute = ({ children }) => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    } else if (userData?.role === 'professional') {
      navigate('/professional/dashboard', { replace: true });
    }
  }, [isAuthenticated, userData?.role, navigate]);
  
  if (!isAuthenticated || userData?.role === 'professional') {
    return null;
  }
  
  return children;
};

// Student Only Route Component (blocks professionals and admins from accessing)
const StudentOnlyRoute = ({ children }) => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    } else if (userData?.role === 'professional') {
      navigate('/professional/dashboard', { replace: true });
    } else if (userData?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, userData?.role, navigate]);
  
  if (!isAuthenticated || userData?.role !== 'student') {
    return null;
  }
  
  return children;
};

// Verified Professional Route Component - SIMPLE VERSION
const VerifiedProfessionalRoute = ({ children, routeName = 'Unknown' }) => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  console.log(`🔍 VERIFIED PROFESSIONAL ROUTE [${routeName}]:`);
  console.log('  - isAuthenticated:', isAuthenticated);
  console.log('  - userData.role:', userData?.role);
  console.log('  - userData.isVerified:', userData?.isVerified);
  console.log('  - currentPath:', window.location.pathname);
  console.log('  - userData object:', userData);
  console.log('  - Route component: VerifiedProfessionalRoute');
  console.log('  - Children type:', typeof children);
  
  // Check authentication and role
  if (!isAuthenticated || userData?.role !== 'professional') {
    console.log(`❌ VerifiedProfessionalRoute [${routeName}]: Access denied - not authenticated or not professional`);
    console.log('❌ Redirecting to login...');
    navigate('/login', { replace: true });
    return null;
  }
  
  // Check if professional is verified - redirect to waiting page if not verified
  if (userData?.isVerified !== true) {
    console.log(`❌ VerifiedProfessionalRoute [${routeName}]: Access denied - professional not verified`);
    console.log('🔄 Redirecting to waiting page...');
    navigate('/professional/waiting', { replace: true });
    return null;
  }
  
  console.log(`✅ VerifiedProfessionalRoute [${routeName}]: Access granted - rendering children`);
  return children;
};

// Unverified Professional Route Component - SIMPLE VERSION
const UnverifiedProfessionalRoute = ({ children }) => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
      return;
    }
    
    if (userData?.role !== 'professional') {
      navigate('/login', { replace: true });
      return;
    }
    
    // If verified, redirect to dashboard - verified professionals should NEVER see waiting page
    if (userData?.isVerified) {
      navigate('/professional/dashboard', { replace: true });
      return;
    }
  }, [isAuthenticated, userData?.role, userData?.isVerified, navigate]);
  
  if (!isAuthenticated || userData?.role !== 'professional' || userData?.isVerified) {
    return null;
  }
  
  return children;
};

// Admin Route Component (only allows admin users)
const AdminRoute = ({ children }) => {
  const { isAuthenticated, userData } = useSelector((state) => state.auth);
  const navigate = useNavigate();
  
  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true });
    } else if (userData?.role !== 'admin') {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, userData?.role, navigate]);
  
  if (!isAuthenticated || userData?.role !== 'admin') {
    return null;
  }
  
  return children;
};

// Layout component for authenticated pages
const AuthenticatedLayout = ({ children }) => {
  const { isMinimized } = useSidebar();
  
  return (
    <div style={{ 
      backgroundColor: '#f0f0f0', 
      minHeight: '100vh',
      fontFamily: 'Arial, sans-serif',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <LogoPreloader />
      <Navbar />
      <div style={{ 
        display: 'flex', 
        flex: 1,
        height: 'calc(100vh - 64px)', // Subtract navbar height (assuming 64px)
        overflow: 'hidden',
        position: 'relative'
      }}>
        <Sidebar />
        <main style={{ 
          flex: 1,
          width: isMinimized ? '100%' : 'calc(100% - 320px)', // Expand to full width when sidebar minimized
          transition: 'width 0.3s ease-in-out',
          height: '100%',
          overflow: 'auto'
        }}>
          {children}
        </main>
      </div>
    </div>
  );
};

// Layout component for public pages
const PublicLayout = ({ children }) => (
  <div style={{ 
    backgroundColor: '#f0f0f0', 
    minHeight: '100vh',
    fontFamily: 'Arial, sans-serif'
  }}>
    <LogoPreloader />
    <Navbar />
    <main>
      {children}
    </main>
  </div>
);

function App() {
  // Preload logo immediately when app starts
  useEffect(() => {
    preloadLogoAggressively();
  }, []);
  
  // DEBUG: Log current route and auth state
  useEffect(() => {
    console.log('🔍 APP COMPONENT - Current route:', window.location.pathname);
    console.log('🔍 APP COMPONENT - Full URL:', window.location.href);
    
    // Log auth state from store
    const authState = store.getState().auth;
    console.log('🔍 APP COMPONENT - Auth state:', authState);
    console.log('🔍 APP COMPONENT - Is authenticated:', authState.isAuthenticated);
    console.log('🔍 APP COMPONENT - User data:', authState.userData);
    console.log('🔍 APP COMPONENT - User role:', authState.userData?.role);
    console.log('🔍 APP COMPONENT - User isVerified:', authState.userData?.isVerified);
  }, []);
  

  // TEMPORARY: Check for old Firebase custom tokens on app load
  useEffect(() => {
    const token = localStorage.getItem('cognitivespace_auth_token');
    if (token) {
      try {
        const tokenParts = token.split('.');
        if (tokenParts.length === 3) {
          const payload = JSON.parse(atob(tokenParts[1]));
          console.log('🔍 App Load - Token payload:', payload);
          
          // If it's a Firebase custom token (has 'aud' field), force logout
          if (payload.aud && payload.aud.includes('identitytoolkit.googleapis.com')) {
            console.warn('🚨 TEMPORARY: App detected old Firebase custom token on load, forcing logout...');
            console.warn('🚨 Token UID:', payload.uid);
            console.warn('🚨 Token audience:', payload.aud);
            
            // Clear all storage aggressively
            localStorage.clear();
            sessionStorage.clear();
            
            // Force redirect to login
            window.location.href = '/login';
            return;
          }
        }
      } catch (e) {
        console.warn('App token parsing failed:', e);
      }
    }
  }, []);

  return (
    <Provider store={store}>
      <ThemeProvider>
        <Router>
          <SidebarProvider>
            <RouteLogger />
            <Routes>
          {/* DEBUG ROUTE MATCHING */}
          {/* Public Routes */}
          <Route path="/" element={
            <PublicLayout>
              <HomePage />
            </PublicLayout>
          } />
          <Route path="/login" element={
            <PublicLayout>
              <LoginPage />
            </PublicLayout>
          } />
          <Route path="/register" element={
            <PublicLayout>
              <RegisterPage />
            </PublicLayout>
          } />
          
          {/* Protected Routes - Blocked for Professionals and Admins */}
          <Route path="/courses" element={
            <StudentOnlyRoute>
              <AuthenticatedLayout>
                <CourseListPage />
              </AuthenticatedLayout>
            </StudentOnlyRoute>
          } />

          <Route path="/professionals" element={
            <ProfessionalBlockedRoute>
              <AuthenticatedLayout>
                <ProfessionalsPage />
              </AuthenticatedLayout>
            </ProfessionalBlockedRoute>
          } />

          <Route path="/professional/:professionalId/profile" element={
            <ProfessionalBlockedRoute>
              <AuthenticatedLayout>
                <ProfessionalProfileViewPage />
              </AuthenticatedLayout>
            </ProfessionalBlockedRoute>
          } />
          
          {/* Individual Course Preview */}
          <Route path="/courses/:courseId" element={
            <AuthenticatedLayout>
              <CourseDetailPage />
            </AuthenticatedLayout>
          } />

          {/* Payment Success Page */}
          <Route path="/payment/success" element={
            <AuthenticatedLayout>
              <PaymentSuccessPage />
            </AuthenticatedLayout>
          } />
          <Route path="/payment/appointment-checkout/:bookingId" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <AppointmentCheckoutPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          
          {/* Professional Routes */}
          <Route path="/professional/waiting" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <ProfessionalWaitingPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/professional/dashboard" element={
            <VerifiedProfessionalRoute routeName="DASHBOARD">
              <AuthenticatedLayout>
                <ProfessionalDashboardPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/courses" element={
            <VerifiedProfessionalRoute routeName="COURSES">
              <AuthenticatedLayout>
                <ProfessionalCoursesPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/bookings" element={
            <VerifiedProfessionalRoute routeName="BOOKINGS">
              <AuthenticatedLayout>
                <ProfessionalBookingsPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/earnings" element={
            <VerifiedProfessionalRoute routeName="EARNINGS">
              <AuthenticatedLayout>
                <ProfessionalEarningsPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/upload-course" element={
            <VerifiedProfessionalRoute>
              <AuthenticatedLayout>
                <CourseUploadPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/courses/:courseId" element={
            <VerifiedProfessionalRoute>
              <AuthenticatedLayout>
                <ProfessionalCourseDetailPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
          <Route path="/professional/courses/:courseId/edit" element={
            <VerifiedProfessionalRoute>
              <AuthenticatedLayout>
                <ProfessionalCourseEditPage />
              </AuthenticatedLayout>
            </VerifiedProfessionalRoute>
          } />
            <Route path="/professional/profile" element={
              <VerifiedProfessionalRoute routeName="PROFILE">
                <AuthenticatedLayout>
                  <ProfessionalProfilePage />
                </AuthenticatedLayout>
              </VerifiedProfessionalRoute>
            } />
            <Route path="/professional/profile/edit" element={
              <VerifiedProfessionalRoute>
                <AuthenticatedLayout>
                  <ProfessionalProfileEditPage />
                </AuthenticatedLayout>
              </VerifiedProfessionalRoute>
            } />
            <Route path="/professional/availability" element={
              <VerifiedProfessionalRoute routeName="AVAILABILITY">
                <AuthenticatedLayout>
                  <ProfessionalAvailabilityPage />
                </AuthenticatedLayout>
              </VerifiedProfessionalRoute>
            } />

          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminDashboardPage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          <Route path="/admin/verification" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminVerificationPage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          <Route path="/admin/users" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminUsersPage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          <Route path="/admin/course-sales" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminCourseSalesPage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          <Route path="/admin/revenue" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminRevenuePage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          <Route path="/admin/analytics" element={
            <AdminRoute>
              <AuthenticatedLayout>
                <AdminAnalyticsPage />
              </AuthenticatedLayout>
            </AdminRoute>
          } />
          
          {/* Student Routes */}
          <Route path="/student/dashboard" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentDashboardPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/courses" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentCoursesPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/bought-courses" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentBoughtCoursesPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/bookings" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentBookingsPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/profile" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentProfilePage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          <Route path="/student/book/:professionalId" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <StudentBookingPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          
          {/* Global Chat Route - Available for all authenticated users */}
          <Route path="/chat" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <GlobalChatPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          
          {/* Settings Routes - Available for all authenticated users */}
          <Route path="/settings/theme" element={
            <ProtectedRoute>
              <AuthenticatedLayout>
                <ThemeSwitcherPage />
              </AuthenticatedLayout>
            </ProtectedRoute>
          } />
          
          <Route path="/test" element={
            <PublicLayout>
              <TestPage />
            </PublicLayout>
          } />
            </Routes>
          </SidebarProvider>
        </Router>
      </ThemeProvider>
    </Provider>
  );
}

export default App;