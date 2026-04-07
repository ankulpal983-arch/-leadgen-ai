/**
 * Main App Component
 * 
 * This is the root component of our React application.
 * It manages the global state and routes between different views.
 * 
 * State Management:
 * - currentView: 'home' | 'loading' | 'results'
 * - jobId: ID of the current search job
 * - searchParams: Parameters used for the search
 * - results: The leads data
 * - error: Any error messages
 */

import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Import components
import SearchForm from './components/SearchForm';
import LoadingScreen from './components/LoadingScreen';
import ResultsPage from './components/ResultsPage';

function App() {
  // ═══════════════════════════════════════════════════════════════
  // GLOBAL STATE
  // ═══════════════════════════════════════════════════════════════
  
  // Current view: 'home', 'loading', or 'results'
  const [currentView, setCurrentView] = useState('home');
  
  // Job ID for the current search
  const [jobId, setJobId] = useState(null);
  
  // Search parameters (business type, city, etc.)
  const [searchParams, setSearchParams] = useState(null);
  
  // Search results (leads data)
  const [results, setResults] = useState(null);
  
  // Error message
  const [error, setError] = useState(null);

  // ═══════════════════════════════════════════════════════════════
  // EVENT HANDLERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Handle search form submission
   * Called when user clicks "Generate Leads" button
   */
  const handleSearchStart = (params, id) => {
    setSearchParams(params);
    setJobId(id);
    setCurrentView('loading');
    setError(null);
  };

  /**
   * Handle search completion
   * Called when the search job finishes successfully
   */
  const handleSearchComplete = (data) => {
    setResults(data);
    setCurrentView('results');
  };

  /**
   * Handle search error
   * Called when the search job fails
   */
  const handleSearchError = (errorMessage) => {
    setError(errorMessage);
    setCurrentView('home');
  };

  /**
   * Handle going back to home
   * Called when user wants to start a new search
   */
  const handleBackToHome = () => {
    setCurrentView('home');
    setJobId(null);
    setResults(null);
    setError(null);
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-950 via-dark-900 to-dark-800">
      {/* Header */}
      <header className="border-b border-slate-800 bg-dark-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <svg 
                  className="w-6 h-6 text-white" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" 
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">
                  Lead<span className="text-gradient">Gen</span>
                </h1>
                <p className="text-xs text-slate-400">Business Lead Finder</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex items-center space-x-4">
              {currentView !== 'home' && (
                <button
                  onClick={handleBackToHome}
                  className="text-slate-400 hover:text-white transition-colors text-sm flex items-center space-x-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  <span>New Search</span>
                </button>
              )}
              
              {/* GitHub Link */}
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                </svg>
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 animate-fade-in">
            <div className="flex items-center space-x-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* View Router */}
        {currentView === 'home' && (
          <SearchForm 
            onSearchStart={handleSearchStart} 
          />
        )}

        {currentView === 'loading' && (
          <LoadingScreen
            jobId={jobId}
            searchParams={searchParams}
            onComplete={handleSearchComplete}
            onError={handleSearchError}
          />
        )}

        {currentView === 'results' && results && (
          <ResultsPage
            jobId={jobId}
            results={results}
            searchParams={searchParams}
            onBack={handleBackToHome}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between text-sm text-slate-500">
            <p>© 2024 LeadGen. Built with React + FastAPI.</p>
            <p className="mt-2 sm:mt-0">
              Powered by <span className="text-slate-400">Google Places API</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
