import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  ChatBubbleLeftRightIcon, 
  XMarkIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';

const FloatingChatbotButton = () => {
  const navigate = useNavigate();
  const { userData } = useSelector((state) => state.auth);
  const [isHovered, setIsHovered] = useState(false);

  // Only show for students
  if (!userData || userData.role !== 'student') {
    return null;
  }

  const handleChatClick = () => {
    navigate('/chat?type=global');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Chat Button */}
      <button
        onClick={handleChatClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
        aria-label="Open AI Assistant"
      >
        {/* Main Icon */}
        <ChatBubbleLeftRightIcon className="w-6 h-6" />
        
        {/* Sparkle Animation */}
        <div className="absolute -top-1 -right-1">
          <SparklesIcon className="w-4 h-4 text-yellow-300 animate-pulse" />
        </div>

        {/* Tooltip */}
        {isHovered && (
          <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg whitespace-nowrap shadow-lg">
            AI Mental Health Assistant
            <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
          </div>
        )}
      </button>

      {/* Pulse Animation Ring */}
      <div className="absolute inset-0 rounded-full bg-primary-400 opacity-20 animate-ping"></div>
    </div>
  );
};

export default FloatingChatbotButton;
