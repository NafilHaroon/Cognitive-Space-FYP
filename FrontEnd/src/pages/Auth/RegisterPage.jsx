import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { EyeIcon, EyeSlashIcon, CloudArrowUpIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { registerUser } from '../../store/slices/authSlice';
import Form from '../../components/ui/Form';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import logo from '../../assets/logo.png';

// Preload logo image for instant display
const preloadLogo = () => {
  const img = new Image();
  img.src = logo;
  return img;
};

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const { loading, isAuthenticated, userData } = useSelector((state) => state.auth);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    phone: '',
    bio: '',
    categories: []
  });
  const [certificationFile, setCertificationFile] = useState(null);
  const [certificationUrl, setCertificationUrl] = useState(null);
  const [certificationPublicId, setCertificationPublicId] = useState(null);
  const [uploadingCertification, setUploadingCertification] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});

  // Professional categories
  const professionalCategories = [
    { value: 'psychologist', label: 'Psychologist' },
    { value: 'psychiatrist', label: 'Psychiatrist' },
    { value: 'counselors', label: 'Counselors' },
    { value: 'mental_health_professional', label: 'Mental Health Professional' }
  ];

  // Preload logo for instant display
  useEffect(() => {
    preloadLogo();
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && userData) {
      const dashboardPath = getDashboardPath(userData.role);
      navigate(dashboardPath, { replace: true });
    }
  }, [isAuthenticated, userData, navigate]);

  // Auto-resize bio textarea on mount and when bio content changes
  useEffect(() => {
    const textarea = document.querySelector('textarea[name="bio"]');
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
  }, [formData.bio]);

  const getDashboardPath = (role) => {
    switch (role) {
      case 'student':
        return '/student/dashboard';
      case 'professional':
        // Newly registered professionals are always unverified, redirect to waiting page
        return '/professional/waiting';
      case 'admin':
        return '/admin/dashboard';
      default:
        return '/';
    }
  };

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

  const handleBioChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      bio: value
    }));
    
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
    
    // Clear bio error when user starts typing
    if (errors.bio) {
      setErrors(prev => ({
        ...prev,
        bio: ''
      }));
    }
  };

  const handleCategoryChange = (categoryValue) => {
    setFormData(prev => {
      let newCategories = [...prev.categories];
      
      // If Mental Health Professional is selected, it cannot be combined with others
      if (categoryValue === 'mental_health_professional') {
        if (newCategories.includes(categoryValue)) {
          // Remove Mental Health Professional
          newCategories = newCategories.filter(cat => cat !== categoryValue);
        } else {
          // Add Mental Health Professional and remove all others
          newCategories = [categoryValue];
        }
      } else {
        // For other categories, check if Mental Health Professional is already selected
        if (newCategories.includes('mental_health_professional')) {
          // Remove Mental Health Professional and add the new category
          newCategories = [categoryValue];
        } else {
          // Toggle the category
          if (newCategories.includes(categoryValue)) {
            newCategories = newCategories.filter(cat => cat !== categoryValue);
          } else {
            newCategories.push(categoryValue);
          }
        }
      }
      
      return {
        ...prev,
        categories: newCategories
      };
    });
    
    // Clear category error when user makes a selection
    if (errors.categories) {
      setErrors(prev => ({
        ...prev,
        categories: ''
      }));
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('File size must be less than 10MB');
        return;
      }
      
      setCertificationFile(file);
      setUploadingCertification(true);
      
      try {
        // Upload to Cloudinary immediately
        const uploadResult = await uploadCertificationToCloudinary(file);
        setCertificationUrl(uploadResult.url);
        setCertificationPublicId(uploadResult.public_id);
        toast.success('Certification uploaded successfully!');
      } catch (error) {
        console.error('Failed to upload certification:', error);
        
        // Show specific error messages based on the error type
        if (error.message.includes('Cloudinary not configured')) {
          toast.error('Cloudinary configuration missing. Please contact support.');
        } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
          toast.error('Cloudinary authentication failed. Please check your configuration.');
        } else if (error.message.includes('400')) {
          toast.error('Invalid file or upload preset. Please try a different file.');
        } else {
          toast.error(`Upload failed: ${error.message}`);
        }
        
        setCertificationFile(null);
        // Reset file input
        const fileInput = document.getElementById('certification-upload');
        if (fileInput) fileInput.value = '';
      } finally {
        setUploadingCertification(false);
      }
    }
  };

  const uploadCertificationToCloudinary = async (file) => {
    // Import the upload service
    const { default: uploadService } = await import('../../services/uploadService');
    return uploadService.uploadCertification(file);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, and number';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (!formData.role) {
      newErrors.role = 'Please select a role';
    }

    if (formData.role === 'professional') {
      if (!formData.bio.trim()) {
        newErrors.bio = 'Bio is required for professionals';
      }
      
      if (formData.categories.length === 0) {
        newErrors.categories = 'Please select at least one professional category';
      }
      
      // MANDATORY: Certification upload is required for professionals
      if (!certificationUrl) {
        newErrors.certification = 'Professional certification is mandatory for registration';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      // Register the user with certification data only for professionals
      const registrationData = {
        ...formData
      };
      
      // Only include certification data for professionals
      if (formData.role === 'professional') {
        registrationData.certification_url = certificationUrl;
        registrationData.certification_public_id = certificationPublicId;
        registrationData.certification_uploaded_at = new Date().toISOString();
        
        console.log('Registering professional with certification data:', {
          url: certificationUrl,
          public_id: certificationPublicId
        });
      } else {
        console.log('Registering student without certification data');
      }
      
      const result = await dispatch(registerUser(registrationData)).unwrap();
      
      if (result.user.role === 'professional') {
        toast.success('Registration successful! Your certification has been uploaded. Please wait for verification.');
        // Navigate to professional waiting page
        navigate('/professional/waiting');
      } else {
        toast.success('Registration successful! Please check your email for verification.');
        // Navigate to login page for students
        navigate('/login');
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      // Handle specific error cases
      if (error.includes('already in use') || error.includes('already exists')) {
        toast.error('This email is already registered. Please sign in instead.');
        // Navigate to login page
        navigate('/login');
      } else {
        toast.error(error || 'Registration failed. Please try again.');
      }
    }
  };

  const roles = [
    { value: 'student', label: 'Student - I want to learn and grow' },
    { value: 'professional', label: 'Professional - I want to teach and help others' }
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-6 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6 sm:space-y-8">
        <div>
          <div className="mx-auto h-16 w-16 sm:h-20 sm:w-20 bg-primary-600 rounded-lg flex items-center justify-center overflow-hidden">
            <img 
              src={`${logo}?v=${Date.now()}`} 
              alt="Cognitive Space Logo" 
              className="h-[100px] w-[100px] sm:h-[120px] sm:w-[120px] object-cover"
            />
          </div>
          <h2 className="mt-4 sm:mt-6 text-center text-2xl sm:text-3xl font-extrabold text-gray-900">
            Create your account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Or{' '}
            <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
              sign in to your existing account
            </Link>
          </p>
        </div>

        <Form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Form.Group label="First Name" error={errors.firstName} required>
              <Form.Input
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                placeholder="Enter first name"
                className="text-base sm:text-sm"
              />
            </Form.Group>

            <Form.Group label="Last Name" error={errors.lastName} required>
              <Form.Input
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                placeholder="Enter last name"
                className="text-base sm:text-sm"
              />
            </Form.Group>
          </div>

          <Form.Group label="Email Address" error={errors.email} required>
            <Form.Input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="Enter your email"
              autoComplete="email"
              className="text-base sm:text-sm"
            />
          </Form.Group>

          <Form.Group label="Phone Number" error={errors.phone}>
            <Form.Input
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="Enter phone number (optional)"
              className="text-base sm:text-sm"
            />
          </Form.Group>

          <Form.Group label="Role" error={errors.role} required>
            <Form.RadioGroup
              name="role"
              value={formData.role}
              onChange={handleInputChange}
              options={roles}
            />
          </Form.Group>

          {formData.role === 'professional' && (
            <>
              <Form.Group label="Bio" error={errors.bio} required>
                <Form.TextArea
                  name="bio"
                  value={formData.bio}
                  onChange={handleBioChange}
                  placeholder="Tell us about your expertise and experience..."
                  className="resize-none overflow-hidden text-base sm:text-sm"
                  style={{ minHeight: '80px', height: 'auto' }}
                />
              </Form.Group>

              <Form.Group label="Professional Categories" error={errors.categories} required>
                <div className="grid grid-cols-2 gap-2">
                  {professionalCategories.map((category) => (
                    <Form.Checkbox
                      key={category.value}
                      id={`category-${category.value}`}
                      name="categories"
                      value={category.value}
                      checked={formData.categories.includes(category.value)}
                      onChange={() => handleCategoryChange(category.value)}
                      label={category.label}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select one or more categories. Mental Health Professional cannot be combined with others.
                </p>
              </Form.Group>

              <Form.Group label="Professional Certification" error={errors.certification} required>
                <div className="space-y-3">
                  <label htmlFor="certification-upload" className="block cursor-pointer">
                    <div className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors ${
                      errors.certification 
                        ? 'border-red-300 bg-red-50 hover:border-red-400' 
                        : 'border-gray-300 hover:border-primary-400'
                    }`}>
                      <CloudArrowUpIcon className={`mx-auto h-6 w-6 ${
                        errors.certification ? 'text-red-400' : 'text-gray-400'
                      }`} />
                      <div className="mt-2">
                        <span className={`font-medium ${
                          errors.certification 
                            ? 'text-red-600 hover:text-red-700' 
                            : 'text-primary-600 hover:text-primary-700'
                        }`}>
                          Click to upload certification
                        </span>
                        <span className="text-gray-600"> or drag and drop</span>
                        <p className={`text-xs mt-1 ${
                          errors.certification ? 'text-red-500' : 'text-gray-500'
                        }`}>
                          PDF files up to 10MB (Required for professional registration)
                        </p>
                      </div>
                    </div>
                    <Form.FileInput
                      id="certification-upload"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>

                  {uploadingCertification && (
                    <div className="flex items-center justify-center p-4 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <LoadingSpinner size="sm" />
                        <span className="text-sm font-medium text-blue-700">
                          Uploading certification...
                        </span>
                      </div>
                    </div>
                  )}

                  {certificationFile && certificationUrl && !uploadingCertification && (
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-center space-x-2">
                        <DocumentTextIcon className="w-5 h-5 text-green-500" />
                        <div>
                          <span className="text-sm font-medium text-gray-900">
                            {certificationFile.name}
                          </span>
                          <p className="text-xs text-green-600">
                            ✓ Uploaded successfully
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {(certificationFile.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                  )}

                  {certificationFile && !certificationUrl && !uploadingCertification && (
                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                      <div className="flex items-center space-x-2">
                        <DocumentTextIcon className="w-5 h-5 text-red-500" />
                        <div>
                          <span className="text-sm font-medium text-gray-900">
                            {certificationFile.name}
                          </span>
                          <p className="text-xs text-red-600">
                            ✗ Upload failed
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {(certificationFile.size / 1024 / 1024).toFixed(2)} MB
                      </span>
                    </div>
                  )}
                </div>
              </Form.Group>
            </>
          )}

          <Form.Group label="Password" error={errors.password} required>
            <div className="relative">
              <Form.Input
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Create a password"
                autoComplete="new-password"
                className="text-base sm:text-sm"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                ) : (
                  <EyeIcon className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Password must be at least 8 characters with uppercase, lowercase, and number
            </p>
          </Form.Group>

          <Form.Group label="Confirm Password" error={errors.confirmPassword} required>
            <div className="relative">
              <Form.Input
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={handleInputChange}
                placeholder="Confirm your password"
                autoComplete="new-password"
                className="text-base sm:text-sm"
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? (
                  <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                ) : (
                  <EyeIcon className="h-5 w-5 text-gray-400" />
                )}
              </button>
            </div>
          </Form.Group>

          <div className="flex items-center">
            <input
              id="terms"
              name="terms"
              type="checkbox"
              required
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="terms" className="ml-2 block text-sm text-gray-900">
              I agree to the{' '}
              <a href="#" className="text-primary-600 hover:text-primary-500">
                Terms of Service
              </a>{' '}
              and{' '}
              <a href="#" className="text-primary-600 hover:text-primary-500">
                Privacy Policy
              </a>
            </label>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? (
              <LoadingSpinner size="sm" color="white" />
            ) : (
              'Create Account'
            )}
          </Button>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-primary-600 hover:text-primary-500">
                Sign in here
              </Link>
            </p>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default RegisterPage; 