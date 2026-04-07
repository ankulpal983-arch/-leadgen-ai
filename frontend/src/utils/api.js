/**
 * API Utility Module
 * 
 * This file contains all the functions for communicating with the backend API.
 * It uses axios for HTTP requests and provides a clean interface for the components.
 * 
 * Backend API Base URL: http://localhost:8000
 */

import axios from 'axios';

// ═══════════════════════════════════════════════════════════════
// API CONFIGURATION
// ═══════════════════════════════════════════════════════════════

// Base URL for the backend API
// In development, Vite's proxy will forward requests to the backend
// In production, this should be your actual API URL
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

// Create an axios instance with default configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add request interceptor for logging (development only)
api.interceptors.request.use(
  (config) => {
    console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// ═══════════════════════════════════════════════════════════════
// SEARCH API FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Start a new search job
 * 
 * @param {Object} searchParams - Search parameters
 * @param {string} searchParams.business_type - Type of business (e.g., "restaurant")
 * @param {string} searchParams.city - City to search in (e.g., "New York")
 * @returns {Promise<Object>} - Job ID and status
 * 
 * Example response:
 * {
 *   "job_id": "550e8400-e29b-41d4-a716-446655440000",
 *   "message": "Search started successfully",
 *   "status": "pending"
 * }
 */
export const startSearch = async (searchParams) => {
  try {
    const response = await api.post('/search', searchParams);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to start search. Please try again.'
    );
  }
};

/**
 * Get the status of a search job
 * 
 * @param {string} jobId - The job ID returned from startSearch
 * @returns {Promise<Object>} - Job status and progress
 * 
 * Example response:
 * {
 *   "job_id": "550e8400-e29b-41d4-a716-446655440000",
 *   "status": "running",
 *   "progress_percent": 45,
 *   "total_results": 60,
 *   "processed_results": 27,
 *   "message": "Processing Joe's Pizza..."
 * }
 */
export const getJobStatus = async (jobId) => {
  try {
    const response = await api.get(`/status/${jobId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to get job status.'
    );
  }
};

/**
 * Poll job status until completion
 * 
 * This is a helper function that continuously polls the status endpoint
 * until the job is completed or failed.
 * 
 * @param {string} jobId - The job ID
 * @param {Function} onProgress - Callback function called on each poll
 * @param {number} interval - Polling interval in milliseconds (default: 2000)
 * @returns {Promise<Object>} - Final job status
 */
export const pollJobStatus = async (jobId, onProgress, interval = 2000) => {
  return new Promise((resolve, reject) => {
    const poll = async () => {
      try {
        const status = await getJobStatus(jobId);
        
        // Call the progress callback
        if (onProgress) {
          onProgress(status);
        }
        
        // Check if job is complete or failed
        if (status.status === 'completed') {
          resolve(status);
        } else if (status.status === 'failed') {
          reject(new Error(status.error_message || 'Search failed'));
        } else {
          // Continue polling
          setTimeout(poll, interval);
        }
      } catch (error) {
        reject(error);
      }
    };
    
    // Start polling
    poll();
  });
};

// ═══════════════════════════════════════════════════════════════
// RESULTS API FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get search results (leads) for a job
 * 
 * @param {string} jobId - The job ID
 * @param {Object} options - Pagination options
 * @param {number} options.skip - Number of records to skip
 * @param {number} options.limit - Maximum records to return
 * @returns {Promise<Object>} - Leads data with statistics
 * 
 * Example response:
 * {
 *   "job_id": "550e8400-e29b-41d4-a716-446655440000",
 *   "total": 60,
 *   "filtered": 60,
 *   "leads": [...],
 *   "statistics": {...}
 * }
 */
export const getResults = async (jobId, options = {}) => {
  const { skip = 0, limit = 100 } = options;
  
  try {
    const response = await api.get(`/results/${jobId}`, {
      params: { skip, limit }
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to get results.'
    );
  }
};

/**
 * Apply filters to search results
 * 
 * @param {string} jobId - The job ID
 * @param {Object} filters - Filter criteria
 * @param {boolean} filters.no_website - Only businesses without websites
 * @param {boolean} filters.has_website - Only businesses with websites
 * @param {number} filters.min_rating - Minimum rating (0-5)
 * @param {number} filters.max_rating - Maximum rating (0-5)
 * @param {number} filters.min_reviews - Minimum number of reviews
 * @param {number} filters.max_reviews - Maximum number of reviews
 * @param {boolean} filters.has_phone - Only businesses with phone numbers
 * @returns {Promise<Object>} - Filtered leads
 */
export const filterResults = async (jobId, filters) => {
  try {
    const response = await api.post(`/filter/${jobId}`, filters);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to apply filters.'
    );
  }
};

// ═══════════════════════════════════════════════════════════════
// DOWNLOAD API FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Download results as CSV or Excel file
 * 
 * @param {string} jobId - The job ID
 * @param {string} format - 'csv' or 'excel'
 * @param {Object} filters - Optional filters to apply before download
 * @returns {Promise<Blob>} - File blob for download
 */
export const downloadResults = async (jobId, format = 'csv', filters = {}) => {
  try {
    // Build query parameters
    const params = { format, ...filters };
    
    const response = await api.get(`/download/${jobId}`, {
      params,
      responseType: 'blob', // Important for file downloads
    });
    
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to download file.'
    );
  }
};

/**
 * Trigger a file download in the browser
 * 
 * @param {Blob} blob - File blob
 * @param {string} filename - Name for the downloaded file
 */
export const triggerDownload = (blob, filename) => {
  // Create a temporary URL for the blob
  const url = window.URL.createObjectURL(blob);
  
  // Create a temporary link element
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  
  // Trigger the download
  document.body.appendChild(link);
  link.click();
  
  // Clean up
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

// ═══════════════════════════════════════════════════════════════
// JOBS API FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * List all search jobs
 * 
 * @param {Object} options - Pagination options
 * @returns {Promise<Object>} - List of jobs
 */
export const listJobs = async (options = {}) => {
  const { skip = 0, limit = 20 } = options;
  
  try {
    const response = await api.get('/jobs', {
      params: { skip, limit }
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to list jobs.'
    );
  }
};

/**
 * Delete a search job
 * 
 * @param {string} jobId - The job ID to delete
 * @returns {Promise<Object>} - Confirmation message
 */
export const deleteJob = async (jobId) => {
  try {
    const response = await api.delete(`/jobs/${jobId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 
      'Failed to delete job.'
    );
  }
};

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Check if the backend API is available
 * 
 * @returns {Promise<boolean>} - True if API is reachable
 */
export const checkApiHealth = async () => {
  try {
    // Try to fetch the root endpoint
    const response = await axios.get('/', {
      baseURL: API_BASE_URL.replace('/api', ''),
      timeout: 5000
    });
    return response.status === 200;
  } catch (error) {
    console.error('API health check failed:', error.message);
    return false;
  }
};

/**
 * Format a phone number for display
 * 
 * @param {string} phone - Raw phone number
 * @returns {string} - Formatted phone number
 */
export const formatPhone = (phone) => {
  if (!phone) return 'N/A';
  return phone;
};

/**
 * Format a rating with stars
 * 
 * @param {number} rating - Rating value (0-5)
 * @returns {string} - Rating with star emoji
 */
export const formatRating = (rating) => {
  if (!rating) return 'N/A';
  const stars = '⭐'.repeat(Math.round(rating));
  return `${rating} ${stars}`;
};

/**
 * Truncate text to a maximum length
 * 
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @returns {string} - Truncated text
 */
export const truncateText = (text, maxLength = 50) => {
  if (!text) return 'N/A';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// Export the configured axios instance for advanced use cases
export default api;
