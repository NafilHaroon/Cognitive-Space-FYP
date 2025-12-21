import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { 
  CalendarIcon, 
  ClockIcon, 
  UserIcon,
  CurrencyDollarIcon,
  CheckIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { toast } from 'react-hot-toast';
import api from '../../services/api';
import moment from 'moment';

const AppointmentCheckoutPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { userData } = useSelector((state) => state.auth);
  const [booking, setBooking] = useState(null);
  const [professional, setProfessional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (bookingId) {
      loadBookingDetails();
    }
  }, [bookingId]);

  const loadBookingDetails = async () => {
    try {
      setLoading(true);
      
      // First, try to get booking data from navigation state
      if (location.state?.booking && location.state?.professional) {
        console.log('📋 Using booking data from navigation state');
        setBooking(location.state.booking);
        setProfessional(location.state.professional);
        setLoading(false);
        return;
      }
      
      // Fallback: try to fetch from database (for existing bookings)
      console.log('📋 Fetching booking data from database');
      const response = await api.get(`/bookings/${bookingId}`);
      if (response.data) {
        setBooking(response.data.booking);
        setProfessional(response.data.professional);
      }
    } catch (error) {
      console.error('Failed to load booking details:', error);
      toast.error('Failed to load booking details');
      navigate('/student/bookings');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!booking) return;

    setProcessing(true);
    try {
      const response = await api.post('/payments/appointment-checkout', {
        bookingId: booking.id,
        amount: booking.price,
        bookingData: booking
      });

      if (response.data && response.data.url) {
        // Redirect to Stripe checkout
        window.location.href = response.data.url;
      } else {
        toast.error('Failed to create payment session');
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(error.response?.data?.error || 'Failed to process payment');
    } finally {
      setProcessing(false);
    }
  };

  const formatTime = (time) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading booking details..." />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Not Found</h2>
          <p className="text-gray-600 mb-4">The booking you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => navigate('/student/bookings')}>
            <ArrowLeftIcon className="w-5 h-5 mr-2" />
            Back to Bookings
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="secondary"
            onClick={() => navigate('/student/bookings')}
            className="mb-4"
          >
            <ArrowLeftIcon className="w-5 h-5 mr-2" />
            Back to Bookings
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Complete Payment</h1>
          <p className="text-gray-600 mt-2">Review your appointment details and complete payment</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Booking Details */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Appointment Details</h2>
            
            {/* Professional Info */}
            {professional && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <UserIcon className="w-8 h-8 text-primary-600" />
                  <div>
                    <h3 className="font-medium text-gray-900">{professional.name}</h3>
                    <p className="text-sm text-gray-600">Professional</p>
                  </div>
                </div>
              </div>
            )}

            {/* Appointment Info */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <CalendarIcon className="w-5 h-5 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-medium text-gray-900">
                    {moment(booking.date).format('dddd, MMMM D, YYYY')}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <ClockIcon className="w-5 h-5 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Time</p>
                  <p className="font-medium text-gray-900">{formatTime(booking.time)}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <ClockIcon className="w-5 h-5 text-gray-500" />
                <div>
                  <p className="text-sm text-gray-600">Duration</p>
                  <p className="font-medium text-gray-900">60 minutes</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Payment Summary */}
          <Card className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">Payment Summary</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Session Fee</span>
                <span className="font-medium">${booking.price}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-gray-600">Platform Fee (10%)</span>
                <span className="font-medium">${(booking.price * 0.1).toFixed(2)}</span>
              </div>
              
              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span className="text-primary-600">${booking.price}</span>
                </div>
              </div>
            </div>

            {/* Payment Info */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-medium text-blue-900 mb-2">Payment Information</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Secure payment processing by Stripe</li>
                <li>• Professional receives 90% of payment</li>
                <li>• Platform fee: 10%</li>
                <li>• Payment is processed immediately</li>
              </ul>
            </div>

            {/* Payment Button */}
            <div className="mt-6">
              <Button
                onClick={handlePayment}
                disabled={processing || booking.payment_status === 'paid'}
                className="w-full"
                size="lg"
              >
                {processing ? (
                  <div className="flex items-center justify-center">
                    <LoadingSpinner size="sm" color="white" />
                    <span className="ml-2">Processing...</span>
                  </div>
                ) : booking.payment_status === 'paid' ? (
                  <>
                    <CheckIcon className="w-5 h-5 mr-2" />
                    Payment Completed
                  </>
                ) : (
                  <>
                    <CurrencyDollarIcon className="w-5 h-5 mr-2" />
                    Pay ${booking.price}
                  </>
                )}
              </Button>
            </div>

            {/* Status */}
            {booking.payment_status === 'paid' && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <CheckIcon className="w-5 h-5 text-green-600 mr-2" />
                  <span className="text-sm text-green-800 font-medium">
                    Payment completed successfully
                  </span>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Terms */}
        <Card className="mt-8 p-6">
          <h3 className="font-medium text-gray-900 mb-3">Terms & Conditions</h3>
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              By completing this payment, you agree to the terms of service and understand that:
            </p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Appointments are non-refundable once confirmed</li>
              <li>You must attend the session at the scheduled time</li>
              <li>Rescheduling requires 24-hour notice</li>
              <li>No-shows will not be refunded</li>
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AppointmentCheckoutPage;
