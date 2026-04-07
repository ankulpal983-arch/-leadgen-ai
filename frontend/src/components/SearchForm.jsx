/**
 * Search Form Component
 * 
 * This component displays the main search form with:
 * - Business type dropdown
 * - City dropdown
 * - Results count slider
 * - Filter checkboxes
 * - Generate Leads button
 * 
 * It handles form validation and submits the search to the API.
 */

import React, { useState } from 'react';
import { startSearch } from '../utils/api';

// ═══════════════════════════════════════════════════════════════
// DATA OPTIONS
// ═══════════════════════════════════════════════════════════════

// Business types available for search
const BUSINESS_TYPES = [
  { value: '', label: 'Select Business Type', disabled: true },
  { value: 'dermatologist', label: 'Dermatologist' },
  { value: 'dentist', label: 'Dentist' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'gym', label: 'Gym / Fitness Center' },
  { value: 'salon', label: 'Hair Salon / Beauty Salon' },
  { value: 'lawyer', label: 'Lawyer / Law Firm' },
  { value: 'plumber', label: 'Plumber' },
  { value: 'electrician', label: 'Electrician' },
  { value: 'doctor', label: 'Doctor / Clinic' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'hotel', label: 'Hotel' },
  { value: 'cafe', label: 'Cafe / Coffee Shop' },
  { value: 'bakery', label: 'Bakery' },
  { value: 'mechanic', label: 'Auto Mechanic' },
  { value: 'realtor', label: 'Real Estate Agent' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'consultant', label: 'Business Consultant' },
  { value: 'contractor', label: 'General Contractor' },
  { value: 'cleaning', label: 'Cleaning Service' },
  { value: 'landscaping', label: 'Landscaping Service' },
  { value: 'pet_grooming', label: 'Pet Grooming' },
  { value: 'veterinarian', label: 'Veterinarian' },
  { value: 'daycare', label: 'Daycare / Preschool' },
  { value: 'tutor', label: 'Tutoring Service' },
  { value: 'photographer', label: 'Photographer' },
];

// Cities available for search
const CITIES = [
  { value: '', label: 'Select City', disabled: true },
  { value: 'Bhopal', label: 'Bhopal' },
  { value: 'Indore', label: 'Indore' },
  { value: 'Mumbai', label: 'Mumbai' },
  { value: 'Delhi', label: 'Delhi' },
  { value: 'Bangalore', label: 'Bangalore' },
  { value: 'Hyderabad', label: 'Hyderabad' },
  { value: 'Chennai', label: 'Chennai' },
  { value: 'Kolkata', label: 'Kolkata' },
  { value: 'Pune', label: 'Pune' },
  { value: 'Ahmedabad', label: 'Ahmedabad' },
  { value: 'Jaipur', label: 'Jaipur' },
  { value: 'Lucknow', label: 'Lucknow' },
  { value: 'Kanpur', label: 'Kanpur' },
  { value: 'Nagpur', label: 'Nagpur' },
  { value: 'Patna', label: 'Patna' },
  { value: 'New York', label: 'New York' },
  { value: 'Los Angeles', label: 'Los Angeles' },
  { value: 'Chicago', label: 'Chicago' },
  { value: 'Houston', label: 'Houston' },
  { value: 'Phoenix', label: 'Phoenix' },
  { value: 'London', label: 'London' },
  { value: 'Toronto', label: 'Toronto' },
  { value: 'Sydney', label: 'Sydney' },
  { value: 'Dubai', label: 'Dubai' },
  { value: 'Singapore', label: 'Singapore' },
];

// ═══════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════

