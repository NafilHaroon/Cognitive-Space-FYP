import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useSidebar } from '../../contexts/SidebarContext';
import { 
  BookOpenIcon, 
  ArrowDownTrayIcon,
  UserIcon,
  CalendarIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import PDFPreview from './PDFPreview';
import EnhancedCourseChatbot from '../Chatbot/EnhancedCourseChatbot';
import LoadingSpinner from '../ui/LoadingSpinner';
import Card from '../ui/Card';
import Button from '../ui/Button';

const PurchasedCourseViewer = ({ course, hasAccess }) => {
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isMinimized } = useSidebar();

  useEffect(() => {
    if (course && course.storage_url) {
      setPdfUrl(course.storage_url);
      setLoading(false);
    }
  }, [course]);

  const handleDownload = () => {
    if (course?.storage_url) {
      const link = document.createElement('a');
      link.href = course.storage_url;
      link.download = `${course.title}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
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
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Course Not Found</h3>
        <p className="text-gray-600">The requested course could not be found.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col transition-all duration-300 ease-in-out" style={{ height: 'calc(100vh - 64px)' }}>
      {/* Course Header - Compact when sidebar minimized */}
      <div className={`bg-white border-b border-gray-200 transition-all duration-300 ease-in-out flex-shrink-0 ${
        isMinimized ? 'p-4' : 'p-6'
      }`}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                PDF COURSE
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                PURCHASED
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">{course.title}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <UserIcon className="w-4 h-4" />
                <span>By {course.authorName}</span>
              </div>
              <div className="flex items-center gap-1">
                <CalendarIcon className="w-4 h-4" />
                <span>Created {formatDate(course.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1 text-green-600">
                <CheckCircleIcon className="w-4 h-4" />
                <span>Full Access</span>
              </div>
            </div>
          </div>
          <Button
            onClick={handleDownload}
            className="flex items-center gap-2"
            variant="outline"
          >
            <ArrowDownTrayIcon className="w-4 h-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Main Content - Equal height layout */}
      <div className="flex-1 flex" style={{ height: 'calc(100vh - 140px)' }}>
        {/* PDF Preview - Equal height with chatbot */}
        <div className={`border-r border-gray-200 transition-all duration-300 ease-in-out ${
          isMinimized ? 'w-3/5' : 'w-2/3'
        }`} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div className={`flex-1 transition-all duration-300 ease-in-out ${
            isMinimized ? 'p-2' : 'p-4'
          }`} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="flex-1 bg-gray-50 rounded-lg overflow-hidden shadow-sm" style={{ height: '100%' }}>
              {pdfUrl ? (
                <iframe
                  src={`${pdfUrl}#toolbar=1&navpanes=1&scrollbar=1&page=1&view=FitH`}
                  className="w-full h-full border-0"
                  title={`${course.title} PDF`}
                  style={{ 
                    height: '100%',
                    width: '100%',
                    border: 'none'
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <BookOpenIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">PDF not available</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Chatbot - Equal height with PDF preview */}
        <div className={`transition-all duration-300 ease-in-out ${
          isMinimized ? 'w-2/5' : 'w-1/3'
        }`} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div className={`flex-1 transition-all duration-300 ease-in-out ${
            isMinimized ? 'p-2' : 'p-4'
          }`} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <EnhancedCourseChatbot
              courseId={course.id}
              courseTitle={course.title}
              pdfUrl={pdfUrl}
              hasAccess={hasAccess}
              pdfName={course.pdf_name}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PurchasedCourseViewer;
