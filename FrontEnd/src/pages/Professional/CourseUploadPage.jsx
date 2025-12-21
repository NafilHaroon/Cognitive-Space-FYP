import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { 
  CloudArrowUpIcon, 
  DocumentTextIcon, 
  VideoCameraIcon,
  XMarkIcon,
  PlusIcon,
  EyeIcon,
  PlayIcon
} from '@heroicons/react/24/outline';
import { createCourse, uploadCourse as uploadCourseAction } from '../../store/slices/courseSlice';
import Form from '../../components/ui/Form';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import VideoPlayer from '../../components/Course/VideoPlayer';
import VerificationCheck from '../../components/Auth/VerificationCheck';
import uploadService from '../../services/uploadService';
import toast from 'react-hot-toast';

const CourseUploadPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.courses);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: '',
    type: '',
    tags: []
  });

  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);

  const [content, setContent] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState({});
  const [previewContent, setPreviewContent] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  
  // Upload state for two-step process
  const [uploadingToCloudinary, setUploadingToCloudinary] = useState(false);
  const [cloudinaryUploads, setCloudinaryUploads] = useState({}); // Track Cloudinary URLs by content ID

  const categories = [
    { value: 'psychology', label: 'Psychology' },
    { value: 'psychiatry', label: 'Psychiatry' }
  ];

  const types = [
    { value: 'pdf', label: 'PDF Course' },
    { value: 'video', label: 'Video Course' }
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Please select a valid image file (JPEG, PNG, GIF, or WebP)');
        return;
      }
      
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Thumbnail size must be less than 5MB');
        return;
      }
      
      setThumbnailFile(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const removeThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview(null);
  };

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files);
    
    for (const file of files) {
      const fileType = file.type.startsWith('video/') ? 'video' : 
                      file.type === 'application/pdf' ? 'pdf' : null;
      
      if (!fileType) {
        toast.error('Only PDF and video files are supported');
        continue;
      }

      // Increased file size limit for videos
      const maxSize = fileType === 'video' ? 500 * 1024 * 1024 : 100 * 1024 * 1024; // 500MB for videos, 100MB for PDFs
      if (file.size > maxSize) {
        toast.error(`File size must be less than ${fileType === 'video' ? '500MB' : '100MB'}`);
        continue;
      }

      const contentId = Date.now() + Math.random();
      
      const newContent = {
        id: contentId,
        file,
        title: file.name,
        type: fileType,
        size: file.size,
        url: URL.createObjectURL(file),
        uploading: false,
        cloudinaryUrl: null
      };

      // Add to content immediately for UI feedback
      setContent(prev => [...prev, newContent]);

      // For PDF files, upload to Cloudinary immediately
      if (fileType === 'pdf') {
        setUploadingToCloudinary(true);
        
        try {
          toast.loading('Uploading PDF to Cloudinary...', { id: `upload-${contentId}` });
          
          // Upload to Cloudinary
          const uploadResult = await uploadService.uploadCoursePdf(file);
          
          // Update content with Cloudinary URL
          setContent(prev => prev.map(item => 
            item.id === contentId 
              ? { ...item, cloudinaryUrl: uploadResult.url, uploading: false }
              : item
          ));
          
          // Store Cloudinary upload info
          setCloudinaryUploads(prev => ({
            ...prev,
            [contentId]: {
              url: uploadResult.url,
              public_id: uploadResult.public_id
            }
          }));
          
          toast.success('PDF uploaded to Cloudinary successfully!', { id: `upload-${contentId}` });
          
        } catch (error) {
          console.error('Cloudinary upload error:', error);
          toast.error(`Failed to upload PDF: ${error.message}`, { id: `upload-${contentId}` });
          
          // Remove the content item if upload failed
          setContent(prev => prev.filter(item => item.id !== contentId));
        } finally {
          setUploadingToCloudinary(false);
        }
      } else {
        // For video files, just add to content (upload will happen on submit)
        setContent(prev => prev.map(item => 
          item.id === contentId 
            ? { ...item, uploading: false }
            : item
        ));
      }
    }
  };

  const removeContent = (id) => {
    setContent(prev => prev.filter(item => item.id !== id));
    // Clean up Cloudinary upload info
    setCloudinaryUploads(prev => {
      const newUploads = { ...prev };
      delete newUploads[id];
      return newUploads;
    });
  };

  const handlePreviewContent = (item) => {
    setPreviewContent(item);
    setShowPreview(true);
  };

  const closePreview = () => {
    setShowPreview(false);
    setPreviewContent(null);
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Course title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Course description is required';
    }

    if (!formData.price || formData.price <= 0) {
      newErrors.price = 'Valid price is required';
    }

    if (!formData.category) {
      newErrors.category = 'Category is required';
    }

    if (!formData.type) {
      newErrors.type = 'Course type is required';
    }

    if (content.length === 0) {
      newErrors.content = 'At least one content file is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    // Check if we have content
    if (content.length === 0) {
      toast.error('Please upload at least one file');
      return;
    }

    // For PDF courses, ensure Cloudinary upload is complete
    const pdfContent = content.filter(item => item.type === 'pdf');
    const incompletePdfUploads = pdfContent.filter(item => !item.cloudinaryUrl);
    
    if (incompletePdfUploads.length > 0) {
      toast.error('Please wait for PDF uploads to complete');
      return;
    }

    try {
      const mainFile = content[0];
      const courseData = {
        title: formData.title,
        description: formData.description,
        price: formData.price,
        category: formData.category,
        type: formData.type,
        tags: formData.tags
      };

      // For PDF courses, we already have the Cloudinary URL
      if (mainFile.type === 'pdf') {
        const cloudinaryInfo = cloudinaryUploads[mainFile.id];
        
        // Send metadata to Firebase and 8000 endpoint
        await dispatch(uploadCourseAction({ 
          courseData, 
          file: mainFile.file,
          cloudinaryUrl: cloudinaryInfo.url,
          cloudinaryPublicId: cloudinaryInfo.public_id,
          thumbnailFile: thumbnailFile
        })).unwrap();
      } else {
        // For video courses, upload normally (file will be uploaded during submit)
        await dispatch(uploadCourseAction({ 
          courseData, 
          file: mainFile.file,
          thumbnailFile: thumbnailFile
        })).unwrap();
      }
      
      if (formData.type === 'pdf') {
        toast.success('Course uploaded successfully! PDF will be processed for chatbot functionality.');
      } else {
        toast.success('Course uploaded successfully!');
      }
      
      navigate('/professional/courses');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload course');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <VerificationCheck>
      <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Upload Course</h1>
        <p className="text-primary-100">
          Share your expertise and help others learn
        </p>
      </div>

      <Form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Course Details */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Course Details</h2>
            
            <div className="space-y-4">
              <Form.Group label="Course Title" error={errors.title} required>
                <Form.Input
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter course title"
                />
              </Form.Group>

              <Form.Group label="Description" error={errors.description} required>
                <Form.TextArea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe your course content and learning objectives"
                  rows={4}
                />
              </Form.Group>

              <div className="grid grid-cols-2 gap-4">
                <Form.Group label="Price ($)" error={errors.price} required>
                  <Form.Input
                    name="price"
                    type="number"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </Form.Group>

                <Form.Group label="Course Type" error={errors.type} required>
                  <Form.Select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    options={types}
                    placeholder="Select type"
                  />
                  {formData.type === 'pdf' && (
                    <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-start space-x-2">
                        <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        <div className="text-sm text-blue-800">
                          <p className="font-medium">PDF Upload Process:</p>
                          <ul className="mt-1 space-y-1 text-xs">
                            <li>• PDF uploads to Cloudinary immediately when selected</li>
                            <li>• On submit, PDF is processed for chatbot functionality</li>
                            <li>• Filename will match your course title</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </Form.Group>
              </div>

              <Form.Group label="Category" error={errors.category} required>
                <Form.Select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  options={categories}
                  placeholder="Select category"
                />
              </Form.Group>

              {/* Thumbnail Upload */}
              <Form.Group label="Course Thumbnail" error={errors.thumbnail}>
                <div className="space-y-4">
                  {thumbnailPreview ? (
                    <div className="relative">
                      <img
                        src={thumbnailPreview}
                        alt="Thumbnail preview"
                        className="w-full h-48 object-contain rounded-lg border border-gray-300 bg-gray-100"
                      />
                      <button
                        type="button"
                        onClick={removeThumbnail}
                        className="absolute top-2 right-2 bg-red-600 text-white rounded-full p-1 hover:bg-red-700 transition-colors"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
                      <CloudArrowUpIcon className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                      <div className="text-sm text-gray-600">
                        <label htmlFor="thumbnail-upload" className="cursor-pointer text-blue-600 hover:text-blue-700 font-medium">
                          Click to upload thumbnail
                        </label>
                        <span className="text-gray-500"> or drag and drop</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        JPEG, PNG, GIF, or WebP files up to 5MB
                      </p>
                    </div>
                  )}
                  <input
                    id="thumbnail-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailChange}
                    className="hidden"
                  />
                </div>
              </Form.Group>

              <Form.Group label="Tags">
                <div className="space-y-2">
                  <div className="flex space-x-2">
                    <Form.Input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Add a tag"
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    />
                    <Button
                      type="button"
                      onClick={addTag}
                      className="px-4 py-2"
                    >
                      <PlusIcon className="w-4 h-4" />
                    </Button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {formData.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary-100 text-primary-800"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="ml-2 text-primary-600 hover:text-primary-800"
                          >
                            <XMarkIcon className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Form.Group>
            </div>
          </Card>

          {/* Content Upload */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Course Content</h2>
            
            <div className="space-y-4">
              <Form.Group label="Upload Files" error={errors.content}>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary-400 transition-colors">
                  <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="mt-4">
                    <label htmlFor="file-upload" className="cursor-pointer">
                      <span className="text-primary-600 hover:text-primary-700 font-medium">
                        Click to upload
                      </span>
                      <span className="text-gray-600"> or drag and drop</span>
                    </label>
                    <p className="text-xs text-gray-500 mt-1">
                      PDF files up to 100MB, Video files up to 500MB
                    </p>
                  </div>
                  <Form.FileInput
                    id="file-upload"
                    accept=".pdf,video/*"
                    onChange={handleFileUpload}
                    multiple
                    className="hidden"
                  />
                </div>
              </Form.Group>

              {/* Content List */}
              {content.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-medium text-gray-900">Uploaded Content</h3>
                  {content.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        {item.type === 'pdf' ? (
                          <DocumentTextIcon className="w-5 h-5 text-red-500" />
                        ) : (
                          <VideoCameraIcon className="w-5 h-5 text-blue-500" />
                        )}
                        <div>
                          <p className="font-medium text-gray-900">{item.title}</p>
                          <p className="text-sm text-gray-600">
                            {item.type.toUpperCase()} • {formatFileSize(item.size)}
                          </p>
                          {item.type === 'pdf' && (
                            <div className="flex items-center space-x-2 mt-1">
                              {item.cloudinaryUrl ? (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                  Uploaded to Cloudinary
                                </span>
                              ) : item.uploading ? (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                  <svg className="animate-spin w-3 h-3 mr-1" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  Uploading...
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                  <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                  </svg>
                                  Upload Failed
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handlePreviewContent(item)}
                          className="p-2 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                          title="Preview"
                        >
                          {item.type === 'video' ? (
                            <PlayIcon className="w-4 h-4" />
                          ) : (
                            <EyeIcon className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeContent(item.id)}
                          className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          title="Remove"
                        >
                          <XMarkIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate('/professional/courses')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="min-w-[120px]"
          >
            {loading ? (
              <LoadingSpinner size="sm" color="white" />
            ) : (
              'Upload Course'
            )}
          </Button>
        </div>
      </Form>

      {/* Preview Modal */}
      {showPreview && previewContent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold text-gray-900">
                Preview: {previewContent.title}
              </h3>
              <button
                onClick={closePreview}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
              >
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-4">
              {previewContent.type === 'video' ? (
                <VideoPlayer
                  src={previewContent.url}
                  title={previewContent.title}
                  className="w-full h-96"
                />
              ) : (
                <div className="w-full h-96 border border-gray-300 rounded-lg overflow-hidden">
                  <iframe
                    src={`${previewContent.url}#toolbar=0&navpanes=0&scrollbar=0`}
                    className="w-full h-full"
                    title="PDF Preview"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </VerificationCheck>
  );
};

export default CourseUploadPage; 