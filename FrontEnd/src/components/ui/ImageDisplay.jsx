import React, { useState } from 'react';
import { 
  MagnifyingGlassIcon, 
  ArrowDownTrayIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon
} from '@heroicons/react/24/outline';

const ImageDisplay = ({ 
  src, 
  alt = "Image",
  className = "",
  showControls = true,
  allowDownload = true,
  allowZoom = true,
  maxHeight = "auto",
  objectFit = "cover",
  fallbackSrc = null
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [showFullscreen, setShowFullscreen] = useState(false);

  const handleLoad = () => {
    setLoading(false);
    setError(false);
  };

  const handleError = () => {
    setLoading(false);
    setError(true);
  };

  const zoomIn = () => setZoomLevel(prev => Math.min(prev + 0.25, 3));
  const zoomOut = () => setZoomLevel(prev => Math.max(prev - 0.25, 0.5));
  const resetZoom = () => setZoomLevel(1);

  const downloadImage = () => {
    if (src) {
      const link = document.createElement('a');
      link.href = src;
      link.download = alt || 'image';
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const toggleFullscreen = () => {
    setShowFullscreen(!showFullscreen);
  };

  if (error && fallbackSrc) {
    return (
      <ImageDisplay
        src={fallbackSrc}
        alt={alt}
        className={className}
        showControls={showControls}
        allowDownload={allowDownload}
        allowZoom={allowZoom}
        maxHeight={maxHeight}
        objectFit={objectFit}
      />
    );
  }

  if (error) {
    return (
      <div className={`bg-gray-100 border border-gray-200 rounded-lg p-6 text-center ${className}`}>
        <div className="text-gray-400 mb-2">
          <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-gray-500 text-sm">Failed to load image</p>
      </div>
    );
  }

  const imageContent = (
    <div className="relative overflow-hidden rounded-lg">
      {loading && (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}
      
      <img
        src={src}
        alt={alt}
        className={`transition-all duration-200 ${
          loading ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          maxHeight: maxHeight,
          objectFit: objectFit,
          transform: `scale(${zoomLevel})`,
          transformOrigin: 'center'
        }}
        onLoad={handleLoad}
        onError={handleError}
      />
    </div>
  );

  if (showFullscreen) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
        <div className="relative max-w-full max-h-full">
          <button
            onClick={toggleFullscreen}
            className="absolute top-4 right-4 text-white hover:text-gray-300 z-10"
          >
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          <img
            src={src}
            alt={alt}
            className="max-w-full max-h-full object-contain"
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'center'
            }}
          />
          
          {allowZoom && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-50 rounded-lg p-2 flex items-center space-x-2">
              <button
                onClick={zoomOut}
                disabled={zoomLevel <= 0.5}
                className="p-2 text-white hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowsPointingInIcon className="h-5 w-5" />
              </button>
              
              <span className="text-white text-sm min-w-[60px] text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              
              <button
                onClick={zoomIn}
                disabled={zoomLevel >= 3}
                className="p-2 text-white hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ArrowsPointingOutIcon className="h-5 w-5" />
              </button>
              
              <button
                onClick={resetZoom}
                className="px-3 py-1 text-xs text-white hover:text-gray-300 bg-black bg-opacity-50 rounded"
              >
                Reset
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      {imageContent}
      
      {/* Controls */}
      {showControls && (
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {allowZoom && (
              <>
                <button
                  onClick={zoomOut}
                  disabled={zoomLevel <= 0.5}
                  className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Zoom Out"
                >
                  <ArrowsPointingInIcon className="h-4 w-4" />
                </button>
                
                <span className="text-sm text-gray-600 min-w-[50px] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                
                <button
                  onClick={zoomIn}
                  disabled={zoomLevel >= 3}
                  className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title="Zoom In"
                >
                  <ArrowsPointingOutIcon className="h-4 w-4" />
                </button>
                
                <button
                  onClick={resetZoom}
                  className="px-2 py-1 text-xs text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                  title="Reset Zoom"
                >
                  Reset
                </button>
              </>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={toggleFullscreen}
              className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
              title="Fullscreen"
            >
              <MagnifyingGlassIcon className="h-4 w-4" />
            </button>
            
            {allowDownload && (
              <button
                onClick={downloadImage}
                className="p-1 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded transition-colors"
                title="Download"
              >
                <ArrowDownTrayIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageDisplay;

