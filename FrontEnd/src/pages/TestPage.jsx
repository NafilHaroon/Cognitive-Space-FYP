import React from 'react';
import { useSelector } from 'react-redux';

const TestPage = () => {
  const authState = useSelector((state) => state.auth);

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white p-8 rounded-lg shadow-lg max-w-md w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Test Page</h1>
        <p className="text-gray-600 mb-4">This is a test page to check if React and Redux are working.</p>
        
        <div className="bg-gray-50 p-4 rounded-lg">
          <h2 className="text-lg font-semibold mb-2">Redux Auth State:</h2>
          <pre className="text-sm text-gray-700 overflow-auto">
            {JSON.stringify(authState, null, 2)}
          </pre>
        </div>
        
        <div className="mt-4">
          <p className="text-sm text-gray-500">
            If you can see this page and the Redux state above, then React and Redux are working correctly.
          </p>
        </div>
      </div>
    </div>
  );
};

export default TestPage; 