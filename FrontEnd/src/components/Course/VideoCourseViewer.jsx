import React, { useState, useEffect } from 'react';
import { 
  ArrowLeftIcon,
  PlayIcon, 
  PauseIcon, 
  SpeakerWaveIcon, 
  SpeakerXMarkIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon,
  ForwardIcon,
  BackwardIcon,
  ClockIcon,
  BookOpenIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import VideoPlayer from './VideoPlayer';
import CourseChatbot from '../Chatbot/CourseChatbot';

const VideoCourseViewer = ({ 
  course, 
  onBack,
  showChatbot = false,
  onToggleChatbot
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [notes, setNotes] = useState('');
  const [bookmarks, setBookmarks] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);

  // Load saved notes and bookmarks from localStorage
  useEffect(() => {
    const savedNotes = localStorage.getItem(`course_notes_${course.id}`);
    const savedBookmarks = localStorage.getItem(`course_bookmarks_${course.id}`);
    
    if (savedNotes) {
      setNotes(savedNotes);
    }
    
    if (savedBookmarks) {
      setBookmarks(JSON.parse(savedBookmarks));
    }
  }, [course.id]);

  // Save notes to localStorage
  const saveNotes = (newNotes) => {
    setNotes(newNotes);
    localStorage.setItem(`course_notes_${course.id}`, newNotes);
  };

  // Add bookmark
  const addBookmark = (time, note = '') => {
    const newBookmark = {
      id: Date.now(),
      time,
      note,
      timestamp: new Date().toLocaleTimeString()
    };
    
    const updatedBookmarks = [...bookmarks, newBookmark].sort((a, b) => a.time - b.time);
    setBookmarks(updatedBookmarks);
    localStorage.setItem(`course_bookmarks_${course.id}`, JSON.stringify(updatedBookmarks));
  };

  // Remove bookmark
  const removeBookmark = (bookmarkId) => {
    const updatedBookmarks = bookmarks.filter(b => b.id !== bookmarkId);
    setBookmarks(updatedBookmarks);
    localStorage.setItem(`course_bookmarks_${course.id}`, JSON.stringify(updatedBookmarks));
  };

  // Jump to bookmark
  const jumpToBookmark = (time) => {
    setCurrentTime(time);
  };

  // Format time in MM:SS format
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen flex flex-col bg-gray-900 text-white">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center space-x-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-700 rounded transition-colors"
          >
            <ArrowLeftIcon className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-semibold">{course.title}</h1>
            <p className="text-sm text-gray-400">by {course.authorName}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* Notes Toggle */}
          <button
            onClick={() => setShowNotes(!showNotes)}
            className={`p-2 rounded transition-colors ${
              showNotes ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'
            }`}
            title="Notes"
          >
            <BookOpenIcon className="w-5 h-5" />
          </button>
          
          {/* Chatbot Toggle */}
          {course.type === 'pdf' && course.chatbotEnabled && (
            <button
              onClick={onToggleChatbot}
              className={`p-2 rounded transition-colors ${
                showChatbot ? 'bg-green-600 text-white' : 'hover:bg-gray-700'
              }`}
              title="Chatbot"
            >
              <ChatBubbleLeftRightIcon className="w-5 h-5" />
            </button>
          )}
          
          {/* Fullscreen Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 hover:bg-gray-700 rounded transition-colors"
            title="Fullscreen"
          >
            {isFullscreen ? (
              <ArrowsPointingInIcon className="w-5 h-5" />
            ) : (
              <ArrowsPointingOutIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video Player */}
        <div className={`flex-1 ${showNotes ? 'w-2/3' : 'w-full'} transition-all duration-300`}>
          <VideoPlayer
            src={course.storage_url}
            title={course.title}
            isPreview={false}
            className="w-full h-full"
            onTimeUpdate={(time) => setCurrentTime(time)}
          />
        </div>

        {/* Notes Panel */}
        {showNotes && (
          <div className="w-1/3 bg-gray-800 border-l border-gray-700 flex flex-col">
            <div className="p-4 border-b border-gray-700">
              <h3 className="text-lg font-semibold mb-2">Notes & Bookmarks</h3>
              
              {/* Add Bookmark */}
              <div className="flex space-x-2 mb-4">
                <button
                  onClick={() => addBookmark(currentTime)}
                  className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors"
                >
                  Bookmark at {formatTime(currentTime)}
                </button>
              </div>
            </div>

            {/* Bookmarks */}
            <div className="flex-1 overflow-y-auto p-4">
              <h4 className="font-medium mb-3">Bookmarks</h4>
              {bookmarks.length === 0 ? (
                <p className="text-gray-400 text-sm">No bookmarks yet</p>
              ) : (
                <div className="space-y-2">
                  {bookmarks.map((bookmark) => (
                    <div
                      key={bookmark.id}
                      className="bg-gray-700 rounded p-3 flex items-center justify-between"
                    >
                      <div className="flex-1">
                        <button
                          onClick={() => jumpToBookmark(bookmark.time)}
                          className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                        >
                          {formatTime(bookmark.time)}
                        </button>
                        {bookmark.note && (
                          <p className="text-gray-300 text-xs mt-1">{bookmark.note}</p>
                        )}
                        <p className="text-gray-500 text-xs">{bookmark.timestamp}</p>
                      </div>
                      <button
                        onClick={() => removeBookmark(bookmark.id)}
                        className="text-red-400 hover:text-red-300 text-sm"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="p-4 border-t border-gray-700">
              <h4 className="font-medium mb-2">Notes</h4>
              <textarea
                value={notes}
                onChange={(e) => saveNotes(e.target.value)}
                placeholder="Add your notes here..."
                className="w-full h-32 bg-gray-700 border border-gray-600 rounded p-3 text-white placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Course Info Footer */}
      <div className="p-4 bg-gray-800 border-t border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Category:</span>
              <span className="text-sm font-medium capitalize">{course.category}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Type:</span>
              <span className="text-sm font-medium uppercase">{course.type}</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Price:</span>
              <span className="text-sm font-medium">${course.price}</span>
            </div>
          </div>
          
          <div className="text-sm text-gray-400">
            Purchased on {new Date(course.purchasedAt).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCourseViewer;
