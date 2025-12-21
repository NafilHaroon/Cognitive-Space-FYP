import React from 'react';
import { 
  EnvelopeIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';

const EmailStatusIndicator = ({ 
  status, 
  type, 
  scheduledTime, 
  sentTime, 
  error,
  className = "" 
}) => {
  const getStatusIcon = () => {
    switch (status) {
      case 'sent':
        return <CheckCircleIcon className="w-4 h-4 text-green-500" />;
      case 'pending':
        return <ClockIcon className="w-4 h-4 text-yellow-500" />;
      case 'failed':
        return <ExclamationTriangleIcon className="w-4 h-4 text-red-500" />;
      default:
        return <EnvelopeIcon className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'sent':
        return 'Email sent';
      case 'pending':
        return 'Scheduled';
      case 'failed':
        return 'Failed to send';
      default:
        return 'Unknown status';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'sent':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'pending':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'failed':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getTypeText = () => {
    switch (type) {
      case 'meeting_reminder_5min':
        return '5min Reminder';
      case 'payment_confirmation':
        return 'Payment Confirmation';
      case 'appointment_confirmation':
        return 'Appointment Confirmation';
      default:
        return 'Notification';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '';
    return new Date(timeString).toLocaleString();
  };

  return (
    <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full border text-xs font-medium ${getStatusColor()} ${className}`}>
      {getStatusIcon()}
      <span>{getTypeText()}</span>
      <span className="opacity-75">•</span>
      <span>{getStatusText()}</span>
      
      {scheduledTime && status === 'pending' && (
        <>
          <span className="opacity-75">•</span>
          <span className="opacity-75">{formatTime(scheduledTime)}</span>
        </>
      )}
      
      {sentTime && status === 'sent' && (
        <>
          <span className="opacity-75">•</span>
          <span className="opacity-75">{formatTime(sentTime)}</span>
        </>
      )}
      
      {error && status === 'failed' && (
        <>
          <span className="opacity-75">•</span>
          <span className="opacity-75" title={error}>Error</span>
        </>
      )}
    </div>
  );
};

export default EmailStatusIndicator;
