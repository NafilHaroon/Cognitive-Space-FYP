import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  PaperAirplaneIcon, 
  CpuChipIcon,
  UserIcon,
  SparklesIcon,
  TrashIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { sendMessage, fetchChatHistory, addGlobalMessage } from '../store/slices/chatbotSlice';
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Button from '../components/ui/Button';
import toast from 'react-hot-toast';

const GlobalChatPage = () => {
  const dispatch = useDispatch();
  const { messages, loading, error } = useSelector((state) => state.chatbot.globalChat);
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    // Fetch global chat history when component mounts
    dispatch(fetchChatHistory({ type: 'global' }));
  }, [dispatch]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsTyping(true);
    
    try {
      // Add user message to chat immediately
      const userMessage = {
        id: Date.now(),
        type: 'user',
        content: message.trim(),
        timestamp: new Date().toISOString()
      };
      
      dispatch(addGlobalMessage(userMessage));
      await dispatch(sendMessage({ message: message.trim() })).unwrap();
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message. Please try again.');
    } finally {
      setIsTyping(false);
      setMessage('');
    }
  };

  const handleSuggestedQuestion = (question) => {
    setMessage(question);
  };

  const clearChat = () => {
    // Clear global chat messages
    dispatch({ type: 'chatbot/clearGlobalChat' });
    toast.success('Chat cleared successfully');
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Chat Header */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary-100 rounded-lg text-primary-600">
              <CpuChipIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">AI Mental Health Assistant</h1>
              <p className="text-sm text-gray-600">Powered by Gemini AI</p>
            </div>
          </div>
          <Button
            onClick={clearChat}
            variant="outline"
            size="sm"
            className="text-red-600 hover:text-red-700 px-2 py-1"
          >
            <TrashIcon className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Chat Container */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-white">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <SparklesIcon className="w-10 h-10 text-primary-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Welcome to AI Mental Health Assistant!
              </h3>
              <p className="text-gray-600 max-w-md mx-auto mb-8">
                I'm here to help with mental wellness, learning guidance, and general support. 
                How can I assist you today?
              </p>
              
              {/* Suggested Questions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl mx-auto">
                <button
                  onClick={() => handleSuggestedQuestion("How can I improve my mental wellness?")}
                  className="text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <p className="font-medium text-gray-900">How can I improve my mental wellness?</p>
                </button>
                <button
                  onClick={() => handleSuggestedQuestion("What are some stress management techniques?")}
                  className="text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <p className="font-medium text-gray-900">What are some stress management techniques?</p>
                </button>
                <button
                  onClick={() => handleSuggestedQuestion("How can I stay motivated in my learning?")}
                  className="text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <p className="font-medium text-gray-900">How can I stay motivated in my learning?</p>
                </button>
                <button
                  onClick={() => handleSuggestedQuestion("What are good study habits?")}
                  className="text-left p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <p className="font-medium text-gray-900">What are good study habits?</p>
                </button>
              </div>
            </div>
          ) : (
            <>
              {messages.map((message, index) => (
                <div
                  key={message.id || index}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-3xl px-4 py-3 rounded-lg ${
                      message.type === 'user'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <div className="flex items-start space-x-2">
                      {message.type !== 'user' && (
                        <div className="flex-shrink-0 mt-1">
                          <CpuChipIcon className="w-5 h-5 text-primary-600" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="whitespace-pre-wrap">{message.content}</p>
                        {message.timestamp && (
                          <p className={`text-xs mt-1 ${
                            message.type === 'user' ? 'text-primary-200' : 'text-gray-500'
                          }`}>
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </p>
                        )}
                      </div>
                      {message.type === 'user' && (
                        <div className="flex-shrink-0 mt-1">
                          <UserIcon className="w-5 h-5 text-primary-200" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="max-w-3xl px-4 py-3 rounded-lg bg-gray-100 text-gray-900">
                    <div className="flex items-center space-x-2">
                      <CpuChipIcon className="w-5 h-5 text-primary-600" />
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <div className="border-t border-gray-200 p-6 bg-white">
          <form onSubmit={handleSendMessage} className="flex space-x-4">
            <div className="flex-1">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                disabled={isTyping}
              />
            </div>
            <Button
              type="submit"
              disabled={!message.trim() || isTyping}
              className="flex items-center gap-2"
            >
              {isTyping ? (
                <LoadingSpinner size="sm" />
              ) : (
                <PaperAirplaneIcon className="w-5 h-5" />
              )}
              Send
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default GlobalChatPage;
