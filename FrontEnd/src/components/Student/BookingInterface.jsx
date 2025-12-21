import React, { useState, useEffect } from 'react';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon,
  CurrencyDollarIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { toast } from 'react-hot-toast';

const BookingInterface = ({ professionalId, professionalName }) => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [professionalInfo, setProfessionalInfo] = useState(null);

  useEffect(() => {
    if (professionalId) {
      loadProfessionalInfo();
    }
  }, [professionalId]);

  useEffect(() => {
    if (selectedDate) {
      loadAvailableSlots();
    }
  }, [selectedDate, professionalId]);

  const loadProfessionalInfo = async () => {
    try {
      const response = await fetch(`/api/availability/${professionalId}`);
      if (response.ok) {
        const data = await response.json();
        setProfessionalInfo(data);
      }
    } catch (error) {
      console.error('Failed to load professional info:', error);
    }
  };

  const loadAvailableSlots = async () => {
    if (!selectedDate || !professionalId) return;

    setIsLoading(true);
    try {
      const response = await fetch(`/api/availability/${professionalId}/slots/${selectedDate}`);
      if (response.ok) {
        const data = await response.json();
        setAvailableSlots(data.availableSlots || []);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to load available slots');
      }
    } catch (error) {
      console.error('Failed to load available slots:', error);
      toast.error('Failed to load available slots');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
    setSelectedTime(''); // Reset time when date changes
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
  };

  const handleBooking = async () => {
    if (!selectedDate || !selectedTime) {
      toast.error('Please select a date and time');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          professional_id: professionalId,
          date: selectedDate,
          time: selectedTime,
          duration: 60 // 1-hour session
        })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success('Booking created successfully! Please complete payment to confirm.');
        
        // Redirect to payment or show payment modal
        // For now, just show success message
        console.log('Booking created:', data);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to create booking');
      }
    } catch (error) {
      console.error('Failed to create booking:', error);
      toast.error('Failed to create booking');
    } finally {
      setIsLoading(false);
    }
  };

  // Get minimum date (today)
  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Get maximum date (3 months from now)
  const getMaxDate = () => {
    const maxDate = new Date();
    maxDate.setMonth(maxDate.getMonth() + 3);
    return maxDate.toISOString().split('T')[0];
  };

  const formatTime = (time) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getSelectedSlotPrice = () => {
    if (!selectedTime || !professionalInfo) return null;
    const slot = availableSlots.find(s => s.startTime === selectedTime);
    return slot ? slot.price : null;
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Book Appointment</h2>
        <p className="text-gray-600">Schedule a session with {professionalName}</p>
      </div>

      {professionalInfo && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <UserIcon className="w-8 h-8 text-primary-600" />
              <div>
                <h3 className="font-medium text-gray-900">{professionalInfo.professional.name}</h3>
                <p className="text-sm text-gray-600">Professional</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Hourly Rate</p>
              <p className="text-lg font-bold text-primary-600">
                ${professionalInfo.availability.hourly_rate}/hr
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {/* Date Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CalendarIcon className="inline w-5 h-5 mr-2" />
            Select Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            min={getMinDate()}
            max={getMaxDate()}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            required
          />
        </div>

        {/* Time Selection */}
        {selectedDate && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <ClockIcon className="inline w-5 h-5 mr-2" />
              Select Time
            </label>
            
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                <p className="text-gray-600">Loading available slots...</p>
              </div>
            ) : availableSlots.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <ClockIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>No available slots for this date</p>
                <p className="text-sm">Try selecting a different date</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {availableSlots.map((slot, index) => (
                  <button
                    key={index}
                    onClick={() => handleTimeSelect(slot.startTime)}
                    className={`p-3 text-center rounded-lg border-2 transition-all ${
                      selectedTime === slot.startTime
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium">{formatTime(slot.startTime)}</div>
                    <div className="text-sm text-gray-600">${slot.price}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Session Summary */}
        {selectedTime && (
          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
            <h3 className="font-medium text-primary-900 mb-3">Session Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Date:</span>
                <span className="font-medium">
                  {new Date(selectedDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Time:</span>
                <span className="font-medium">{formatTime(selectedTime)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium">60 minutes</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Price:</span>
                <span className="font-bold text-primary-600">${getSelectedSlotPrice()}</span>
              </div>
            </div>
          </div>
        )}

        {/* Book Button */}
        <div className="pt-4">
          <Button
            onClick={handleBooking}
            disabled={!selectedDate || !selectedTime || isLoading}
            className="w-full"
            size="lg"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Creating Booking...
              </div>
            ) : (
              <>
                <CheckIcon className="w-5 h-5 mr-2" />
                Book Appointment
              </>
            )}
          </Button>
        </div>

        {/* Info */}
        <div className="text-center text-sm text-gray-500">
          <p>You'll be redirected to complete payment after booking</p>
          <p>Your session will be confirmed once payment is completed</p>
        </div>
      </div>
    </Card>
  );
};

export default BookingInterface;
