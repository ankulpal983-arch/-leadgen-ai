/**
 * Loading Screen Component
 * 
 * This component displays while the search is in progress.
 * It shows:
 * - Animated progress bar
 * - Current status message
 * - Statistics (total results, processed count)
 * - Cancel button
 * 
 * It polls the backend API to get real-time progress updates.
 */

import React, { useState, useEffect, useRef } from 'react';
import { getJobStatus, pollJobStatus, getResults } from '../utils/api';

function LoadingScreen({ jobId, searchParams, onComplete, onError }) {
  // ═══════════════════════════════════════════════════════════════
  // STATE
  // ═══════════════════════════════════════════════════════════════
  
  // Current progress percentage (0-100)
  const [progress, setProgress] = useState(0);
  
  // Status message from the backend
  const [statusMessage, setStatusMessage] = useState('Initializing search...');
  
  // Job status: 'pending', 'running', 'completed', 'failed'
  const [status, setStatus] = useState('pending');
  
  // Total number of results expected
  const [totalResults, setTotalResults] = useState(0);
  
  // Number of results processed so far
  const [processedResults, setProcessedResults] = useState(0);
  
  // Whether the search was cancelled
  const [isCancelled, setIsCancelled] = useState(false);
  
  // Polling interval reference (for cleanup)
  const pollIntervalRef = useRef(null);

  // ═══════════════════════════════════════════════════════════════
  // EFFECTS
  // ═══════════════════════════════════════════════════════════════

  useEffect(() => {
    // Start polling for progress updates
    startPolling();
    
    // Cleanup on unmount
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // ═══════════════════════════════════════════════════════════════
  // POLLING LOGIC
  // ═══════════════════════════════════════════════════════════════

  const startPolling = () => {
    // Poll every 1.5 seconds for updates
    pollIntervalRef.current = setInterval(async () => {
      if (isCancelled) return;
      
      try {
        const jobStatus = await getJobStatus(jobId);
        
        // Update state with latest status
        setStatus(jobStatus.status);
        setProgress(jobStatus.progress_percent);
        setTotalResults(jobStatus.total_results);
        setProcessedResults(jobStatus.processed_results);
        
        if (jobStatus.message) {
          setStatusMessage(jobStatus.message);
        }
        
        // Handle completion
        if (jobStatus.status === 'completed') {
          clearInterval(pollIntervalRef.current);
          setStatusMessage('Search completed! Loading results...');
          
          // Fetch the results
          const results = await getResults(jobId);
          onComplete(results);
        }
        
        // Handle failure
        if (jobStatus.status === 'failed') {
          clearInterval(pollIntervalRef.current);
          onError(jobStatus.error_message || 'Search failed. Please try again.');
        }
        
      } catch (error) {
        console.error('Error polling status:', error);
        // Don't stop polling on error, just log it
      }
    }, 1500);
  };

  // ═══════════════════════════════════════════════════════════════
  // HANDLERS
  // ═══════════════════════════════════════════════════════════════

  const handleCancel = () => {
    setIsCancelled(true);
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
    }
    onError('Search cancelled by user');
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Get a friendly status message based on progress
   */
  const getStatusDisplay = () => {
    if (status === 'pending') return 'Waiting to start...';
    if (status === 'running') {
      if (progress < 10) return 'Connecting to Google Places API...';
      if (progress < 30) return 'Searching for businesses...';
      if (progress < 60) return 'Fetching business details...';
      if (progress < 90) return 'Processing results...';
      return 'Almost done...';
    }
    if (status === 'completed') return 'Search completed!';
    if (status === 'failed') return 'Search failed';
    return statusMessage;
  };

  /**
   * Get color based on progress
   */
  const getProgressColor = () => {
    if (progress < 30) return 'from-blue-500 to-blue-600';
    if (progress < 60) return 'from-blue-500 to-purple-500';
    if (progress < 90) return 'from-purple-500 to-purple-600';
    return 'from-purple-500 to-pink-500';
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="text-center mb-10">
        <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
          Searching for <span className="text-gradient">Leads</span>
        </h2>
        <p className="text-slate-400">
          {searchParams.business_type} in {searchParams.city}
        </p>
      </div>

      {/* Loading Card */}
      <div className="card p-8 shadow-2xl">
        {/* Animated Icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            {/* Outer spinning ring */}
            <div className="w-24 h-24 rounded-full border-4 border-slate-700 border-t-blue-500 animate-spin" />
            {/* Inner pulsing circle */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 animate-pulse" />
            </div>
            {/* Center icon */}
            <div className="absolute inset-0 flex items-center justify-center">
              <svg 
                className="w-8 h-8 text-blue-400" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" 
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Status Message */}
        <div className="text-center mb-6">
          <p className="text-lg text-white font-medium mb-1">
            {getStatusDisplay()}
          </p>
          {statusMessage && statusMessage !== getStatusDisplay() && (
            <p className="text-sm text-slate-500">{statusMessage}</p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-slate-400 mb-2">
            <span>Progress</span>
            <span className="font-semibold text-white">{progress}%</span>
          </div>
          <div className="h-4 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`h-full bg-gradient-to-r ${getProgressColor()} progress-bar-fill rounded-full`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-slate-800/50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-white">{processedResults}</p>
            <p className="text-sm text-slate-400">Processed</p>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-white">{totalResults}</p>
            <p className="text-sm text-slate-400">Total Found</p>
          </div>
        </div>

        {/* Tips */}
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <svg className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm text-blue-300 font-medium mb-1">Did you know?</p>
              <p className="text-sm text-slate-400">
                Businesses without websites are often easier to reach and more likely 
                to need your services. Use the "No Website" filter to find these leads!
              </p>
            </div>
          </div>
        </div>

        {/* Cancel Button */}
        <button
          onClick={handleCancel}
          className="btn-secondary w-full"
        >
          Cancel Search
        </button>
      </div>

      {/* Estimated Time */}
      <div className="mt-6 text-center">
        <p className="text-sm text-slate-500">
          This usually takes 30-60 seconds depending on the number of results.
        </p>
      </div>
    </div>
  );
}

export default LoadingScreen;
