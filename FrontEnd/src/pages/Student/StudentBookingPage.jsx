import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { fetchAvailableSlots, createBookingThunk } from '../../store/slices/bookingSlice';
import { getActiveBookings } from '../../services/bookingService';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EnhancedBookingInterface from '../../components/Student/EnhancedBookingInterface';
import toast from 'react-hot-toast';
import api from '../../config/api';

const StudentBookingPage = () => {
  const { professionalId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { availableSlots, slotsLoading } = useSelector((state) => state.bookings);
  
  const [professional, setProfessional] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [activeBookings, setActiveBookings] = useState([]);
  const [canBookNew, setCanBookNew] = useState(true);

  useEffect(() => {
    fetchProfessionalDetails();
    checkActiveBookings();
  }, [professionalId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedDate && professionalId) {
      dispatch(fetchAvailableSlots({ professionalId, date: selectedDate }));
    }
  }, [selectedDate, professionalId, dispatch]);

  const fetchProfessionalDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/bookings/professionals/${professionalId}`);
      setProfessional(response.data.professional);
    } catch (error) {
      console.error('Failed to fetch professional details:', error);
      toast.error('Failed to load professional details');
    } finally {
      setLoading(false);
    }
  };

  const checkActiveBookings = async () => {
    try {
      const response = await getActiveBookings();
      setActiveBookings(response.activeBookings);
      setCanBookNew(response.canBookNew);
      
      if (!response.canBookNew) {
        toast.error(response.message);
      }
    } catch (error) {
      console.error('Failed to check active bookings:', error);
      toast.error('Failed to check active bookings');
    }
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setSelectedSlot(null);
  };

  const handleSlotSelect = (slot) => {
    setSelectedSlot(slot);
  };

  const handleBooking = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot');
      return;
    }

    try {
      setBookingLoading(true);
      await dispatch(createBookingThunk({
        professional_id: professionalId,
        date: selectedDate,
        time: selectedSlot.start_time
      })).unwrap();
      
      toast.success('Appointment booked successfully!');
      navigate('/student/bookings');
    } catch (error) {
      const errorMessage = error || 'Failed to book appointment';
      
      // Handle specific conflict errors with better messaging
      if (error.includes('already booked')) {
        toast.error('This time slot was just booked by another user. Please select a different time.');
      } else if (error.includes('overlaps')) {
        toast.error('This time slot overlaps with an existing booking. Please select a different time.');
      } else if (error.includes('currently being booked')) {
        toast.error('This time slot is currently being booked by another user. Please try again in a moment.');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const formatTime = (timeString) => {
    const [hours, minutes] = timeString.split(':').map(Number);
    const time = new Date();
    time.setHours(hours, minutes, 0, 0);
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30); // Allow booking up to 30 days in advance
    return maxDate.toISOString().split('T')[0];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading professional details..." />
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Professional not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Book Appointment</h1>
        <p className="text-primary-100">
          Schedule a session with {professional.name}
        </p>
      </div>

      {/* Active Booking Warning */}
      {!canBookNew && activeBookings.length > 0 && (
        <Card className="p-6 border-orange-200 bg-orange-50">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <XMarkIcon className="w-6 h-6 text-orange-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-medium text-orange-800">Active Booking Required</h3>
              <p className="mt-1 text-sm text-orange-700">
                You have an active booking that needs to be completed before you can book another appointment.
              </p>
              <div className="mt-3 space-y-2">
                {activeBookings.map((booking) => (
                  <div key={booking.id} className="bg-white rounded-lg p-3 border border-orange-200">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{booking.professional.name}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(booking.bookingDateTime).toLocaleDateString()} at{' '}
                          {new Date(booking.bookingDateTime).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </p>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                        {booking.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  onClick={() => navigate('/student/bookings')}
                  className="text-orange-700 border-orange-300 hover:bg-orange-100"
                >
                  View My Bookings
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Professional Details */}
      <Card className="p-6">
        <div className="flex items-center space-x-4">
          <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
            <UserIcon className="w-8 h-8 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{professional.name}</h2>
            <p className="text-gray-600">{professional.email}</p>
            {professional.bio && (
              <p className="text-gray-700 mt-2">{professional.bio}</p>
            )}
          </div>
        </div>
      </Card>

      {/* Date Selection */}
      <Card className={`p-6 ${!canBookNew ? 'opacity-50 pointer-events-none' : ''}`}>
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <CalendarIcon className="w-5 h-5 mr-2" />
          Select Date
        </h3>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
              Choose a date
            </label>
            <input
              type="date"
              id="date"
              value={selectedDate}
              onChange={handleDateChange}
              min={getMinDate()}
              max={getMaxDate()}
              disabled={!canBookNew}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>
          
          {selectedDate && (
            <div className="text-sm text-gray-600">
              <p>Available time slots for {new Date(selectedDate).toLocaleDateString()}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Enhanced Booking Interface */}
      {canBookNew && (
        <EnhancedBookingInterface 
          professionalId={professionalId}
          professionalName={professional.name}
        />
      )}
    </div>
  );
};

export default StudentBookingPage; 