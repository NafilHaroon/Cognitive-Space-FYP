import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SidebarContext = createContext();

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarProvider');
  }
  return context;
};

export const SidebarProvider = ({ children }) => {
  const [isMinimized, setIsMinimized] = useState(false);
  const [isAutoMinimized, setIsAutoMinimized] = useState(false);
  const location = useLocation();

  // Auto-minimize sidebar for course preview pages
  useEffect(() => {
    const isCoursePreviewPage = location.pathname.startsWith('/courses/') && 
                               location.search.includes('tab=viewer');
    
    // Also minimize for course detail pages that show PDF viewer with chatbot
    const isCourseDetailPage = location.pathname.startsWith('/courses/') && 
                              !location.pathname.includes('/courses/') && 
                              location.pathname.split('/').length === 3; // /courses/:courseId
    
    if (isCoursePreviewPage || isCourseDetailPage) {
      setIsMinimized(true);
      setIsAutoMinimized(true);
    } else {
      // Only auto-expand if it was auto-minimized
      if (isAutoMinimized) {
        setIsMinimized(false);
        setIsAutoMinimized(false);
      }
    }
  }, [location.pathname, location.search, isAutoMinimized]);

  const toggleSidebar = () => {
    setIsMinimized(!isMinimized);
    // When manually toggled, disable auto-minimization
    setIsAutoMinimized(false);
  };

  const value = {
    isMinimized,
    toggleSidebar,
    setIsMinimized,
    isAutoMinimized
  };

  return (
    <SidebarContext.Provider value={value}>
      {children}
    </SidebarContext.Provider>
  );
};
