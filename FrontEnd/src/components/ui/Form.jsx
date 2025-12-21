import React, { useState } from 'react';
import { ExclamationCircleIcon } from '@heroicons/react/24/solid';

const Form = ({ children, onSubmit, className = "" }) => {
  return (
    <form onSubmit={onSubmit} className={`space-y-6 ${className}`}>
      {children}
    </form>
  );
};

const FormGroup = ({ label, error, children, required = false, className = "" }) => {
  return (
    <div className={className}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      {children}
      {error && (
        <div className="mt-1 flex items-center">
          <ExclamationCircleIcon className="h-4 w-4 text-red-400 mr-1" />
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
};

const Input = ({ 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  onBlur, 
  name, 
  id, 
  disabled = false,
  className = "",
  ...props 
}) => {
  return (
    <input
      type={type}
      id={id || name}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      placeholder={placeholder}
      className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
      {...props}
    />
  );
};

const TextArea = ({ 
  placeholder, 
  value, 
  onChange, 
  onBlur, 
  name, 
  id, 
  rows = 4,
  disabled = false,
  className = "",
  ...props 
}) => {
  return (
    <textarea
      id={id || name}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      rows={rows}
      placeholder={placeholder}
      className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
      {...props}
    />
  );
};

const Select = ({ 
  options, 
  value, 
  onChange, 
  onBlur, 
  name, 
  id, 
  placeholder = "Select an option",
  disabled = false,
  className = "",
  ...props 
}) => {
  return (
    <select
      id={id || name}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
      {...props}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

const Checkbox = ({ 
  label, 
  checked, 
  onChange, 
  name, 
  id, 
  disabled = false,
  className = "",
  ...props 
}) => {
  return (
    <div className={`flex items-center ${className}`}>
      <input
        id={id || name}
        name={name}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded disabled:bg-gray-50 disabled:text-gray-500"
        {...props}
      />
      {label && (
        <label htmlFor={id || name} className="ml-2 block text-sm text-gray-900">
          {label}
        </label>
      )}
    </div>
  );
};

const RadioGroup = ({ 
  options, 
  value, 
  onChange, 
  name, 
  disabled = false,
  className = "",
  ...props 
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      {options.map((option) => (
        <div key={option.value} className="flex items-center">
          <input
            id={`${name}-${option.value}`}
            name={name}
            type="radio"
            value={option.value}
            checked={value === option.value}
            onChange={onChange}
            disabled={disabled}
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 disabled:bg-gray-50 disabled:text-gray-500"
            {...props}
          />
          <label htmlFor={`${name}-${option.value}`} className="ml-2 block text-sm text-gray-900">
            {option.label}
          </label>
        </div>
      ))}
    </div>
  );
};

const FileInput = ({ 
  accept, 
  onChange, 
  name, 
  id, 
  disabled = false,
  className = "",
  label = "",
  helperText = "",
  error = "",
  showPreview = false,
  maxSize = null,
  ...props 
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (file) => {
    // Clear previous errors
    setFileError("");
    
    // Validate file type
    if (accept && !accept.split(',').some(type => {
      const trimmedType = type.trim();
      if (trimmedType.startsWith('.')) {
        return file.name.toLowerCase().endsWith(trimmedType.toLowerCase());
      } else if (trimmedType.endsWith('/*')) {
        // Handle wildcard patterns like video/*, image/*
        const baseType = trimmedType.slice(0, -2);
        return file.type.startsWith(baseType + '/');
      } else {
        return file.type === trimmedType;
      }
    })) {
      setFileError(`Invalid file type. Allowed types: ${accept}`);
      return;
    }

    // Validate file size
    if (maxSize && file.size > maxSize) {
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      setFileError(`File too large. Maximum size is ${maxSizeMB}MB.`);
      return;
    }

    setSelectedFile(file);
    onChange({ target: { files: [file] } });
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFileError("");
    onChange({ target: { files: [] } });
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) {
      return '🖼️';
    } else if (file.type === 'application/pdf') {
      return '📄';
    } else if (file.type.startsWith('video/')) {
      return '🎥';
    } else {
      return '📎';
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label htmlFor={id || name} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
          dragActive 
            ? 'border-primary-400 bg-primary-50' 
            : error || fileError
            ? 'border-red-300 bg-red-50'
            : 'border-gray-300 bg-gray-50 hover:border-gray-400'
        } ${className}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {!selectedFile ? (
          <div className="text-center">
            <div className="mx-auto h-12 w-12 text-gray-400">
              <svg className="h-12 w-12" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="mt-4">
              <label htmlFor={id || name} className="cursor-pointer">
                <span className="text-primary-600 hover:text-primary-500 font-medium">
                  Click to upload
                </span>
                <span className="text-gray-500"> or drag and drop</span>
              </label>
              <input
                type="file"
                id={id || name}
                name={name}
                accept={accept}
                onChange={handleChange}
                disabled={disabled}
                className="hidden"
                {...props}
              />
            </div>
            {helperText && (
              <p className="mt-2 text-xs text-gray-500">
                {helperText}
              </p>
            )}
            {maxSize && (
              <p className="mt-1 text-xs text-gray-500">
                Maximum file size: {formatFileSize(maxSize)}
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getFileIcon(selectedFile)}</span>
              <div>
                <p className="text-sm font-medium text-gray-900 truncate max-w-xs">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-gray-500">
                  {formatFileSize(selectedFile.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={removeFile}
              className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-100"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {(error || fileError) && (
        <p className="text-sm text-red-600">
          {error || fileError}
        </p>
      )}
    </div>
  );
};

Form.Group = FormGroup;
Form.Input = Input;
Form.TextArea = TextArea;
Form.Select = Select;
Form.Checkbox = Checkbox;
Form.RadioGroup = RadioGroup;
Form.FileInput = FileInput;

export default Form; 