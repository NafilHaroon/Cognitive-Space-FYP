import React, { useState, useEffect } from 'react';
import { 
  CalendarIcon, 
  ClockIcon, 
  CurrencyDollarIcon,
  PlusIcon,
  TrashIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import Button from '../ui/Button';
import Card from '../ui/Card';
import { toast } from 'react-hot-toast';

const AvailabilityManager = () => {
  const [availability, setAvailability] = useState([]);
  const [hourlyRate, setHourlyRate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isActive, setIsActive] = useState(true);

  const daysOfWeek = [
    { value: 0, label: 'Sunday' },
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' }
  ];

  useEffect(() => {
    loadCurrentAvailability();
  }, []);

  const loadCurrentAvailability = async () => {
    try {
      const response = await fetch('/api/availability/current', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAvailability(data.availability || []);
        setHourlyRate(data.hourly_rate?.toString() || '');
        setIsActive(data.is_active !== false);
      }
    } catch (error) {
      console.error('Failed to load availability:', error);
    }
  };

  const addTimeSlot = () => {
    setAvailability([
      ...availability,
      {
        dayOfWeek: 1, // Monday default
        startTime: '09:00',
        endTime: '17:00'
      }
    ]);
  };

  const removeTimeSlot = (index) => {
    setAvailability(availability.filter((_, i) => i !== index));
  };

  const updateTimeSlot = (index, field, value) => {
    const updatedSlots = [...availability];
    updatedSlots[index] = { ...updatedSlots[index], [field]: value };
    setAvailability(updatedSlots);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!hourlyRate || parseFloat(hourlyRate) <= 0) {
      toast.error('Please set a valid hourly rate');
      return;
    }

    if (availability.length === 0) {
      toast.error('Please add at least one availability slot');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/availability/set', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          availability,
          hourlyRate: parseFloat(hourlyRate)
        })
      });

      if (response.ok) {
        toast.success('Availability updated successfully!');
        await loadCurrentAvailability();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update availability');
      }
    } catch (error) {
      console.error('Failed to update availability:', error);
      toast.error('Failed to update availability');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleAvailability = async () => {
    try {
      const response = await fetch('/api/availability/toggle', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ isActive: !isActive })
      });

      if (response.ok) {
        setIsActive(!isActive);
        toast.success(`Availability ${!isActive ? 'activated' : 'deactivated'} successfully!`);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to toggle availability');
      }
    } catch (error) {
      console.error('Failed to toggle availability:', error);
      toast.error('Failed to toggle availability');
    }
  };

  return (
    <Card className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manage Availability</h2>
          <p className="text-gray-600">Set your available time slots and hourly rate for appointments</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            isActive 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {isActive ? 'Active' : 'Inactive'}
          </span>
          
          <Button
            onClick={toggleAvailability}
            variant={isActive ? 'outline' : 'primary'}
            size="sm"
          >
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Hourly Rate */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CurrencyDollarIcon className="inline w-5 h-5 mr-2" />
            Hourly Rate (USD)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={hourlyRate}
            onChange={(e) => setHourlyRate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="50.00"
            required
          />
          <p className="text-sm text-gray-500 mt-1">
            Students will be charged based on session duration
          </p>
        </div>

        {/* Availability Slots */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <label className="block text-sm font-medium text-gray-700">
              <CalendarIcon className="inline w-5 h-5 mr-2" />
              Available Time Slots
            </label>
            <Button
              type="button"
              onClick={addTimeSlot}
              variant="outline"
              size="sm"
            >
              <PlusIcon className="w-4 h-4 mr-2" />
              Add Slot
            </Button>
          </div>

          {availability.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <CalendarIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No availability slots set</p>
              <p className="text-sm">Click "Add Slot" to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {availability.map((slot, index) => (
                <div key={index} className="flex items-center space-x-4 p-4 border border-gray-200 rounded-lg">
                  {/* Day of Week */}
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Day</label>
                    <select
                      value={slot.dayOfWeek}
                      onChange={(e) => updateTimeSlot(index, 'dayOfWeek', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      {daysOfWeek.map(day => (
                        <option key={day.value} value={day.value}>
                          {day.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Start Time */}
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateTimeSlot(index, 'startTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      required
                    />
                  </div>

                  {/* End Time */}
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateTimeSlot(index, 'endTime', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      required
                    />
                  </div>

                  {/* Remove Button */}
                  <div className="flex items-end">
                    <Button
                      type="button"
                      onClick={() => removeTimeSlot(index)}
                      variant="outline"
                      size="sm"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-gray-200">
          <Button
            type="submit"
            disabled={isLoading || availability.length === 0}
            className="min-w-[120px]"
          >
            {isLoading ? (
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Saving...
              </div>
            ) : (
              <>
                <CheckIcon className="w-4 h-4 mr-2" />
                Save Availability
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Preview */}
      {availability.length > 0 && hourlyRate && (
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-medium text-gray-900 mb-3">Preview</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Hourly Rate:</p>
              <p className="font-medium">${parseFloat(hourlyRate).toFixed(2)}/hour</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">30-min Session:</p>
              <p className="font-medium">${(parseFloat(hourlyRate) / 2).toFixed(2)}</p>
            </div>
          </div>
          
          <div className="mt-4">
            <p className="text-sm text-gray-600 mb-2">Available Days:</p>
            <div className="flex flex-wrap gap-2">
              {availability.map((slot, index) => {
                const day = daysOfWeek.find(d => d.value === slot.dayOfWeek);
                return (
                  <span
                    key={index}
                    className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm"
                  >
                    {day?.label} {slot.startTime}-{slot.endTime}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};

export default AvailabilityManager;