function SearchForm({ onSearchStart }) {
  // ═══════════════════════════════════════════════════════════════
  // STATE
  // ═══════════════════════════════════════════════════════════════
  
  // Form field values
  const [businessType, setBusinessType] = useState('');
  const [city, setCity] = useState('');
  const [maxResults, setMaxResults] = useState(60);
  
  // Filter checkboxes
  const [filters, setFilters] = useState({
    noWebsite: false,
    hasPhone: false,
    rating4Plus: false,
    rating35Plus: false,
  });
  
  // Loading state
  const [isLoading, setIsLoading] = useState(false);
  
  // Validation errors
  const [errors, setErrors] = useState({});

  // ═══════════════════════════════════════════════════════════════
  // HANDLERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Handle filter checkbox changes
   */
  const handleFilterChange = (filterName) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: !prev[filterName]
    }));
    
    // Clear error when user makes a change
    if (errors[filterName]) {
      setErrors(prev => ({ ...prev, [filterName]: null }));
    }
  };

  /**
   * Validate the form before submission
   */
  const validateForm = () => {
    const newErrors = {};
    
    if (!businessType) {
      newErrors.businessType = 'Please select a business type';
    }
    
    if (!city) {
      newErrors.city = 'Please select a city';
    }
    
    // Rating filters are mutually exclusive
    if (filters.rating4Plus && filters.rating35Plus) {
      newErrors.rating = 'Please select only one rating filter';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * Handle form submission
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Prepare search parameters
      const searchParams = {
        business_type: businessType,
        city: city,
        max_results: maxResults,
      };
      
      // Start the search
      const response = await startSearch(searchParams);
      
      // Notify parent component
      onSearchStart(searchParams, response.job_id);
      
    } catch (error) {
      console.error('Search failed:', error);
      setErrors({ submit: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Get the minimum rating based on selected filters
   */
  const getMinRating = () => {
    if (filters.rating4Plus) return 4.0;
    if (filters.rating35Plus) return 3.5;
    return null;
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <div className="max-w-2xl mx-auto animate-slide-up">
      {/* Hero Section */}
      <div className="text-center mb-10">
        <h2 className="text-4xl sm:text-5xl font-bold text-white mb-4">
          Find Business <span className="text-gradient">Leads</span>
        </h2>
        <p className="text-slate-400 text-lg max-w-lg mx-auto">
          Search for businesses in any city and export their contact information. 
          Perfect for sales, marketing, and outreach.
        </p>
      </div>

      {/* Search Form Card */}
      <div className="card p-6 sm:p-8 shadow-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Business Type Dropdown */}
          <div>
            <label 
              htmlFor="businessType" 
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              Business Type
            </label>
            <select
              id="businessType"
              value={businessType}
              onChange={(e) => {
                setBusinessType(e.target.value);
                if (errors.businessType) {
                  setErrors(prev => ({ ...prev, businessType: null }));
                }
              }}
              className={`form-input ${errors.businessType ? 'border-red-500' : ''}`}
              disabled={isLoading}
            >
              {BUSINESS_TYPES.map((type) => (
                <option 
                  key={type.value} 
                  value={type.value}
                  disabled={type.disabled}
                >
                  {type.label}
                </option>
              ))}
            </select>
            {errors.businessType && (
              <p className="mt-1 text-sm text-red-400">{errors.businessType}</p>
            )}
          </div>

          {/* City Dropdown */}
          <div>
            <label 
              htmlFor="city" 
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              City
            </label>
            <select
              id="city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (errors.city) {
                  setErrors(prev => ({ ...prev, city: null }));
                }
              }}
              className={`form-input ${errors.city ? 'border-red-500' : ''}`}
              disabled={isLoading}
            >
              {CITIES.map((cityOption) => (
                <option 
                  key={cityOption.value} 
                  value={cityOption.value}
                  disabled={cityOption.disabled}
                >
                  {cityOption.label}
                </option>
              ))}
            </select>
            {errors.city && (
              <p className="mt-1 text-sm text-red-400">{errors.city}</p>
            )}
          </div>

          {/* Results Count Slider */}
          <div>
            <label 
              htmlFor="maxResults" 
              className="block text-sm font-medium text-slate-300 mb-2"
            >
              Number of Results: <span className="text-blue-400 font-semibold">{maxResults}</span>
            </label>
            <input
              type="range"
              id="maxResults"
              min="10"
              max="60"
              step="10"
              value={maxResults}
              onChange={(e) => setMaxResults(Number(e.target.value))}
              className="w-full"
              disabled={isLoading}
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>10</span>
              <span>20</span>
              <span>30</span>
              <span>40</span>
              <span>50</span>
              <span>60</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Note: Google Places API returns maximum 60 results per search.
            </p>
          </div>

          {/* Filter Checkboxes */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">
              Filters (Optional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* No Website Filter */}
              <label className="flex items-center space-x-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.noWebsite}
                  onChange={() => handleFilterChange('noWebsite')}
                  disabled={isLoading}
                />
                <span className="text-slate-300 text-sm">No Website</span>
              </label>

              {/* Has Phone Filter */}
              <label className="flex items-center space-x-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.hasPhone}
                  onChange={() => handleFilterChange('hasPhone')}
                  disabled={isLoading}
                />
                <span className="text-slate-300 text-sm">Has Phone</span>
              </label>

              {/* Rating 4+ Filter */}
              <label className="flex items-center space-x-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.rating4Plus}
                  onChange={() => handleFilterChange('rating4Plus')}
                  disabled={isLoading}
                />
                <span className="text-slate-300 text-sm">Rating 4+ ⭐</span>
              </label>

              {/* Rating 3.5+ Filter */}
              <label className="flex items-center space-x-3 p-3 rounded-lg bg-slate-800/50 border border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors">
                <input
                  type="checkbox"
                  checked={filters.rating35Plus}
                  onChange={() => handleFilterChange('rating35Plus')}
                  disabled={isLoading}
                />
                <span className="text-slate-300 text-sm">Rating 3.5+ ⭐</span>
              </label>
            </div>
            {errors.rating && (
              <p className="mt-2 text-sm text-red-400">{errors.rating}</p>
            )}
          </div>

          {/* Submit Error */}
          {errors.submit && (
            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400">
              {errors.submit}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary w-full py-4 text-lg flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Starting Search...</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span>Generate Leads</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Features Section */}
      <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="text-center p-6">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-blue-500/10 flex items-center justify-center">
            <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h3 className="text-white font-semibold mb-2">Google Places Data</h3>
          <p className="text-slate-400 text-sm">Access millions of business listings from Google Maps</p>
        </div>

        <div className="text-center p-6">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-purple-500/10 flex items-center justify-center">
            <svg className="w-6 h-6 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-white font-semibold mb-2">Export to CSV/Excel</h3>
          <p className="text-slate-400 text-sm">Download results in your preferred format</p>
        </div>

        <div className="text-center p-6">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-green-500/10 flex items-center justify-center">
            <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          </div>
          <h3 className="text-white font-semibold mb-2">Smart Filters</h3>
          <p className="text-slate-400 text-sm">Filter by rating, reviews, website, and more</p>
        </div>
      </div>
    </div>
  );
}

export default SearchForm;
