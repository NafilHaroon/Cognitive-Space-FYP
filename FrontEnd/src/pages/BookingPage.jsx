import React from 'react';
import { useParams } from 'react-router-dom';

const BookingPage = () => {
  const { professionalId } = useParams();

  return (
    <div className="container mx-auto px-6 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Book Appointment</h1>
      <div className="card">
        <p className="text-center text-gray-600">
          Booking functionality will be implemented here.
        </p>
        <p className="text-center text-sm text-gray-500 mt-2">
          Professional ID: {professionalId}
        </p>
      </div>
    </div>
  );
};

export default BookingPage;
