import React, { useState } from 'react';
import { CloudArrowUpIcon, PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';
import uploadService from '../../services/uploadService';
import toast from 'react-hot-toast';

const ProfilePictureUpload = ({ 
  currentImage, 
  onUpload, 
  onRemove, 
  disabled = false,
  className = "" 
}) => {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB limit for profile pictures)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Profile picture must be less than 5MB');
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const result = await uploadService.uploadProfilePicture(file);
      onUpload(result);
      toast.success('Profile picture uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message);
      setPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    onRemove();
    toast.success('Profile picture removed');
  };

  const displayImage = preview || currentImage;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Current/Preview Image */}
      {displayImage && (
        <div className="relative inline-block">
          <img
            src={displayImage}
            alt="Profile preview"
            className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
          />
          {!disabled && (
            <button
              onClick={handleRemove}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
            >
              <XMarkIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Upload Area */}
      {!displayImage && (
        <div className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed border-gray-300 rounded-full hover:border-primary-400 transition-colors">
          <PhotoIcon className="w-8 h-8 text-gray-400" />
          <span className="text-xs text-gray-500 mt-1">No image</span>
        </div>
      )}

      {/* Upload Button */}
      {!disabled && (
        <div className="flex flex-col items-center space-y-2">
          <label className="cursor-pointer">
            <div className="flex items-center space-x-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
              <CloudArrowUpIcon className="w-4 h-4" />
              <span className="text-sm font-medium">
                {uploading ? 'Uploading...' : 'Upload Photo'}
              </span>
            </div>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
          </label>
          
          <p className="text-xs text-gray-500 text-center">
            JPG, PNG, GIF up to 5MB
          </p>
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="flex items-center justify-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
          <span className="text-sm text-gray-600">Uploading...</span>
        </div>
      )}
    </div>
  );
};

export default ProfilePictureUpload;
