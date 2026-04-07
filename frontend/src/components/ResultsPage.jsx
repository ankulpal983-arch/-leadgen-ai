/**
 * Results Page Component
 * 
 * This is the main results view that combines:
 * - Results statistics header
 * - Filter panel sidebar
 * - Results table
 * - Download buttons
 * 
 * It manages the filtered results state and handles filter application.
 */

import React, { useState, useEffect } from 'react';
import ResultsTable from './ResultsTable';
import FilterPanel from './FilterPanel';
import DownloadButtons from './DownloadButtons';
import { filterResults } from '../utils/api';

function ResultsPage({ jobId, results, searchParams, onBack }) {
  // ═══════════════════════════════════════════════════════════════
  // STATE
  // ═══════════════════════════════════════════════════════════════
  
  // Current leads being displayed (may be filtered)
  const [leads, setLeads] = useState(results?.leads || []);
  
  // Total count before filtering
  const [totalCount, setTotalCount] = useState(results?.total || 0);
  
  // Count after filtering
  const [filteredCount, setFilteredCount] = useState(results?.filtered || 0);
  
  // Statistics about the results
  const [statistics, setStatistics] = useState(results?.statistics || {});
  
  // Whether filters are being applied
  const [isFiltering, setIsFiltering] = useState(false);
  
  // Currently applied filters
  const [activeFilters, setActiveFilters] = useState({});
  
  // Whether to show the filter panel (mobile toggle)
  const [showFilters, setShowFilters] = useState(false);

  // ═══════════════════════════════════════════════════════════════
  // HANDLERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Handle filter application
   * Called when user clicks "Apply Filters" in the FilterPanel
   */
  const handleApplyFilters = async (filters) => {
    setIsFiltering(true);
    setActiveFilters(filters);
    
    try {
      // Check if any filters are actually set
      const hasActiveFilters = Object.values(filters).some(v => v !== null && v !== false);
      
      if (!hasActiveFilters) {
        // No filters, show all results
        setLeads(results.leads);
        setFilteredCount(results.total);
        setStatistics(results.statistics);
      } else {
        // Apply filters via API
        const filteredResults = await filterResults(jobId, filters);
        setLeads(filteredResults.leads);
        setFilteredCount(filteredResults.filtered);
        setStatistics(filteredResults.statistics);
      }
    } catch (error) {
      console.error('Filter error:', error);
      alert('Failed to apply filters. Please try again.');
    } finally {
      setIsFiltering(false);
      // Close filter panel on mobile after applying
      setShowFilters(false);
    }
  };

  /**
   * Handle clearing all filters
   */
  const handleClearFilters = () => {
    setActiveFilters({});
    setLeads(results.leads);
    setFilteredCount(results.total);
    setStatistics(results.statistics);
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Format the business type for display
   */
  const formatBusinessType = (type) => {
    if (!type) return 'Business';
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  return (
    <div className="animate-fade-in">
      {/* Results Header */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Search <span className="text-gradient">Results</span>
            </h2>
            <p className="text-slate-400 mt-1">
              {formatBusinessType(searchParams.business_type)} in {searchParams.city}
            </p>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center space-x-3">
            {/* Mobile Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="sm:hidden btn-secondary flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>Filters</span>
            </button>
            
            {/* Download Buttons */}
            <DownloadButtons jobId={jobId} activeFilters={activeFilters} />
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="card p-4">
          <p className="text-2xl font-bold text-white">{filteredCount}</p>
          <p className="text-sm text-slate-400">Total Leads</p>
        </div>
        <div className="card p-4">
          <p className="text-2xl font-bold text-green-400">{statistics.with_phone || 0}</p>
          <p className="text-sm text-slate-400">With Phone</p>
        </div>
        <div className="card p-4">
          <p className="text-2xl font-bold text-blue-400">{statistics.with_website || 0}</p>
          <p className="text-sm text-slate-400">With Website</p>
        </div>
        <div className="card p-4">
          <p className="text-2xl font-bold text-purple-400">{statistics.without_website || 0}</p>
          <p className="text-sm text-slate-400">No Website</p>
        </div>
      </div>

      {/* Main Content: Filters + Table */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filter Panel - Desktop (always visible) / Mobile (toggleable) */}
        <div className={`
          lg:w-72 flex-shrink-0
          ${showFilters ? 'block' : 'hidden lg:block'}
        `}>
          <FilterPanel
            onApplyFilters={handleApplyFilters}
            onClearFilters={handleClearFilters}
            isLoading={isFiltering}
            statistics={statistics}
          />
        </div>

        {/* Results Table */}
        <div className="flex-1 min-w-0">
          <ResultsTable 
            leads={leads} 
            isLoading={isFiltering}
          />
          
          {/* Results Summary */}
          {filteredCount > 0 && (
            <div className="mt-4 text-center text-sm text-slate-500">
              Showing {leads.length} of {filteredCount} leads
              {Object.keys(activeFilters).length > 0 && (
                <span className="ml-2">
                  (filtered from {totalCount} total)
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResultsPage;
