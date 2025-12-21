import React from 'react';
import { useNavigate } from 'react-router-dom';
import { XCircleIcon, ArrowLeftIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const PaymentCancelPage = () => {
  const navigate = useNavigate();

  const handleRetryPayment = () => {
    // Go back to the previous page to retry
    navigate(-1);
  };

  const handleGoHome = () => {
    navigate('/');
  };

  const handleBrowseCourses = () => {
    navigate('/courses');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        <Card className="text-center p-8">
          {/* Cancel Icon */}
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-6">
            <XCircleIcon className="h-10 w-10 text-red-600" />
          </div>

          {/* Cancel Message */}
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Payment Cancelled
          </h1>
          
          <p className="text-lg text-gray-600 mb-8">
            Your payment was not completed. No charges were made to your account.
          </p>

          {/* What Happened */}
          <div className="bg-gray-50 rounded-lg p-6 mb-8 text-left">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">What happened?</h3>
            <ul className="space-y-2 text-gray-600">
              <li className="flex items-start">
                <span className="text-red-500 mr-2">•</span>
                You cancelled the payment process
              </li>
              <li className="flex items-start">
                <span className="text-red-500 mr-2">•</span>
                No money was charged to your account
              </li>
              <li className="flex items-start">
                <span className="text-red-500 mr-2">•</span>
                Your course selection is still available
              </li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="space-y-4">
            <Button
              onClick={handleRetryPayment}
              className="w-full bg-blue-600 hover:bg-blue-700"
            >
              <CreditCardIcon className="w-5 h-5 mr-2" />
              Try Payment Again
            </Button>
            
            <Button
              onClick={handleBrowseCourses}
              variant="outline"
              className="w-full"
            >
              <ArrowLeftIcon className="w-5 h-5 mr-2" />
              Browse More Courses
            </Button>
            
            <Button
              onClick={handleGoHome}
              variant="outline"
              className="w-full"
            >
              Return to Home
            </Button>
          </div>

          {/* Help Section */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">Need help?</h4>
            <p className="text-sm text-gray-500">
              If you're experiencing payment issues, please contact our support team. 
              We're here to help you complete your purchase.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default PaymentCancelPage;
