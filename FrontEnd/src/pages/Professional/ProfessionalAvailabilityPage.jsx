import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { 
  CalendarIcon, 
  ClockIcon, 
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DocumentDuplicateIcon,
  ArrowPathIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline';
import moment from 'moment';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import VerificationCheck from '../../components/Auth/VerificationCheck';
import toast from 'react-hot-toast';
import api from '../../services/api';

const ProfessionalAvailabilityPage = () => {
  const { userData } = useSelector((state) => state.auth);
  const [availability, setAvailability] = useState({});
  const [hourlyRate, setHourlyRate] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedDays, setExpandedDays] = useState({
    sunday: false,
    monday: false,
    tuesday: false,
    wednesday: false,
    thursday: false,
    friday: false,
    saturday: false
  });
  const [hoveredDay, setHoveredDay] = useState(null);

  const days = [
    { key: 'sunday', label: 'Sunday', dayOfWeek: 0 },
    { key: 'monday', label: 'Monday', dayOfWeek: 1 },
    { key: 'tuesday', label: 'Tuesday', dayOfWeek: 2 },
    { key: 'wednesday', label: 'Wednesday', dayOfWeek: 3 },
    { key: 'thursday', label: 'Thursday', dayOfWeek: 4 },
    { key: 'friday', label: 'Friday', dayOfWeek: 5 },
    { key: 'saturday', label: 'Saturday', dayOfWeek: 6 }
  ];

  // Generate time slots for full 24-hour coverage (1-hour intervals)
  const generateTimeSlots = () => {
    const slots = [];
    const startTime = new Date();
    startTime.setHours(0, 0, 0, 0); // 12:00 AM (midnight)

    for (let i = 0; i < 24; i++) { // 24 one-hour slots
      const time = new Date(startTime.getTime() + i * 60 * 60 * 1000);
      const timeString = time.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      
      slots.push({
        time: timeString,
        value: time.toTimeString().slice(0, 5), // HH:mm format
        hour: time.getHours(),
        minute: time.getMinutes()
      });
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/availability/current`);
      
      console.log('📥 Fetch availability response:', response.data);
      
      // Backend now returns day-based structure, convert to frontend format
      const backendAvailability = response.data.availability || {};
      let frontendAvailability = {};
      
      if (typeof backendAvailability === 'object' && !Array.isArray(backendAvailability)) {
        // New day-based structure: convert to frontend format
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        
        dayNames.forEach(dayName => {
          if (backendAvailability[dayName]) {
            const dayKey = dayName.toLowerCase();
            const daySlots = backendAvailability[dayName];
            frontendAvailability[dayKey] = [];
            
            // Convert time slots to frontend format
            Object.entries(daySlots).forEach(([timeSlot, isAvailable]) => {
              if (isAvailable) {
                // Convert "3:00 PM" to "15:00"
                const time24 = moment(timeSlot, 'h:mm A').format('HH:mm');
                frontendAvailability[dayKey].push({
                  start_time: time24,
                  end_time: moment(time24, 'HH:mm').add(1, 'hour').format('HH:mm')
                });
              }
            });
          }
        });
      } else if (Array.isArray(backendAvailability)) {
        // Old array format: convert to object format
        backendAvailability.forEach(slot => {
          const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
          const dayKey = dayNames[slot.dayOfWeek];
          
          if (!frontendAvailability[dayKey]) {
            frontendAvailability[dayKey] = [];
          }
          
          frontendAvailability[dayKey].push({
            start_time: slot.startTime,
            end_time: slot.endTime
          });
        });
      }
      
      console.log('🔄 Converted frontend availability:', frontendAvailability);
      setAvailability(frontendAvailability);
      setHourlyRate(response.data.hourly_rate || 0);
    } catch (error) {
      console.error('❌ Fetch availability error:', error);
      // Silently handle fetch errors - user can set availability even if fetch fails
    } finally {
      setLoading(false);
    }
  };

  const saveAvailability = async () => {
    try {
      console.log('🔄 Starting save availability...');
      setSaving(true);
      
      // Validate hourly rate
      if (!hourlyRate || hourlyRate <= 0) {
        console.log('❌ Invalid hourly rate:', hourlyRate);
        toast.error('Please enter a valid hourly rate');
        return;
      }
      
      console.log('📊 Current availability state:', availability);
      console.log('💰 Hourly rate:', hourlyRate);
      
      // Convert availability object to day-based format for backend (Flutter-style)
      const dayBasedAvailability = {};
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      
      Object.keys(availability).forEach(dayKey => {
        const daySlots = availability[dayKey];
        
        if (Array.isArray(daySlots) && daySlots.length > 0) {
          const dayName = dayKey.charAt(0).toUpperCase() + dayKey.slice(1); // Capitalize first letter
          dayBasedAvailability[dayName] = {};
          
          // Initialize all time slots as false
          for (let hour = 0; hour < 24; hour++) {
            const time = new Date();
            time.setHours(hour, 0, 0, 0);
            const timeString = time.toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            });
            dayBasedAvailability[dayName][timeString] = false;
          }
          
          // Set selected slots as true
          daySlots.forEach(slot => {
            const time = moment(slot.start_time, 'HH:mm');
            const timeString = time.format('h:mm A');
            dayBasedAvailability[dayName][timeString] = true;
          });
        }
      });
      
      console.log('📤 Sending day-based availability:', dayBasedAvailability);
      
      const response = await api.post('/availability/set', { 
        availability: dayBasedAvailability,
        hourlyRate: parseFloat(hourlyRate)
      });
      
      console.log('✅ Save response:', response.data);
      toast.success('Availability saved successfully!');
      
      // Refresh the availability data to show the saved state
      await fetchAvailability();
    } catch (error) {
      console.error('❌ Save availability error:', error);
      console.error('❌ Error response:', error.response?.data);
      console.error('❌ Error status:', error.response?.status);
      
      if (error.response?.data?.error) {
        toast.error(`Error: ${error.response.data.error}`);
      } else {
        toast.error('Failed to save availability');
      }
    } finally {
      setSaving(false);
    }
  };

  const resetAvailability = () => {
    if (window.confirm('Are you sure you want to reset all availability settings?')) {
      setAvailability({});
      toast.success('Availability reset successfully');
    }
  };

  const toggleDayExpansion = (day) => {
    setExpandedDays(prev => ({
      ...prev,
      [day]: !prev[day]
    }));
  };

  const copyDayToAll = (sourceDay) => {
    const sourceSlots = availability[sourceDay] || [];
    const newAvailability = { ...availability };
    
    days.forEach(day => {
      if (day.key !== sourceDay) {
        newAvailability[day.key] = [...sourceSlots];
      }
    });
    
    setAvailability(newAvailability);
    toast.success(`Copied ${sourceDay} availability to all other days`);
  };

  const isSlotSelected = (day, slot) => {
    const daySlots = availability[day] || [];
    return daySlots.some(s => s.start_time === slot.value);
  };

  const toggleSlot = (day, slot) => {
    const daySlots = availability[day] || [];
    const isSelected = isSlotSelected(day, slot);
    
    let newDaySlots;
    
    if (isSelected) {
      // Remove slot
      newDaySlots = daySlots.filter(s => s.start_time !== slot.value);
    } else {
      // Add slot
      newDaySlots = [
        ...daySlots,
        {
          start_time: slot.value,
          end_time: moment(slot.value, 'HH:mm').add(1, 'hour').format('HH:mm')
        }
      ];
    }
    
    setAvailability(prev => ({
      ...prev,
      [day]: newDaySlots
    }));
  };

  const getSelectedSlotsCount = (day) => {
    return (availability[day] || []).length;
  };

  if (loading) {
    return (
      <VerificationCheck>
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner size="lg" text="Loading availability settings..." />
        </div>
      </VerificationCheck>
    );
  }

  return (
    <VerificationCheck>
      <div className="max-w-4xl mx-auto space-y-6 bg-theme-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">Manage Availability</h1>
            <p className="text-primary-100">
              Set your weekly availability for client bookings
            </p>
          </div>
          <div className="text-right">
            {Object.keys(availability).length > 0 ? (
              <div className="bg-green-500/20 rounded-lg px-4 py-2">
                <p className="text-sm font-medium">Availability Set</p>
                <p className="text-xs opacity-90">
                  {Object.values(availability).reduce((total, daySlots) => 
                    total + (Array.isArray(daySlots) ? daySlots.length : 0), 0
                  )} time slots
                </p>
              </div>
            ) : (
              <div className="bg-red-500/20 rounded-lg px-4 py-2">
                <p className="text-sm font-medium">No Availability Set</p>
                <p className="text-xs opacity-90">Set your schedule below</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hourly Rate Setting */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <CurrencyDollarIcon className="w-5 h-5 mr-2 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Hourly Rate</h2>
        </div>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="hourlyRate" className="block text-sm font-medium text-gray-700 mb-2">
              Set your hourly rate for 1-hour sessions
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-500 sm:text-sm">$</span>
              </div>
              <input
                type="number"
                id="hourlyRate"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(parseFloat(e.target.value) || 0)}
                min="0"
                step="0.01"
                className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500 focus:border-primary-500"
                placeholder="0.00"
              />
            </div>
            <p className="mt-1 text-sm text-gray-500">
              This is the amount you'll charge for each 1-hour session
            </p>
          </div>
        </div>
      </Card>

      {/* Availability Info */}
      <Card className="p-6">
        <div className="flex items-center mb-4">
          <ClockIcon className="w-5 h-5 mr-2 text-primary-600" />
          <h2 className="text-lg font-semibold text-theme-text">Availability Settings</h2>
        </div>
        
        <div className="bg-theme-surface rounded-lg p-4">
          <p className="text-sm text-theme-text">
            <strong>Note:</strong> All sessions are 1-hour appointments. 
            Select the time slots when you're available for bookings. 
            You can select any time slot from 12:00 AM to 11:00 PM.
          </p>
        </div>
      </Card>

      {/* Days */}
      <div className="space-y-4">
        {days.map((day) => {
          const isExpanded = expandedDays[day.key];
          const isHovered = hoveredDay === day.key;
          const shouldShowTimeSlots = isExpanded || isHovered;
          
          return (
            <Card 
              key={day.key} 
              className={`p-6 transition-all duration-300 ease-in-out transform ${
                isHovered ? 'shadow-lg scale-[1.02] bg-gradient-to-r from-blue-50 to-indigo-50' : 'shadow-sm hover:shadow-md'
              }`}
              onMouseEnter={() => setHoveredDay(day.key)}
              onMouseLeave={() => setHoveredDay(null)}
            >
              <div 
                className="flex items-center justify-between mb-4 cursor-pointer transition-all duration-200"
                onClick={() => toggleDayExpansion(day.key)}
              >
                <div className="flex items-center space-x-3">
                  <CalendarIcon className={`w-5 h-5 transition-colors duration-200 ${
                    isHovered ? 'text-primary-600' : 'text-gray-500'
                  }`} />
                  <h3 className={`text-lg font-semibold transition-colors duration-200 ${
                    isHovered ? 'text-primary-700' : 'text-gray-900'
                  }`}>{day.label}</h3>
                  <span className={`text-sm transition-colors duration-200 ${
                    isHovered ? 'text-primary-600' : 'text-gray-500'
                  }`}>
                    ({getSelectedSlotsCount(day.key)} slots selected)
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyDayToAll(day.key);
                    }}
                    disabled={getSelectedSlotsCount(day.key) === 0}
                  >
                    <DocumentDuplicateIcon className="w-4 h-4 mr-1" />
                    Copy to All
                  </Button>
                  
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDayExpansion(day.key);
                    }}
                  >
                    {isExpanded ? (
                      <ChevronUpIcon className="w-4 h-4" />
                    ) : (
                      <ChevronDownIcon className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="overflow-hidden">
                <div 
                  className={`transition-all duration-500 ease-in-out transform ${
                    shouldShowTimeSlots 
                      ? 'max-h-96 opacity-100 translate-y-0' 
                      : 'max-h-0 opacity-0 -translate-y-4'
                  }`}
                  style={{
                    transition: 'max-height 500ms ease-in-out, opacity 500ms ease-in-out, transform 500ms ease-in-out'
                  }}
                >
                  <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2 max-h-96 overflow-y-auto">
                    {timeSlots.map((slot) => {
                      const isSelected = isSlotSelected(day.key, slot);
                      
                      return (
                        <button
                          key={slot.value}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSlot(day.key, slot);
                          }}
                          className={`
                            p-2 rounded-lg border text-left transition-colors duration-200
                            ${isSelected 
                              ? 'bg-theme-primary border-theme-primary text-white' 
                              : 'bg-theme-surface border-theme-border text-theme-text hover:bg-theme-surfaceSecondary'
                            }
                          `}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">{slot.time}</span>
                            {isSelected && (
                              <CheckIcon className="w-3 h-3 text-primary-600" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Action Buttons */}
      <Card className="p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <Button
            onClick={saveAvailability}
            disabled={saving}
            className="flex-1"
          >
            {saving ? (
              <LoadingSpinner size="sm" color="white" />
            ) : (
              'Save Availability'
            )}
          </Button>
          
          <Button
            variant="secondary"
            onClick={resetAvailability}
            className="flex-1"
          >
            <ArrowPathIcon className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </div>
      </Card>

      {/* Summary */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-theme-text mb-4">Availability Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          {days.map((day) => (
            <div key={day.key} className="text-center">
              <p className="text-sm font-medium text-theme-textSecondary">{day.label}</p>
              <p className="text-lg font-bold text-primary-600">
                {getSelectedSlotsCount(day.key)} slots
              </p>
            </div>
          ))}
        </div>
      </Card>
      </div>
    </VerificationCheck>
  );
};

export default ProfessionalAvailabilityPage; 