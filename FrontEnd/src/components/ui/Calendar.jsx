import React, { useState, useEffect } from 'react';
import { 
  ChevronLeftIcon, 
  ChevronRightIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';
import moment from 'moment';
import api from '../../services/api';

const Calendar = ({ 
  selectedDate, 
  onDateSelect, 
  professionalId, 
  minDate, 
  maxDate,
  className = "" 
}) => {
  const [currentMonth, setCurrentMonth] = useState(moment());
  const [availabilityData, setAvailabilityData] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (professionalId) {
      loadAvailabilityData();
    }
  }, [professionalId, currentMonth]);

  const loadAvailabilityData = async () => {
    if (!professionalId) return;
    
    setLoading(true);
    try {
      const startOfMonth = currentMonth.clone().startOf('month');
      const endOfMonth = currentMonth.clone().endOf('month');
      
      // Get all days in the month
      const daysInMonth = [];
      let current = startOfMonth.clone();
      while (current.isSameOrBefore(endOfMonth)) {
        daysInMonth.push(current.format('YYYY-MM-DD'));
        current.add(1, 'day');
      }

      // Check each day for availability (parallel requests for better performance)
      const availabilityMap = {};
      
      // Use Promise.allSettled to make parallel requests
      const promises = daysInMonth.map(async (date) => {
        try {
          const response = await api.get(`/availability/${professionalId}/all-slots/${date}`, {
            timeout: 5000 // Reduce timeout to 5 seconds
          });
          const data = response.data;
          const allSlots = data.allSlots || [];
          
          // Determine availability status
          console.log(`🔍 CALENDAR AVAILABILITY CHECK for ${date}:`, {
            allSlots: allSlots.length,
            availableSlots: allSlots.filter(slot => slot.isAvailable).length,
            firstSlot: allSlots[0],
            responseData: data
          });
          
          if (allSlots.length === 0) {
            return { date, status: 'no-availability' };
          } else if (allSlots.every(slot => !slot.isAvailable)) {
            return { date, status: 'fully-booked' };
          } else {
            return { date, status: 'available' };
          }
        } catch (error) {
          // Silently fail for individual date requests
          return { date, status: 'no-availability' };
        }
      });

      const results = await Promise.allSettled(promises);
      results.forEach((result) => {
        if (result.status === 'fulfilled') {
          availabilityMap[result.value.date] = result.value.status;
        }
      });
      
      console.log('🔍 CALENDAR AVAILABILITY MAP:', availabilityMap);
      setAvailabilityData(availabilityMap);
    } catch (error) {
      console.error('Failed to load availability data:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (direction) => {
    setCurrentMonth(prev => prev.clone().add(direction, 'month'));
  };

  const getDaysInMonth = () => {
    const startOfMonth = currentMonth.clone().startOf('month');
    const endOfMonth = currentMonth.clone().endOf('month');
    const startOfWeek = startOfMonth.clone().startOf('week');
    const endOfWeek = endOfMonth.clone().endOf('week');

    const days = [];
    let current = startOfWeek.clone();

    while (current.isSameOrBefore(endOfWeek)) {
      days.push(current.clone());
      current.add(1, 'day');
    }

    return days;
  };

  const isToday = (day) => {
    return day.isSame(moment(), 'day');
  };

  const isSelected = (day) => {
    return selectedDate && day.isSame(moment(selectedDate), 'day');
  };

  const getAvailabilityStatus = (day) => {
    return availabilityData[day.format('YYYY-MM-DD')] || 'no-availability';
  };

  const isDisabled = (day) => {
    const today = moment();
    const min = minDate ? moment(minDate) : today;
    const max = maxDate ? moment(maxDate) : today.clone().add(1, 'year');
    
    return day.isBefore(min, 'day') || day.isAfter(max, 'day');
  };

  const handleDateClick = (day) => {
    const status = getAvailabilityStatus(day);
    const isDayDisabled = isDisabled(day);
    const canSelect = !isDayDisabled && (status === 'available' || status === 'fully-booked' || status === 'no-availability');
    
    console.log(`🔍 CALENDAR DATE CLICK:`, {
      date: day.format('YYYY-MM-DD'),
      status: status,
      isDisabled: isDayDisabled,
      canSelect: canSelect,
      reason: isDayDisabled ? 'date-disabled' : 
              status === 'available' ? 'available' :
              status === 'fully-booked' ? 'fully-booked' :
              status === 'no-availability' ? 'no-availability-yet' : 'unknown'
    });
    
    // Allow selection for any non-disabled date (even if availability data isn't loaded yet)
    if (!isDayDisabled) {
      onDateSelect(day.format('YYYY-MM-DD'));
    }
  };

  const days = getDaysInMonth();
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className={`bg-white rounded-lg border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <button
          onClick={() => navigateMonth(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
        </button>
        
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <CalendarIcon className="w-5 h-5 mr-2" />
          {currentMonth.format('MMMM YYYY')}
        </h3>
        
        <button
          onClick={() => navigateMonth(1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRightIcon className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Week Days Header */}
      <div className="grid grid-cols-7 border-b border-gray-200">
        {weekDays.map((day) => (
          <div key={day} className="p-3 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const isCurrentMonth = day.isSame(currentMonth, 'month');
          const isDayToday = isToday(day);
          const isDaySelected = isSelected(day);
          const availabilityStatus = getAvailabilityStatus(day);
          const isDayDisabled = isDisabled(day);

          // Determine styling based on availability status
          const getDayStyling = () => {
            if (isDayDisabled) {
              return 'cursor-not-allowed bg-gray-50 text-gray-400';
            }
            
            if (isDaySelected) {
              return 'bg-blue-500 text-white font-semibold shadow-lg';
            }
            
            if (isDayToday) {
              return 'bg-blue-100 text-blue-700 font-semibold border-2 border-blue-300';
            }
            
            if (!isCurrentMonth) {
              return 'text-gray-400 hover:bg-gray-50';
            }
            
            switch (availabilityStatus) {
              case 'available':
                return 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200 cursor-pointer';
              case 'fully-booked':
                return 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 cursor-pointer';
              case 'no-availability':
              default:
                return 'bg-gray-100 text-gray-500 hover:bg-gray-200 cursor-pointer';
            }
          };

          return (
            <button
              key={index}
              onClick={() => handleDateClick(day)}
              disabled={isDayDisabled}
              className={`
                p-3 text-center text-sm transition-all duration-200 relative rounded-lg
                ${getDayStyling()}
              `}
            >
              {day.format('D')}
              
              {/* Status indicators */}
              {isCurrentMonth && !isDayDisabled && (
                <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                  {availabilityStatus === 'available' && (
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  )}
                  {availabilityStatus === 'fully-booked' && (
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                  )}
                  {isDayToday && (
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-center space-x-4 text-xs text-gray-600 flex-wrap">
          <div className="flex items-center">
            <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
            Today
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
            Available
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
            Fully Booked
          </div>
          <div className="flex items-center">
            <div className="w-2 h-2 bg-gray-500 rounded-full mr-2"></div>
            No Availability
          </div>
        </div>
      </div>

      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}
    </div>
  );
};

export default Calendar;
