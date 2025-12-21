import React, { useState, useEffect } from 'react';
import { 
  EnvelopeIcon, 
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import EmailStatusIndicator from '../ui/EmailStatusIndicator';
import Card from '../ui/Card';
import Button from '../ui/Button';
import LoadingSpinner from '../ui/LoadingSpinner';
import api from '../../config/api';

const EmailNotificationsList = ({ bookingId, className = "" }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (bookingId) {
      fetchEmailNotifications();
    }
  }, [bookingId]);

  const fetchEmailNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // For now, we'll simulate the data since we don't have an API endpoint yet
      // In a real implementation, you'd call: const response = await api.get(`/bookings/${bookingId}/email-notifications`);
      
      // Simulated data based on simplified booking status
      const mockNotifications = [
        {
          id: '1',
          type: 'payment_confirmation',
          status: 'sent',
          sentTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          recipient: 'student'
        },
        {
          id: '2',
          type: 'appointment_confirmation',
          status: 'sent',
          sentTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
          recipient: 'professional'
        },
        {
          id: '3',
          type: 'meeting_reminder_5min',
          status: 'pending',
          scheduledTime: new Date(Date.now() + 23 * 60 * 55 * 1000).toISOString(), // 23 hours 55 minutes from now (5 min before)
          recipient: 'both'
        }
      ];
      
      setNotifications(mockNotifications);
    } catch (err) {
      console.error('Failed to fetch email notifications:', err);
      setError('Failed to load email notifications');
    } finally {
      setLoading(false);
    }
  };

  const getRecipientText = (recipient) => {
    switch (recipient) {
      case 'student':
        return 'Student';
      case 'professional':
        return 'Professional';
      case 'both':
        return 'Both Parties';
      default:
        return 'Unknown';
    }
  };

  const getRecipientIcon = (recipient) => {
    switch (recipient) {
      case 'student':
        return '👨‍🎓';
      case 'professional':
        return '👨‍💼';
      case 'both':
        return '👥';
      default:
        return '📧';
    }
  };

  if (loading) {
    return (
      <Card className={`p-4 ${className}`}>
        <div className="flex items-center justify-center py-4">
          <LoadingSpinner size="sm" text="Loading email notifications..." />
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`p-4 ${className}`}>
        <div className="text-center py-4">
          <ExclamationTriangleIcon className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600 mb-4">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchEmailNotifications}
            className="flex items-center space-x-2"
          >
            <ArrowPathIcon className="w-4 h-4" />
            <span>Retry</span>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className={`p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <EnvelopeIcon className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">Email Notifications</h3>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchEmailNotifications}
          className="flex items-center space-x-2"
        >
          <ArrowPathIcon className="w-4 h-4" />
          <span>Refresh</span>
        </Button>
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <EnvelopeIcon className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p>No email notifications found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
            >
              <div className="flex items-center space-x-3">
                <span className="text-lg">{getRecipientIcon(notification.recipient)}</span>
                <div>
                  <p className="font-medium text-gray-900">
                    {getRecipientText(notification.recipient)}
                  </p>
                  <p className="text-sm text-gray-600">
                    {notification.type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <EmailStatusIndicator
                  status={notification.status}
                  type={notification.type}
                  scheduledTime={notification.scheduledTime}
                  sentTime={notification.sentTime}
                  error={notification.error}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>Note:</strong> Email notifications are automatically sent for payment confirmations and meeting reminders. 
          A 5-minute reminder with Google Meet link is sent 5 minutes before your appointment, and the booking is automatically completed.
        </p>
      </div>
    </Card>
  );
};

export default EmailNotificationsList;
