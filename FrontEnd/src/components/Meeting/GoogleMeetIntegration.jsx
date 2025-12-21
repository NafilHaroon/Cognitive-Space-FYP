import React, { useState } from 'react';
import { 
  VideoCameraIcon, 
  CalendarIcon, 
  ClockIcon,
  UserIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import Button from '../ui/Button';
import Card from '../ui/Card';

const GoogleMeetIntegration = ({ 
  meetingLink, 
  sessionTime, 
  sessionDuration, 
  professionalName, 
  studentName,
  status = 'confirmed',
  onJoinMeeting,
  onSendReminder,
  showReminderButton = false
}) => {
  const [isJoining, setIsJoining] = useState(false);

  const handleJoinMeeting = async () => {
    if (!meetingLink) return;
    
    setIsJoining(true);
    try {
      if (onJoinMeeting) {
        await onJoinMeeting(meetingLink);
      } else {
        window.open(meetingLink, '_blank');
      }
    } catch (error) {
      console.error('Failed to join meeting:', error);
    } finally {
      setIsJoining(false);
    }
  };

  const getStatusInfo = () => {
    switch (status) {
      case 'confirmed':
        return {
          color: 'bg-green-100 text-green-800',
          icon: CheckCircleIcon,
          text: 'Session Confirmed'
        };
      case 'pending':
        return {
          color: 'bg-blue-100 text-blue-800',
          icon: ClockIcon,
          text: 'Awaiting Confirmation'
        };
      case 'completed':
        return {
          color: 'bg-purple-100 text-purple-800',
          icon: CheckCircleIcon,
          text: 'Session Completed'
        };
      case 'cancelled':
        return {
          color: 'bg-red-100 text-red-800',
          icon: ExclamationTriangleIcon,
          text: 'Session Cancelled'
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-800',
          icon: ClockIcon,
          text: 'Unknown Status'
        };
    }
  };

  const formatSessionTime = () => {
    if (!sessionTime) return null;
    
    const date = new Date(sessionTime);
    return {
      date: date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      time: date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    };
  };

  const isSessionTime = () => {
    if (!sessionTime) return false;
    
    const now = new Date();
    const sessionTimeDate = new Date(sessionTime);
    const timeDiff = sessionTimeDate - now;
    const minutesDiff = Math.floor(timeDiff / (1000 * 60));
    
    // Within 15 minutes before or after session time
    return minutesDiff >= -15 && minutesDiff <= 15;
  };

  const canJoinMeeting = () => {
    return meetingLink && 
           status === 'confirmed' && 
           isSessionTime();
  };

  const timeInfo = formatSessionTime();
  const statusInfo = getStatusInfo();
  const StatusIcon = statusInfo.icon;

  if (!meetingLink && !sessionTime) {
    return null;
  }

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <VideoCameraIcon className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Video Session</h3>
            <div className="flex items-center space-x-2 mt-1">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
                <StatusIcon className="w-3 h-3 inline mr-1" />
                {statusInfo.text}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Session Information */}
      {timeInfo && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="flex items-center space-x-2">
            <CalendarIcon className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">{timeInfo.date}</span>
          </div>
          <div className="flex items-center space-x-2">
            <ClockIcon className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">{timeInfo.time}</span>
          </div>
          {sessionDuration && (
            <div className="flex items-center space-x-2">
              <ClockIcon className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">{sessionDuration} minutes</span>
            </div>
          )}
          {professionalName && (
            <div className="flex items-center space-x-2">
              <UserIcon className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">with {professionalName}</span>
            </div>
          )}
          {studentName && (
            <div className="flex items-center space-x-2">
              <UserIcon className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">Student: {studentName}</span>
            </div>
          )}
        </div>
      )}

      {/* Meeting Link */}
      {meetingLink && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Google Meet Link
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={meetingLink}
              readOnly
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm font-mono"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigator.clipboard.writeText(meetingLink)}
            >
              Copy
            </Button>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
        {canJoinMeeting() && (
          <Button
            onClick={handleJoinMeeting}
            disabled={isJoining}
            className="flex-1 sm:flex-none"
            variant="primary"
          >
            <VideoCameraIcon className="w-4 h-4 mr-2" />
            {isJoining ? 'Joining...' : 'Join Meeting'}
          </Button>
        )}

        {showReminderButton && status === 'confirmed' && (
          <Button
            onClick={onSendReminder}
            variant="outline"
            className="flex-1 sm:flex-none"
          >
            <ClockIcon className="w-4 h-4 mr-2" />
            Send Reminder
          </Button>
        )}

        {meetingLink && (
          <Button
            onClick={() => window.open(meetingLink, '_blank')}
            variant="outline"
            className="flex-1 sm:flex-none"
          >
            <VideoCameraIcon className="w-4 h-4 mr-2" />
            Open in New Tab
          </Button>
        )}
      </div>

      {/* Session Time Alert */}
      {sessionTime && !isSessionTime() && status === 'confirmed' && (
        <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <ClockIcon className="w-4 h-4 text-yellow-600" />
            <span className="text-sm text-yellow-800">
              {new Date(sessionTime) > new Date() 
                ? 'Session starts soon. Please join 5 minutes before the scheduled time.'
                : 'Session time has passed.'
              }
            </span>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <h4 className="text-sm font-medium text-blue-900 mb-2">Session Instructions</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Join the meeting 5 minutes before the scheduled time</li>
          <li>• Ensure you have a stable internet connection</li>
          <li>• Test your microphone and camera beforehand</li>
          <li>• Find a quiet, private space for your session</li>
        </ul>
      </div>
    </Card>
  );
};

export default GoogleMeetIntegration;
