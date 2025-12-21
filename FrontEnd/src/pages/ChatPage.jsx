import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useParams, useSearchParams } from 'react-router-dom';
import { 
  PaperAirplaneIcon, 
  BookOpenIcon,
  CpuChipIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import { sendMessage, fetchChatHistory, addCourseMessage, addGlobalMessage } from '../store/slices/chatbotSlice';
import ChatMessage from '../components/Chat/ChatMessage';
import ChatInput from '../components/Chat/ChatInput';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const ChatPage = () => {
  const dispatch = useDispatch();
  const { courseId } = useParams();
  const [searchParams] = useSearchParams();
  const chatType = searchParams.get('type') || 'global';
  
  const { messages, loading } = useSelector((state) => {
    if (chatType === 'course') {
      return state.chatbot.courseChat;
    } else {
      return state.chatbot.globalChat;
    }
  });
  const { courses } = useSelector((state) => state.courses);
  
  const [isTyping, setIsTyping] = useState(false);
  const [typingMessages, setTypingMessages] = useState(new Set());
  const messagesEndRef = useRef(null);

  const course = courses.find(c => c._id === courseId);

  useEffect(() => {
    // Fetch chat history when component mounts or course changes
    if (courseId && chatType === 'course') {
      dispatch(fetchChatHistory({ courseId, type: 'course' }));
    } else if (chatType === 'global') {
      dispatch(fetchChatHistory({ type: 'global' }));
    }
  }, [dispatch, courseId, chatType]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (messageText) => {
    if (!messageText.trim()) return;

    setIsTyping(true);
    
    try {
      // Add user message to chat immediately
      const userMessage = {
        id: Date.now(),
        type: 'user',
        content: messageText.trim(),
        timestamp: new Date().toISOString()
      };
      
      if (chatType === 'course') {
        dispatch(addCourseMessage(userMessage));
        await dispatch(sendMessage({ message: messageText.trim(), courseId })).unwrap();
      } else {
        dispatch(addGlobalMessage(userMessage));
        await dispatch(sendMessage({ message: messageText.trim() })).unwrap();
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsTyping(false);
    }
  };

  const getChatHeader = () => {
    if (chatType === 'course' && course) {
      return {
        title: course.title,
        subtitle: 'Course-specific AI Assistant',
        icon: <BookOpenIcon className="w-6 h-6" />
      };
    }
    return {
      title: 'AI Mental Health Assistant',
      subtitle: 'Get personalized support and guidance',
      icon: <CpuChipIcon className="w-6 h-6" />
    };
  };

  const chatHeader = getChatHeader();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading chat..." />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Chat Header */}
      <Card className="mb-6">
        <div className="flex items-center space-x-4 p-6">
          <div className="p-3 bg-primary-100 rounded-lg text-primary-600">
            {chatHeader.icon}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{chatHeader.title}</h1>
            <p className="text-gray-600">{chatHeader.subtitle}</p>
          </div>
        </div>
      </Card>

      {/* Chat Container */}
      <Card className="h-[600px] flex flex-col">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CpuChipIcon className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Welcome to {chatType === 'course' ? 'Course Assistant' : 'AI Assistant'}!
              </h3>
              <p className="text-gray-600 max-w-md mx-auto">
                {chatType === 'course' 
                  ? `Ask me anything about "${course?.title}" or get help with your learning journey.`
                  : "I'm here to help with mental wellness, learning guidance, and general support. How can I assist you today?"
                }
              </p>
            </div>
          ) : (
            <>
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.id || index}
                  message={message.content}
                  isUser={message.type === 'user' || message.sender === 'user'}
                  timestamp={message.timestamp}
                  isTyping={message.isTyping || typingMessages.has(index)}
                  onTypingComplete={() => {
                    setTypingMessages(prev => {
                      const newSet = new Set(prev);
                      newSet.delete(index);
                      return newSet;
                    });
                  }}
                />
              ))}
              {isTyping && (
                <ChatMessage
                  message=""
                  isUser={false}
                  isLoading={true}
                />
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <div className="border-t border-gray-200">
          <ChatInput
            onSendMessage={handleSendMessage}
            disabled={isTyping}
            placeholder={
              chatType === 'course'
                ? `Ask about "${course?.title}"...`
                : "Type your message..."
            }
          />
        </div>
      </Card>

      {/* Chat Features */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <CpuChipIcon className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">AI-Powered</h3>
              <p className="text-sm text-gray-600">Advanced AI responses</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <UserIcon className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Personalized</h3>
              <p className="text-sm text-gray-600">Tailored to your needs</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <BookOpenIcon className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Context-Aware</h3>
              <p className="text-sm text-gray-600">Remembers conversation</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Suggested Questions */}
      {messages.length === 0 && (
        <Card className="mt-6 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Suggested Questions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {chatType === 'course' ? (
              <>
                <button
                  onClick={() => handleSendMessage("What are the main topics covered in this course?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">What are the main topics covered?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("Can you explain the key concepts?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">Can you explain the key concepts?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("What are the learning objectives?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">What are the learning objectives?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("How can I apply this knowledge?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">How can I apply this knowledge?</p>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleSendMessage("How can I improve my mental wellness?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">How can I improve my mental wellness?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("What are some stress management techniques?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">What are some stress management techniques?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("How can I stay motivated in my learning?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">How can I stay motivated in my learning?</p>
                </button>
                <button
                  onClick={() => handleSendMessage("What are good study habits?")}
                  className="text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <p className="font-medium text-gray-900">What are good study habits?</p>
                </button>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
};

export default ChatPage; 