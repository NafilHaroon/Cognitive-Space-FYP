import React from 'react';
import { useSelector } from 'react-redux';

const DebugDashboard = () => {
  const auth = useSelector((state) => state.auth);
  const courses = useSelector((state) => state.courses);
  const bookings = useSelector((state) => state.bookings);
  const admin = useSelector((state) => state.admin);
  const payments = useSelector((state) => state.payments);

  return (
    <div className="p-4 bg-gray-100">
      <h2 className="text-lg font-bold mb-4">Debug Dashboard State</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded">
          <h3 className="font-semibold mb-2">Auth State</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(auth, null, 2)}
          </pre>
        </div>
        
        <div className="bg-white p-4 rounded">
          <h3 className="font-semibold mb-2">Courses State</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(courses, null, 2)}
          </pre>
        </div>
        
        <div className="bg-white p-4 rounded">
          <h3 className="font-semibold mb-2">Bookings State</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(bookings, null, 2)}
          </pre>
        </div>
        
        <div className="bg-white p-4 rounded">
          <h3 className="font-semibold mb-2">Admin State</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(admin, null, 2)}
          </pre>
        </div>
        
        <div className="bg-white p-4 rounded">
          <h3 className="font-semibold mb-2">Payments State</h3>
          <pre className="text-xs overflow-auto">
            {JSON.stringify(payments, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default DebugDashboard; 