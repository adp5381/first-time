import React, { useState } from 'react';
import { MovementType, MovementOption } from '../types';

interface UploadFormProps {
  onSubmit: (file: File, movementType: MovementType) => void;
  isLoading: boolean;
}

const MOVEMENT_OPTIONS: MovementOption[] = [
  { value: 'snatch_left', label: 'Snatch Left' },
  { value: 'snatch_right', label: 'Snatch Right' },
  { value: 'swing_left', label: 'Swing Left' },
  { value: 'swing_right', label: 'Swing Right' },
  { value: 'two_arm_swing', label: 'Two-Arm Swing' },
];

const MAX_FILE_SIZE = 500 * 1024 * 1024;

export const UploadForm: React.FC<UploadFormProps> = ({ onSubmit, isLoading }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [movementType, setMovementType] = useState<MovementType>('snatch_left');
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string>('');

  const validateFile = (file: File): boolean => {
    setFileError('');

    const validTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/x-m4v'];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(mp4|mov|avi|m4v)$/i)) {
      setFileError('Please upload a valid video file (MP4, MOV, AVI, M4V)');
      return false;
    }

    if (file.size > MAX_FILE_SIZE) {
      setFileError(`File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max size: 500MB`);
      return false;
    }

    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file && validateFile(file)) {
      setSelectedFile(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFile && !isLoading) {
      onSubmit(selectedFile, movementType);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="card">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-100 mb-3">
            Kettlebell ANT Analyzer
          </h1>
          <p className="text-gray-400 text-lg">
            Upload a kettlebell swing or snatch set to find your anaerobic threshold.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Movement Type
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {MOVEMENT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMovementType(option.value)}
                  className={`py-3 px-4 rounded-lg font-medium transition-all ${
                    movementType === option.value
                      ? 'bg-primary text-white ring-2 ring-primary ring-offset-2 ring-offset-dark-900'
                      : 'bg-dark-700 text-gray-300 hover:bg-dark-600'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Video Upload
            </label>
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive
                  ? 'border-primary bg-primary bg-opacity-5'
                  : 'border-dark-600 hover:border-dark-500'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                type="file"
                id="video-upload"
                accept="video/mp4,video/quicktime,video/x-msvideo,video/x-m4v,.mp4,.mov,.avi,.m4v"
                onChange={handleFileChange}
                className="hidden"
                disabled={isLoading}
              />

              <div className="space-y-3">
                {selectedFile ? (
                  <>
                    <div className="text-primary text-4xl">✓</div>
                    <p className="text-gray-200 font-semibold">
                      {selectedFile.name}
                    </p>
                    <p className="text-gray-400 text-sm">
                      {(selectedFile.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                    <label
                      htmlFor="video-upload"
                      className="inline-block text-primary hover:text-primary-light cursor-pointer text-sm font-medium underline"
                    >
                      Change file
                    </label>
                  </>
                ) : (
                  <>
                    <div className="text-gray-600 text-5xl">📹</div>
                    <div>
                      <label
                        htmlFor="video-upload"
                        className="text-primary hover:text-primary-light cursor-pointer font-semibold"
                      >
                        Choose a file
                      </label>
                      <span className="text-gray-400"> or drag and drop</span>
                    </div>
                    <p className="text-gray-500 text-sm">
                      MP4, MOV, AVI, M4V (max 500MB, up to 5 minutes, 1080p)
                    </p>
                  </>
                )}
              </div>
            </div>
            {fileError && (
              <p className="mt-2 text-sm text-red-400">{fileError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={!selectedFile || isLoading}
            className="btn-primary w-full text-lg"
          >
            {isLoading ? 'Analyzing...' : 'Analyze Set'}
          </button>
        </form>
      </div>

      <div className="mt-6 text-center text-gray-500 text-sm">
        <p>Essential Fitness • For men 35+</p>
      </div>
    </div>
  );
};
