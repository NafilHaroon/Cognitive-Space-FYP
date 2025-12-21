import React, { useState, useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  PaperAirplaneIcon, 
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  UserIcon,
  SparklesIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  WifiIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { submitChatbotQuery, addChatbotMessage, clearChatbotMessages } from '../../store/slices/courseSlice';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import toast from 'react-hot-toast';

const EnhancedCourseChatbot = ({ courseId, courseTitle, pdfUrl, hasAccess, pdfName }) => {
  const dispatch = useDispatch();
  const { chatbotMessages, chatbotLoading, chatbotError } = useSelector(state => state.courses);
  const [message, setMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // disconnected, connecting, connected, error
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [manualConnection, setManualConnection] = useState(false); // Manual connection toggle
  const [manualDisconnect, setManualDisconnect] = useState(false); // Track manual disconnection
  // Removed queryTimeout - no timeout needed for AI processing
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);
  const queryStartTimeRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatbotMessages]);

  useEffect(() => {
    if (chatbotError) {
      toast.error(chatbotError);
    }
  }, [chatbotError]);

  // WebSocket connection management - Manual connection only
  useEffect(() => {
    // Only connect if manual connection is enabled
    if (hasAccess && courseId && manualConnection) {
      connectWebSocket();
    }

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      // No timeout to clear
    };
  }, [hasAccess, courseId, manualConnection]);

  // Reset manual disconnect flag when manualConnection changes
  useEffect(() => {
    if (!manualConnection) {
      setManualDisconnect(false);
    }
  }, [manualConnection]);

  const connectWebSocket = () => {
    try {
      setConnectionStatus('connecting');
      const ws = new WebSocket('ws://localhost:8000/ws/answer');
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionStatus('connected');
        setManualDisconnect(false); // Reset manual disconnect flag on successful connection
        console.log('✅ WebSocket connected - Ready for long-running AI queries');
        toast.success('AI Assistant connected and ready!');
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        
        if (data.type === 'progress') {
          setProgress(data.percentage);
          setProgressMessage(data.progress);
          console.log(`🔄 Progress: ${data.percentage}% - ${data.progress}`);
        } else if (data.type === 'complete') {
          setProgress(100);
          setProgressMessage('');
          
          // No timeout to clear
          
          // Add bot response to chat
          const botMessage = {
            type: 'bot',
            content: data.data.answer,
            timestamp: new Date().toISOString(),
            chunksUsed: data.data.chunks_used,
            processingTime: queryStartTimeRef.current ? Date.now() - queryStartTimeRef.current : 0
          };
          
          dispatch(addChatbotMessage(botMessage));
          setConnectionStatus('connected');
          console.log('✅ AI response received successfully');
        } else if (data.type === 'error') {
          setConnectionStatus('error');
          setProgress(0);
          setProgressMessage('');
          
          // No timeout to clear
          
          const errorMessage = {
            type: 'bot',
            content: `Error: ${data.error}`,
            timestamp: new Date().toISOString(),
            isError: true
          };
          
          dispatch(addChatbotMessage(errorMessage));
          console.error('❌ AI processing error:', data.error);
        }
      };

      ws.onclose = (event) => {
        setConnectionStatus('disconnected');
        setProgress(0);
        setProgressMessage('');
        
        console.log('🔌 WebSocket disconnected:', event.code, event.reason);
        console.log('🔌 Connection closed - manual reconnection required');
      };

      ws.onerror = (error) => {
        setConnectionStatus('error');
        console.error('❌ WebSocket error:', error);
        toast.error('AI Assistant connection failed. Please refresh the page.');
        
        // No timeout to clear
      };

    } catch (error) {
      console.error('❌ Failed to connect WebSocket:', error);
      setConnectionStatus('error');
      toast.error('Failed to connect to AI Assistant. Please refresh the page.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!message.trim() || !hasAccess || !manualConnection || connectionStatus !== 'connected') {
      if (!manualConnection) {
        toast.error('Please connect to the AI server first');
      } else if (connectionStatus !== 'connected') {
        toast.error('AI Assistant is not connected. Please wait for connection.');
      }
      return;
    }

    const userMessage = {
      type: 'user',
      content: message.trim(),
      timestamp: new Date().toISOString()
    };

    // Add user message to chat
    dispatch(addChatbotMessage(userMessage));

    const queryMessage = message.trim();
    queryStartTimeRef.current = Date.now();
    setMessage('');
    setProgress(0);
    setProgressMessage('Initializing AI query...');

    try {
      // Send query via WebSocket
      wsRef.current.send(JSON.stringify({
        user_query: queryMessage,
        pdf_name: pdfName || courseTitle.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()
      }));

      // No timeout - AI can take up to a minute to respond
      // The WebSocket will handle connection issues and the chatbot server will provide progress updates
      console.log('🚀 Query sent to AI - Expected processing time: up to 1 minute');
      
    } catch (error) {
      console.error('❌ Failed to send query:', error);
      setProgress(0);
      setProgressMessage('');
      
      const errorMessage = {
        type: 'bot',
        content: 'Failed to send query. Please check your connection and try again.',
        timestamp: new Date().toISOString(),
        isError: true
      };
      
      dispatch(addChatbotMessage(errorMessage));
      toast.error('Failed to send query. Please try again.');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleDownload = () => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = `${courseTitle}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const clearChat = () => {
    dispatch(clearChatbotMessages());
  };


  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'text-green-500';
      case 'connecting': return 'text-yellow-500';
      case 'error': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case 'connected': return 'Connected';
      case 'connecting': return 'Connecting...';
      case 'error': return 'Connection Error';
      default: return 'Disconnected';
    }
  };

  return (
    <div className="flex flex-col bg-white border border-gray-200 rounded-lg shadow-sm" style={{ height: '100%', minHeight: '100%' }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-t-lg flex-shrink-0">
        <div className="flex items-center gap-2">
          <SparklesIcon className="w-5 h-5" />
          <div>
            <h3 className="font-semibold">Course Assistant</h3>
            <p className="text-xs text-primary-100">{courseTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Manual Connection Toggle */}
          <button
            onClick={() => {
              if (manualConnection) {
                // Manual disconnect
                setManualDisconnect(true);
                if (wsRef.current) {
                  wsRef.current.close();
                }
                setManualConnection(false);
                setConnectionStatus('disconnected');
              } else {
                // Manual connect
                setManualDisconnect(false);
                setManualConnection(true);
              }
            }}
            className={`px-2 py-1 text-xs rounded transition-colors ${
              manualConnection 
                ? 'bg-red-500 hover:bg-red-600 text-white' 
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
            title={manualConnection ? 'Disconnect WebSocket' : 'Connect WebSocket'}
          >
            {manualConnection ? 'Disconnect' : 'Connect'}
          </button>
          
          {/* Connection Status */}
          <div className="flex items-center gap-1 text-xs">
            <WifiIcon className={`w-3 h-3 ${getConnectionStatusColor()}`} />
            <span className={getConnectionStatusColor()}>
              {getConnectionStatusText()}
            </span>
          </div>
          
          {/* Download Button */}
          {hasAccess && (
            <button
              onClick={handleDownload}
              className="p-1 text-white hover:text-gray-200 transition-colors"
              title="Download PDF"
            >
              <ArrowDownTrayIcon className="w-4 h-4" />
            </button>
          )}
          
          {/* Clear Chat */}
          <button
            onClick={clearChat}
            className="p-1 text-white hover:text-gray-200 transition-colors"
            title="Clear Chat"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Connection Status */}
      <div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-600">AI Processing Time:</span>
          <span className="text-xs text-blue-600 font-medium">up to 1 minute</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatbotMessages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-sm">Ask me anything about this course!</p>
            <p className="text-xs mt-1">I can help you understand concepts, find specific topics, and answer questions.</p>
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-800">
                <strong>⏱️ Processing Time:</strong> AI responses can take up to 1 minute for comprehensive analysis.
              </p>
              <p className="text-xs text-blue-700 mt-1">
                You'll see real-time progress updates during processing.
              </p>
            </div>
          </div>
        ) : (
          chatbotMessages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 ${
                  msg.type === 'user'
                    ? 'bg-primary-600 text-white'
                    : msg.isError
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <div className="flex items-start gap-2">
                  {msg.type === 'bot' && !msg.isError && (
                    <SparklesIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  )}
                  {msg.type === 'bot' && msg.isError && (
                    <ExclamationTriangleIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  )}
                  {msg.type === 'user' && (
                    <UserIcon className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    <div className={`text-xs mt-1 flex items-center gap-2 ${
                      msg.type === 'user' ? 'text-primary-100' : 'text-gray-500'
                    }`}>
                      <span>{formatTime(msg.timestamp)}</span>
                      {msg.chunksUsed && (
                        <span className="text-xs bg-gray-200 text-gray-600 px-1 rounded">
                          {msg.chunksUsed} sources
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
        
        {/* Loading/Progress Indicator */}
        {(chatbotLoading || progress > 0) && (
          <div className="flex justify-start">
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 max-w-xs">
              <div className="flex items-center gap-2">
                <LoadingSpinner size="sm" />
                <div className="flex flex-col">
                  <span className="text-sm text-blue-800 font-medium">
                    {progressMessage || 'AI is thinking...'}
                  </span>
                  {progress > 0 && (
                    <div className="flex flex-col mt-1">
                      <div className="w-32 bg-blue-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-blue-600 mt-1">
                        {progress}% complete • Expected: up to 1 minute
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 flex-shrink-0">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={hasAccess ? "Ask about the course content... (Processing takes up to 1 minute)" : "Purchase course to access chatbot"}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
            disabled={chatbotLoading || !hasAccess}
          />
          <Button
            type="submit"
            disabled={!message.trim() || chatbotLoading || !hasAccess}
            size="sm"
            className="px-3"
          >
            <PaperAirplaneIcon className="w-4 h-4" />
          </Button>
        </form>
        
        {!hasAccess && (
          <p className="text-xs text-gray-500 mt-2 text-center">
            Purchase this course to access the AI assistant
          </p>
        )}
      </div>
    </div>
  );
};

export default EnhancedCourseChatbot;
