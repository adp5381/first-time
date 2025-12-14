import React from 'react';

interface ProcessingStateProps {
  uploadProgress?: number;
}

export const ProcessingState: React.FC<ProcessingStateProps> = ({ uploadProgress }) => {
  const isUploading = uploadProgress !== undefined && uploadProgress < 100;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="card text-center">
        <div className="flex flex-col items-center space-y-6">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 bg-dark-800 rounded-full"></div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-gray-100">
              {isUploading ? 'Uploading Video...' : 'Analyzing Video...'}
            </h2>
            <p className="text-gray-400">
              {isUploading
                ? 'Transferring your video to the server'
                : 'Detecting reps and calculating speed. This may take up to 60 seconds for longer videos.'}
            </p>
          </div>

          {uploadProgress !== undefined && (
            <div className="w-full max-w-md">
              <div className="bg-dark-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-primary h-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                {uploadProgress < 100 ? `${uploadProgress}%` : 'Processing...'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
