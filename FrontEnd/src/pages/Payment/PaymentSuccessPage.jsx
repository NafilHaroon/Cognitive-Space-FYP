import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  CheckCircleIcon, 
  CurrencyDollarIcon,
  CalendarIcon,
  UserIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { paymentService } from '../../services/paymentService';
import toast from 'react-hot-toast';

const PaymentSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [error, setError] = useState(null);

  const sessionId = searchParams.get('session_id');
  const courseId = searchParams.get('course_id');
  const bookingId = searchParams.get('booking_id');

  useEffect(() => {
    if (sessionId) {
      fetchPaymentDetails();
    } else {
      setError('No session ID provided');
      setLoading(false);
    }
  }, [sessionId, courseId, bookingId]);

  // Separate effect for retry mechanism
  useEffect(() => {
    if (sessionId && paymentDetails && paymentDetails.status === 'processing') {
      const retryInterval = setInterval(() => {
        fetchPaymentDetails(true); // Pass isRetry = true
      }, 5000);
      
      // Clear interval after 2 minutes
      const timeout = setTimeout(() => {
        clearInterval(retryInterval);
      }, 120000);
      
      return () => {
        clearInterval(retryInterval);
        clearTimeout(timeout);
      };
    }
  }, [sessionId, paymentDetails?.status]);

  const fetchPaymentDetails = async (isRetry = false) => {
    try {
      if (!isRetry) {
        setLoading(true);
      }
      
      // Fetch payment details from backend using session ID
      const response = await paymentService.getPaymentDetails(sessionId);
      setPaymentDetails(response.data);
    } catch (error) {
      console.error('Failed to fetch payment details:', error);
      
      // If payment details not found, it might be due to webhook processing delay
      // Let's check if we have course ID or booking ID from URL params
      if (courseId) {
        console.log('Payment details not found, but course ID available. This might be due to webhook processing delay.');
        // Set a minimal payment details object for course purchases
        setPaymentDetails({
          type: 'course_purchase',
          amount: 'Unknown',
          status: 'processing',
          description: 'Course Purchase - Processing...',
          courseId: courseId
        });
      } else if (bookingId) {
        console.log('Payment details not found, but booking ID available. This might be due to webhook processing delay.');
        // Set a minimal payment details object for appointment payments
        setPaymentDetails({
          type: 'appointment',
          amount: 'Processing...',
          status: 'processing',
          description: 'Appointment Payment - Processing...',
          bookingId: bookingId,
          transaction_id: 'Processing...',
          date: new Date().toLocaleDateString()
        });
      } else {
        setError('Failed to load payment details. Please contact support if this persists.');
        toast.error('Failed to load payment details');
      }
    } finally {
      if (!isRetry) {
        setLoading(false);
      }
    }
  };

  const handleContinue = () => {
    if (paymentDetails?.type === 'course_purchase') {
      // If we have a course ID, go directly to the course
      if (courseId) {
        navigate(`/courses/${courseId}`);
      } else {
        navigate('/student/bought-courses');
      }
    } else if (paymentDetails?.type === 'appointment') {
      navigate('/student/bookings');
    } else {
      navigate('/student/dashboard');
    }
  };

  const handleViewCourse = () => {
    if (courseId) {
      navigate(`/courses/${courseId}`);
    }
  };

  const formatAmount = (amount) => {
    if (amount === 'Processing...' || amount === 'Unknown') {
      return amount;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (date) => {
    if (date === 'Processing...' || date === 'Invalid Date') {
      return 'Processing...';
    }
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" text="Processing your payment..." />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md mx-auto p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Payment Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <Button onClick={() => navigate('/dashboard')}>
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        {/* Success Header */}
        <Card className="text-center p-8 mb-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircleIcon className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {paymentDetails?.type === 'course_purchase' 
              ? '🎉 Course Purchase Successful!' 
              : paymentDetails?.type === 'appointment'
              ? '🎉 Appointment Booking Successful!'
              : 'Payment Successful!'
            }
          </h1>
          <p className="text-gray-600 text-lg">
            {paymentDetails?.type === 'course_purchase' 
              ? 'Your course has been added to your learning dashboard. You now have full access to all course materials!'
              : paymentDetails?.type === 'appointment'
              ? 'Your appointment has been confirmed! You will receive a confirmation email with meeting details shortly.'
              : 'Your payment has been processed successfully.'
            }
          </p>
        </Card>

        {/* Payment Details */}
        {paymentDetails && (
          <Card className="p-6 mb-6">
            {/* Processing Warning */}
            {paymentDetails.status === 'processing' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h4 className="text-sm font-medium text-yellow-800">Payment Processing</h4>
                    <p className="text-sm text-yellow-700 mt-1">
                      Your payment was successful, but the system is still processing your purchase. 
                      This usually takes a few moments. You can still access your course below.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <DocumentTextIcon className="w-6 h-6 mr-2" />
              Payment Details
            </h2>

            <div className="space-y-4">
              {/* Amount */}
              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-gray-600">Amount Paid</span>
                <span className="text-2xl font-bold text-green-600">
                  {formatAmount(paymentDetails.amount)}
                </span>
              </div>

              {/* Payment Type */}
              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-gray-600">Payment Type</span>
                <span className="font-medium capitalize">
                  {paymentDetails.type.replace('_', ' ')}
                </span>
              </div>

              {/* Description */}
              <div className="flex justify-between items-start py-3 border-b border-gray-200">
                <span className="text-gray-600">Description</span>
                <span className="font-medium text-right">
                  {paymentDetails.description}
                </span>
              </div>

              {/* Professional (if applicable) */}
              {paymentDetails.professional && (
                <div className="flex justify-between items-center py-3 border-b border-gray-200">
                  <span className="text-gray-600 flex items-center">
                    <UserIcon className="w-4 h-4 mr-1" />
                    Professional
                  </span>
                  <span className="font-medium">
                    {paymentDetails.professional.name}
                  </span>
                </div>
              )}

              {/* Transaction ID */}
              <div className="flex justify-between items-center py-3 border-b border-gray-200">
                <span className="text-gray-600">Transaction ID</span>
                <span className="font-mono text-sm text-gray-500">
                  {paymentDetails.id}
                </span>
              </div>

              {/* Date */}
              <div className="flex justify-between items-center py-3">
                <span className="text-gray-600 flex items-center">
                  <CalendarIcon className="w-4 h-4 mr-1" />
                  Date
                </span>
                <span className="font-medium">
                  {formatDate(paymentDetails.timestamp)}
                </span>
              </div>
            </div>
          </Card>
        )}

        {/* Next Steps */}
        <Card className="p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">What's Next?</h3>
          <div className="space-y-3">
            {paymentDetails?.type === 'course_purchase' ? (
              <>
                <p className="text-gray-600">
                  • Your course has been added to your learning dashboard
                </p>
                <p className="text-gray-600">
                  • You can now access all course materials and videos
                </p>
                <p className="text-gray-600">
                  • Use the AI chatbot to ask questions about the course content
                </p>
              </>
            ) : paymentDetails?.type === 'appointment' ? (
              <>
                <p className="text-gray-600">
                  • Your appointment has been confirmed
                </p>
                <p className="text-gray-600">
                  • You'll receive a meeting link before your session
                </p>
                <p className="text-gray-600">
                  • Check your email for appointment details
                </p>
              </>
            ) : (
              <p className="text-gray-600">
                • Check your dashboard for the latest updates
              </p>
            )}
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          {paymentDetails?.type === 'course_purchase' && courseId ? (
            <>
              <Button
                onClick={handleViewCourse}
                className="flex-1"
                size="lg"
              >
                🎓 Access Your Course Now
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/student/bought-courses')}
                className="flex-1"
                size="lg"
              >
                View All Courses
              </Button>
            </>
          ) : paymentDetails?.type === 'appointment' && bookingId ? (
            <>
              <Button
                onClick={() => navigate('/student/bookings')}
                className="flex-1"
                size="lg"
              >
                📅 View My Bookings
              </Button>
              <Button
                variant="secondary"
                onClick={() => navigate('/student/dashboard')}
                className="flex-1"
                size="lg"
              >
                Go to Dashboard
              </Button>
            </>
          ) : (
            <Button
              onClick={handleContinue}
              className="flex-1"
              size="lg"
            >
              {paymentDetails?.type === 'course_purchase' 
                ? 'View My Purchased Courses' 
                : paymentDetails?.type === 'appointment'
                ? 'View My Bookings'
                : 'Go to Dashboard'
              }
            </Button>
          )}
          
          <Button
            variant="secondary"
            onClick={() => navigate('/student/payments')}
            className="flex-1"
            size="lg"
          >
            View Payment History
          </Button>
        </div>

        {/* Support Info */}
        <div className="text-center mt-8">
          <p className="text-sm text-gray-500">
            Need help? Contact our support team at{' '}
            <a href="mailto:support@cognitivespace.com" className="text-primary-600 hover:text-primary-700">
              support@cognitivespace.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;