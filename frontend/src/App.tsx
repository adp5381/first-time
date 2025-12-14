import React, { useState } from 'react';
import axios from 'axios';
import { UploadForm } from './components/UploadForm';
import { ProcessingState } from './components/ProcessingState';
import { ResultsDashboard } from './components/ResultsDashboard';
import { ErrorDisplay } from './components/ErrorDisplay';
import { AnalysisResult, MovementType } from './types';

type AppState = 'upload' | 'processing' | 'results' | 'error';

const API_URL = import.meta.env.VITE_API_URL || '';

function App() {
  const [state, setState] = useState<AppState>('upload');
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (file: File, movementType: MovementType) => {
    setState('processing');
    setUploadProgress(0);
    setError('');

    const formData = new FormData();
    formData.append('video', file);
    formData.append('movementType', movementType);

    try {
      const response = await axios.post<AnalysisResult>(
        `${API_URL}/api/analyze`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            const progress = progressEvent.total
              ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
              : 0;
            setUploadProgress(progress);
          },
        }
      );

      setResult(response.data);
      setState('results');
    } catch (err: any) {
      console.error('Analysis error:', err);

      let errorMessage = 'An unexpected error occurred. Please try again.';

      if (err.response?.data?.detail) {
        errorMessage = err.response.data.detail;
      } else if (err.response?.status === 413) {
        errorMessage = 'Video file is too large. Please upload a file smaller than 500MB.';
      } else if (err.response?.status === 400) {
        errorMessage = 'Invalid video format or movement type. Please check your input.';
      } else if (err.message === 'Network Error') {
        errorMessage = 'Could not connect to the server. Please ensure the backend is running.';
      }

      setError(errorMessage);
      setState('error');
    }
  };

  const handleReset = () => {
    setState('upload');
    setResult(null);
    setError('');
    setUploadProgress(0);
  };

  return (
    <div className="min-h-screen bg-dark-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {state === 'upload' && (
          <UploadForm onSubmit={handleSubmit} isLoading={false} />
        )}

        {state === 'processing' && (
          <ProcessingState uploadProgress={uploadProgress} />
        )}

        {state === 'results' && result && (
          <ResultsDashboard result={result} onReset={handleReset} />
        )}

        {state === 'error' && (
          <ErrorDisplay error={error} onReset={handleReset} />
        )}
      </div>
    </div>
  );
}

export default App;
