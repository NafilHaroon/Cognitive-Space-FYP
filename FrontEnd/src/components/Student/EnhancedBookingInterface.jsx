import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon, 
  CurrencyDollarIcon, 
  CheckIcon, 
  XMarkIcon, 
  ExclamationTriangleIcon, 
  ArrowRightIcon
} from '@heroicons/react/24/outline';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Calendar from '../ui/Calendar';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import moment from 'moment';

const EnhancedBookingInterface = ({ professionalId, professionalName }) => {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [allSlots, setAllSlots] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [professionalInfo, setProfessionalInfo] = useState(null);
  const [nextAvailableDate, setNextAvailableDate] = useState('');
  const [timeFilteringInfo, setTimeFilteringInfo] = useState(null);

  useEffect(() => {
    if (professionalId) {
      loadProfessionalInfo();
      findNextAvailableDate();
    }
  }, [professionalId]);

  useEffect(() => {
    if (selectedDate) {
      loadAllSlots();
    }
  }, [selectedDate, professionalId]);

  const loadProfessionalInfo = async () => {
    try {
      console.log('🔍 Loading professional info for:', professionalId);
      const response = await api.get(`/availability/${professionalId}`);
      console.log('✅ Professional info response:', response.data);
      if (response.data) {
        console.log('🔍 PROFESSIONAL INFO STRUCTURE:', {
          professionalInfo: response.data,
          availability: response.data.availability,
          hourlyRate: response.data.availability?.hourly_rate,
          oneHourRate: response.data.availability?.oneHourRate
        });
        setProfessionalInfo(response.data);
      }
    } catch (error) {
      console.error('❌ Failed to load professional info:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
    }
  };

  const findNextAvailableDate = async () => {
    try {
      console.log('🔍 Finding next available date for:', professionalId);
      const today = moment();
      const maxDate = moment().add(3, 'months');
      
      // Check the next 30 days for availability
      for (let i = 0; i < 30; i++) {
        const checkDate = today.clone().add(i, 'days');
        if (checkDate.isAfter(maxDate)) break;
        
        try {
          console.log(`🔍 Checking availability for: ${checkDate.format('YYYY-MM-DD')}`);
          const response = await api.get(`/availability/${professionalId}/all-slots/${checkDate.format('YYYY-MM-DD')}`);
          console.log(`✅ Availability response for ${checkDate.format('YYYY-MM-DD')}:`, response.data);
          
          if (response.data && response.data.allSlots) {
            const availableSlots = response.data.allSlots.filter(slot => slot.isAvailable);
            console.log(`📊 Available slots for ${checkDate.format('YYYY-MM-DD')}:`, availableSlots.length);
            
            if (availableSlots.length > 0) {
              console.log(`✅ Found available date: ${checkDate.format('YYYY-MM-DD')}`);
              setNextAvailableDate(checkDate.format('YYYY-MM-DD'));
              if (!selectedDate) {
                setSelectedDate(checkDate.format('YYYY-MM-DD'));
              }
              break;
            }
          }
        } catch (error) {
          console.error(`❌ Failed to check availability for ${checkDate.format('YYYY-MM-DD')}:`, error);
          console.error('❌ Error response:', error.response?.data);
          console.error('❌ Error status:', error.response?.status);
        }
      }
    } catch (error) {
      console.error('❌ Failed to find next available date:', error);
    }
  };

  const loadAllSlots = async () => {
    if (!selectedDate || !professionalId) return;

    setIsLoading(true);
    try {
      console.log('🕐 Loading slots for:', { professionalId, selectedDate });
      const response = await api.get(`/availability/${professionalId}/all-slots/${selectedDate}`);
      console.log('✅ Slots response:', response.data);
      
      if (response.data) {
        const slots = response.data.allSlots || [];
        setAllSlots(slots);
        
        console.log('🔍 SLOT ANALYSIS:', {
          totalSlots: slots.length,
          availableSlots: slots.filter(slot => slot.isAvailable).length,
          bookedSlots: slots.filter(slot => !slot.isAvailable && !slot.isPastSlot).length,
          pastSlots: slots.filter(slot => slot.isPastSlot).length,
          firstSlot: slots[0],
          slotsWithPastFlag: slots.filter(slot => slot.hasOwnProperty('isPastSlot')),
          allSlots: slots.map(slot => ({
            startTime: slot.startTime,
            isAvailable: slot.isAvailable,
            isPastSlot: slot.isPastSlot,
            hasPastFlag: slot.hasOwnProperty('isPastSlot')
          })),
          currentTime: response.data.currentTime,
          timeFiltering: response.data.timeFiltering
        });
        
        // Show time filtering info if applied
        if (response.data.timeFiltering && response.data.timeFiltering.applied) {
          setTimeFilteringInfo(response.data.timeFiltering);
          const { currentTime, bufferMinutes, filteredOutPastSlots } = response.data.timeFiltering;
          console.log(`Time filtering applied: Current time ${currentTime}, ${bufferMinutes}min buffer, ${filteredOutPastSlots} past slots filtered`);
        } else {
          setTimeFilteringInfo(null);
        }
      } else {
        toast.error('Failed to load time slots');
      }
    } catch (error) {
      console.error('❌ Failed to load all slots:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      // Check if this is an authentication error
      if (error.response?.status === 401) {
        console.error('🚨 Authentication error detected in booking interface');
        toast.error('Authentication failed. Please log in again.');
        return;
      }
      
      toast.error('Failed to load time slots');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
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
      console.log('📅 Creating booking for:', { professionalId, selectedDate, selectedTime });
      const response = await api.post('/bookings', {
        professional_id: professionalId,
        date: selectedDate,
        time: selectedTime,
        duration: 60 // 1-hour session
      });

      if (response.data) {
        toast.success('Time slot validated successfully! Please complete payment to confirm.');
        console.log('✅ Booking validated:', response.data);
        // Redirect to payment page with booking data
        navigate(`/payment/appointment-checkout/${response.data.booking.id}`, {
          state: {
            booking: response.data.booking,
            professional: response.data.booking.professional
          }
        });
      }
    } catch (error) {
      console.error('❌ Failed to create booking:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      // Check if this is an authentication error
      if (error.response?.status === 401) {
        console.error('🚨 Authentication error detected during booking creation');
        toast.error('Authentication failed. Please log in again.');
        return;
      }
      const errorMessage = error.response?.data?.error || 'Failed to create booking';
      
      // Handle specific conflict errors with better messaging
      if (error.response?.status === 409) {
        if (errorMessage.includes('already booked')) {
          toast.error('This time slot was just booked by another user. Please select a different time.');
        } else if (errorMessage.includes('overlaps')) {
          toast.error('This time slot overlaps with an existing booking. Please select a different time.');
        } else if (errorMessage.includes('currently being booked')) {
          toast.error('This time slot is currently being booked by another user. Please try again in a moment.');
        } else {
          toast.error(errorMessage);
        }
      } else {
        toast.error(errorMessage);
      }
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
    const slot = allSlots.find(s => s.startTime === selectedTime);
    return slot ? slot.price : null;
  };

  const getAvailableSlotsCount = () => {
    return allSlots.filter(slot => slot.isAvailable).length;
  };

  const getBookedSlotsCount = () => {
    // Only count slots that are actually booked, not past slots that are filtered out
    const bookedSlots = allSlots.filter(slot => !slot.isAvailable && !slot.isPastSlot);
    console.log('🔍 BOOKED SLOTS COUNT:', {
      totalSlots: allSlots.length,
      unavailableSlots: allSlots.filter(slot => !slot.isAvailable),
      pastSlots: allSlots.filter(slot => slot.isPastSlot),
      bookedSlots: bookedSlots,
      bookedCount: bookedSlots.length,
      bookedSlotDetails: bookedSlots.map(slot => ({
        startTime: slot.startTime,
        isAvailable: slot.isAvailable,
        isPastSlot: slot.isPastSlot,
        slotDateTime: slot.slotDateTime,
        price: slot.price
      })),
      // Show all slots with their status for debugging
      allSlotsStatus: allSlots.map(slot => ({
        startTime: slot.startTime,
        isAvailable: slot.isAvailable,
        isPastSlot: slot.isPastSlot,
        reason: !slot.isAvailable ? (slot.isPastSlot ? 'past-slot' : 'within-1h-buffer') : 'available'
      }))
    });
    return bookedSlots.length;
  };

  const getTotalSlotsCount = () => {
    return allSlots.length;
  };

  return (
    <Card className="max-w-6xl mx-auto">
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
                ${professionalInfo.availability?.oneHourRate || professionalInfo.availability?.hourly_rate || 'N/A'}/hr
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Calendar Section */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-4">
            <CalendarIcon className="inline w-5 h-5 mr-2" />
            Select Date
          </label>
          
          {nextAvailableDate && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center">
                <CheckIcon className="w-5 h-5 text-green-600 mr-2" />
                <span className="text-sm text-green-800">
                  Next available date: <strong>{moment(nextAvailableDate).format('MMMM D, YYYY')}</strong>
                </span>
              </div>
            </div>
          )}

          {timeFilteringInfo && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center">
                <ClockIcon className="w-5 h-5 text-blue-600 mr-2" />
                <div className="text-sm text-blue-800">
                  <p><strong>Time filtering applied for today</strong></p>
                  <p>Current time: {timeFilteringInfo.currentTime} | Showing slots from {moment().add(timeFilteringInfo.bufferMinutes, 'minutes').format('h:mm A')} onwards</p>
                  {timeFilteringInfo.filteredOutPastSlots > 0 && (
                    <p className="text-xs text-blue-600 mt-1">
                      {timeFilteringInfo.filteredOutPastSlots} past slots filtered out
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <Calendar
            selectedDate={selectedDate}
            onDateSelect={handleDateChange}
            professionalId={professionalId}
            minDate={getMinDate()}
            maxDate={getMaxDate()}
            className="w-full"
          />
        </div>

        {/* Time Selection Section */}
        <div>
          {selectedDate && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-gray-700">
                  <ClockIcon className="inline w-5 h-5 mr-2" />
                  Select Time
                </label>
                {allSlots.length > 0 && (
                  <div className="flex space-x-4 text-sm text-gray-600">
                    <span className="flex items-center">
                      <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                      {getAvailableSlotsCount()} Available
                    </span>
                    <span className="flex items-center">
                      <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                      {getBookedSlotsCount()} Booked
                    </span>
                  </div>
                )}
              </div>
              
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                  <p className="text-gray-600">Loading time slots...</p>
                </div>
              ) : allSlots.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <ClockIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No time slots available for this date</p>
                  <p className="text-sm">Try selecting a different date</p>
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  <div className="grid grid-cols-2 gap-3">
                    {allSlots.map((slot, index) => {
                      const isSelected = selectedTime === slot.startTime;
                      const isAvailable = slot.isAvailable;
                      
                      return (
                        <button
                          key={index}
                          onClick={() => isAvailable ? handleTimeSelect(slot.startTime) : null}
                          disabled={!isAvailable}
                          className={`
                            p-3 text-center rounded-lg border-2 transition-all relative
                            ${isSelected && isAvailable
                              ? 'border-primary-500 bg-primary-50 text-primary-700'
                              : isAvailable
                              ? 'border-gray-200 hover:border-primary-300 hover:bg-gray-50 text-gray-700'
                              : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                            }
                          `}
                        >
                          <div className="font-medium">{formatTime(slot.startTime)}</div>
                          <div className="text-sm text-gray-600">${slot.price}</div>
                          {!isAvailable && (
                            <div className="absolute top-1 right-1">
                              <XMarkIcon className="w-4 h-4 text-red-500" />
                            </div>
                          )}
                          {isSelected && isAvailable && (
                            <div className="absolute top-1 right-1">
                              <CheckIcon className="w-4 h-4 text-primary-600" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Session Summary */}
      {selectedTime && (
        <div className="mt-6 p-4 bg-primary-50 border border-primary-200 rounded-lg">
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
      <div className="mt-6">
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
              <ArrowRightIcon className="w-5 h-5 ml-2" />
            </>
          )}
        </Button>
      </div>

      {/* Info */}
      <div className="mt-4 text-center text-sm text-gray-500">
        <p>You'll be redirected to complete payment after booking</p>
        <p>Your session will be confirmed once payment is completed</p>
      </div>
    </Card>
  );
};

export default EnhancedBookingInterface;