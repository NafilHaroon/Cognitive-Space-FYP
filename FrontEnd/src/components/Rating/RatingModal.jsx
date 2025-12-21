import React, { useState } from 'react';
import { StarIcon } from '@heroicons/react/24/solid';
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useSelector } from 'react-redux';
import Button from '../ui/Button';
import toast from 'react-hot-toast';
import api from '../../config/api';

const RatingModal = ({ 
  isOpen, 
  onClose, 
  professionalId, 
  professionalName, 
  appointmentId, 
  onRatingSubmitted 
}) => {
  const { userData } = useSelector((state) => state.auth);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    try {
      console.log('🔍 Rating submission started:', {
        professionalId,
        rating,
        comment,
        appointmentId,
        studentId: userData?.uid
      });
      
      setSubmitting(true);
      const response = await api.post(`/bookings/${professionalId}/rate`, {
        rating,
        comment,
        appointmentId,
        studentId: userData?.uid
      });

      console.log('✅ Rating submission successful:', response.data);
      toast.success('Thank you for your rating!');
      onRatingSubmitted();
      handleClose();
    } catch (error) {
      console.error('❌ Error submitting rating:', error);
      console.error('❌ Error details:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      });
      toast.error(error.response?.data?.error || 'Failed to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setComment('');
    setHoveredRating(0);
    onClose();
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const isFilled = i <= (hoveredRating || rating);
      stars.push(
        <button
          key={i}
          type="button"
          onClick={() => setRating(i)}
          onMouseEnter={() => setHoveredRating(i)}
          onMouseLeave={() => setHoveredRating(0)}
          className="focus:outline-none"
        >
          {isFilled ? (
            <StarIcon className="w-8 h-8 text-yellow-400 transition-colors" />
          ) : (
            <StarOutlineIcon className="w-8 h-8 text-gray-300 hover:text-yellow-400 transition-colors" />
          )}
        </button>
      );
    }
    return stars;
  };

  const getRatingText = () => {
    if (rating === 0) return 'Select a rating';
    const ratingTexts = {
      1: 'Poor',
      2: 'Fair',
      3: 'Good',
      4: 'Very Good',
      5: 'Excellent'
    };
    return ratingTexts[rating] || '';
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            Rate Your Session
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="text-center mb-6">
            <p className="text-gray-600 mb-2">
              How was your session with
            </p>
            <p className="font-semibold text-gray-900">
              {professionalName}?
            </p>
          </div>

          {/* Rating Stars */}
          <div className="flex justify-center mb-4">
            <div className="flex space-x-2">
              {renderStars()}
            </div>
          </div>

          {/* Rating Text */}
          <div className="text-center mb-6">
            <p className="text-lg font-medium text-gray-900">
              {getRatingText()}
            </p>
          </div>

          {/* Comment */}
          <div className="mb-6">
            <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">
              Additional Comments (Optional)
            </label>
            <textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this professional..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex space-x-3">
            <Button
              variant="secondary"
              onClick={handleClose}
              className="flex-1"
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={submitting || rating === 0}
            >
              {submitting ? 'Submitting...' : 'Submit Rating'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RatingModal; 