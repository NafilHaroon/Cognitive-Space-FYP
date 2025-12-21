import React, { useState } from 'react';
import { DocumentIcon, ArrowDownTrayIcon, EyeIcon } from '@heroicons/react/24/outline';

const PDFPreview = ({ pdfUrl, title, isPreview = false }) => {
  const [previewError, setPreviewError] = useState(false);

  const handlePreviewError = () => {
    setPreviewError(true);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `${title}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* PDF Header */}
      <div className="bg-gray-100 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <DocumentIcon className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">{title}</h3>
              <p className="text-sm text-gray-600">
                {isPreview ? 'PDF Preview (First 2 pages)' : 'PDF Document'}
              </p>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDownload}
              className="inline-flex items-center px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
            >
              <ArrowDownTrayIcon className="w-4 h-4 mr-1" />
              Download
            </button>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
            >
              <EyeIcon className="w-4 h-4 mr-1" />
              View Full
            </a>
          </div>
        </div>
      </div>

      {/* PDF Preview */}
      <div className="relative bg-white border border-gray-200 rounded-lg overflow-hidden">
        {!previewError ? (
          <iframe
            src={`${pdfUrl}#toolbar=0&navpanes=0&scrollbar=1&page=1&view=FitH&zoom=75`}
            className="w-full h-96"
            title={`${title} Preview`}
            onError={handlePreviewError}
            onLoad={() => setPreviewError(false)}
          />
        ) : (
          <div className="h-96 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <DocumentIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">PDF Preview Unavailable</p>
              <p className="text-sm text-gray-500 mb-4">
                Click "View Full" or "Download" to access the PDF
              </p>
              <button
                onClick={() => setPreviewError(false)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
        
        {/* Preview Overlay */}
        {!previewError && (
          <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1 text-xs text-gray-600">
            {isPreview ? 'Preview Mode' : 'PDF Viewer'}
          </div>
        )}
      </div>

      {/* Preview Notice */}
      {isPreview && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-sm text-blue-800">
            <strong>Preview Mode:</strong> You're viewing a preview of this PDF course. 
            Purchase the course to access the full content and AI-powered chatbot assistance.
          </p>
        </div>
      )}
    </div>
  );
};

export default PDFPreview;
