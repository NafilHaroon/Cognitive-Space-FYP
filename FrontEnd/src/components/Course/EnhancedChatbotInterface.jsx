import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { 
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
  UserIcon,
  CpuChipIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import websocketService from '../../services/websocketService';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import TypewriterText from '../ui/TypewriterText';
import toast from 'react-hot-toast';

const EnhancedChatbotInterface = ({ courseId, courseTitle, pdfName }) => {
  const { userData, token } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const messagesEndRef = useRef(null);
  const wsInitialized = useRef(false);

  useEffect(() => {
    // Add welcome message
    setMessages([
      {
        id: 1,
        type: 'bot',
        content: `Hello! I'm your AI assistant for "${courseTitle}". I can help you understand the course content, answer questions, and provide explanations. What would you like to know?`,
        timestamp: new Date()
      }
    ]);
  }, [courseTitle]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Initialize WebSocket connection
    if (token && !wsInitialized.current) {
      initializeWebSocket();
      wsInitialized.current = true;
    }

    return () => {
      // Cleanup on unmount
      if (wsInitialized.current) {
        websocketService.disconnect();
        wsInitialized.current = false;
      }
    };
  }, [token]);

  const initializeWebSocket = async () => {
    try {
      setConnectionStatus('connecting');
      await websocketService.connect(token);
      setIsConnected(true);
      setConnectionStatus('connected');
      
      // Set up event listeners
      websocketService.on('connected', () => {
        setIsConnected(true);
        setConnectionStatus('connected');
        toast.success('Connected to AI assistant');
      });

      websocketService.on('progress', (data) => {
        setLoadingMessage(data.progress);
        setLoadingProgress(data.percentage || 0);
      });

      websocketService.on('complete', (data) => {
        const botMessage = {
          id: Date.now() + 1,
          type: 'bot',
          content: data.data.answer,
          timestamp: new Date(),
          chunksUsed: data.data.chunks_used,
          isTyping: true // Mark as typing to trigger typewriter effect
        };
        setMessages(prev => [...prev, botMessage]);
        setLoading(false);
        setLoadingMessage('');
        setLoadingProgress(0);
        toast.success('Response received!');
      });

      websocketService.on('error', (data) => {
        setError(data.error);
        setLoading(false);
        setLoadingMessage('');
        setLoadingProgress(0);
        toast.error(data.error);
      });

      websocketService.on('disconnected', () => {
        setIsConnected(false);
        setConnectionStatus('disconnected');
        toast.error('Disconnected from AI assistant');
      });

    } catch (error) {
      console.error('WebSocket initialization failed:', error);
      setConnectionStatus('error');
      setIsConnected(false);
      toast.error('Failed to connect to AI assistant');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || loading) return;

    if (!isConnected) {
      toast.error('Not connected to AI assistant. Please refresh the page.');
      return;
    }

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);
    setLoadingMessage('Sending your question...');
    setLoadingProgress(5);
    setError(null);

    try {
      // Send query via WebSocket
      websocketService.sendChatbotQuery(userMessage.content, courseId, pdfName);
    } catch (err) {
      console.error('Failed to send message:', err);
      setError('Failed to send message to AI assistant');
      setLoading(false);
      setLoadingMessage('');
      setLoadingProgress(0);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'text-green-600';
      case 'connecting': return 'text-yellow-600';
      case 'disconnected': return 'text-red-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected': return <CheckCircleIcon className="w-4 h-4" />;
      case 'connecting': return <ClockIcon className="w-4 h-4" />;
      case 'disconnected': return <XCircleIcon className="w-4 h-4" />;
      case 'error': return <ExclamationTriangleIcon className="w-4 h-4" />;
      default: return <ClockIcon className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-t-lg">
        <div className="flex items-center gap-2">
          <CpuChipIcon className="w-5 h-5" />
          <div>
            <h3 className="font-semibold">AI Course Assistant</h3>
            <p className="text-xs text-purple-100">{courseTitle}</p>
          </div>
        </div>
        
        {/* Connection Status */}
        <div className={`flex items-center gap-1 text-xs ${getConnectionStatusColor()}`}>
          {getConnectionStatusIcon()}
          <span className="capitalize">{connectionStatus}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className="flex gap-3 max-w-[80%]">
              {/* Avatar */}
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                message.type === 'user'
                  ? 'bg-blue-500'
                  : 'bg-purple-500'
              }`}>
                {message.type === 'user' ? (
                  <UserIcon className="w-4 h-4 text-white" />
                ) : (
                  <CpuChipIcon className="w-4 h-4 text-white" />
                )}
              </div>

              {/* Message Content */}
              <div className={`rounded-lg px-4 py-2 ${
                message.type === 'user'
                  ? 'bg-blue-500 text-white'
                  : message.isError
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-gray-100 text-gray-900'
              }`}>
                <div className="whitespace-pre-wrap">
                  {message.content}
                </div>
                <div className={`text-xs mt-1 ${
                  message.type === 'user' 
                    ? 'text-blue-100' 
                    : message.isError
                      ? 'text-red-600'
                      : 'text-gray-500'
                }`}>
                  {formatTime(message.timestamp)}
                  {message.chunksUsed && (
                    <span className="ml-2">• {message.chunksUsed} sources</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Enhanced Loading indicator */}
        {loading && (
          <div className="flex justify-start">
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                <CpuChipIcon className="w-4 h-4 text-white" />
              </div>
              <div className="bg-gray-100 rounded-lg px-4 py-3">
                <div className="flex items-center gap-2 mb-2">
                  <LoadingSpinner size="sm" />
                  <span className="text-sm text-gray-600">AI is thinking...</span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                  <div 
                    className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${loadingProgress}%` }}
                  ></div>
                </div>
                
                {/* Progress Message */}
                {loadingMessage && (
                  <div className="text-xs text-gray-500">{loadingMessage}</div>
                )}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Error Message */}
      {error && (
        <div className="mx-4 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center gap-2">
            <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />
            <span className="text-sm text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isConnected ? "Ask about the course content..." : "Connecting to AI assistant..."}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
            disabled={loading || !isConnected}
          />
          <Button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || loading || !isConnected}
            size="sm"
            className="px-3"
          >
            <PaperAirplaneIcon className="w-4 h-4" />
          </Button>
        </div>
        
        {/* Connection Info */}
        <div className="mt-2 text-xs text-gray-500 text-center">
          {isConnected ? (
            <span className="text-green-600">✓ Connected to AI assistant</span>
          ) : (
            <span className="text-red-600">✗ Not connected</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnhancedChatbotInterface;
