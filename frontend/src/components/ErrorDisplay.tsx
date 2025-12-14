import React from 'react';

interface ErrorDisplayProps {
  error: string;
  onReset: () => void;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ error, onReset }) => {
  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="card border-red-900">
        <div className="text-center space-y-4">
          <div className="text-red-500 text-5xl">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-100">Analysis Error</h2>
          <p className="text-gray-300">{error}</p>

          <div className="pt-4">
            <button onClick={onReset} className="btn-primary">
              Try Again
            </button>
          </div>

          <div className="pt-4 border-t border-dark-600 text-left">
            <p className="text-sm text-gray-400 font-semibold mb-2">
              Common issues:
            </p>
            <ul className="text-sm text-gray-500 space-y-1 list-disc list-inside">
              <li>Video is too short (less than 10 reps)</li>
              <li>No clear kettlebell swings or snatches detected</li>
              <li>Poor lighting or camera angle obscures movement</li>
              <li>File format not supported</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
