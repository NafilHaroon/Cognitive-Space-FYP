import React, { useState, useEffect } from 'react';
import { WifiIcon, ExclamationTriangleIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

const WebSocketTest = () => {
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [messages, setMessages] = useState([]);
  const [ws, setWs] = useState(null);

  const connectWebSocket = () => {
    try {
      setConnectionStatus('connecting');
      const websocket = new WebSocket('ws://localhost:8000/ws/answer');
      
      websocket.onopen = () => {
        setConnectionStatus('connected');
        setMessages(prev => [...prev, 'WebSocket connected successfully']);
      };

      websocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        setMessages(prev => [...prev, `Received: ${JSON.stringify(data)}`]);
      };

      websocket.onclose = () => {
        setConnectionStatus('disconnected');
        setMessages(prev => [...prev, 'WebSocket disconnected']);
      };

      websocket.onerror = (error) => {
        setConnectionStatus('error');
        setMessages(prev => [...prev, `WebSocket error: ${error}`]);
      };

      setWs(websocket);
    } catch (error) {
      setConnectionStatus('error');
      setMessages(prev => [...prev, `Connection failed: ${error.message}`]);
    }
  };

  const disconnectWebSocket = () => {
    if (ws) {
      ws.close();
      setWs(null);
    }
  };

  const sendTestMessage = () => {
    if (ws && connectionStatus === 'connected') {
      const testMessage = {
        user_query: "Test message",
        pdf_name: "TEST_PDF"
      };
      ws.send(JSON.stringify(testMessage));
      setMessages(prev => [...prev, `Sent: ${JSON.stringify(testMessage)}`]);
    }
  };

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <CheckCircleIcon className="w-5 h-5 text-green-500" />;
      case 'connecting':
        return <WifiIcon className="w-5 h-5 text-yellow-500 animate-pulse" />;
      case 'error':
        return <ExclamationTriangleIcon className="w-5 h-5 text-red-500" />;
      default:
        return <WifiIcon className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">WebSocket Test</h3>
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <span className="text-sm font-medium">{connectionStatus}</span>
        </div>
      </div>
      
      <div className="flex gap-2 mb-4">
        <button
          onClick={connectWebSocket}
          disabled={connectionStatus === 'connected' || connectionStatus === 'connecting'}
          className="px-3 py-1 bg-blue-600 text-white rounded text-sm disabled:bg-gray-400"
        >
          Connect
        </button>
        <button
          onClick={disconnectWebSocket}
          disabled={connectionStatus === 'disconnected'}
          className="px-3 py-1 bg-red-600 text-white rounded text-sm disabled:bg-gray-400"
        >
          Disconnect
        </button>
        <button
          onClick={sendTestMessage}
          disabled={connectionStatus !== 'connected'}
          className="px-3 py-1 bg-green-600 text-white rounded text-sm disabled:bg-gray-400"
        >
          Send Test
        </button>
      </div>

      <div className="bg-gray-100 rounded p-3 max-h-64 overflow-y-auto">
        <h4 className="text-sm font-medium mb-2">Messages:</h4>
        {messages.map((msg, index) => (
          <div key={index} className="text-xs mb-1">
            {msg}
          </div>
        ))}
      </div>
    </div>
  );
};

export default WebSocketTest;
