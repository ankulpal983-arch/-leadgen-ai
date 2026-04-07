/**
 * Results Table Component
 * 
 * This component displays the leads in a responsive table format.
 * Columns: Name, Address, Phone, Rating, Reviews, Has Website, Google Maps Link
 * 
 * Features:
 * - Responsive design (horizontal scroll on mobile)
 * - Clickable Google Maps links
 * - Star rating display
 * - Website yes/no indicator
 * - Loading state
 */

import React from 'react';

function ResultsTable({ leads, isLoading }) {
  // ═══════════════════════════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════════════════════════

  /**
   * Format rating with stars
   */
  const formatRating = (rating) => {
    if (!rating) return '-';
    const stars = '⭐'.repeat(Math.floor(rating));
    return (
      <span title={`${rating} out of 5 stars`}>
        {rating} {stars}
      </span>
    );
  };

  /**
   * Format phone number for display
   */
  const formatPhone = (phone) => {
    if (!phone) return (
      <span className="text-slate-500">-</span>
    );
    return (
      <a 
        href={`tel:${phone.replace(/\s/g, '')}`}
        className="text-blue-400 hover:text-blue-300 transition-colors"
      >
        {phone}
      </a>
    );
  };

  /**
   * Truncate long text
   */
  const truncateText = (text, maxLength = 40) => {
    if (!text) return '-';
    if (text.length <= maxLength) return text;
    return (
      <span title={text}>
        {text.substring(0, maxLength)}...
      </span>
    );
  };

  // ═══════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════

  // Loading State
  if (isLoading) {
    return (
      <div className="card p-8">
        <div className="flex items-center justify-center space-x-3">
          <div className="w-5 h-5 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <span className="text-slate-400">Applying filters...</span>
        </div>
      </div>
    );
  }

  // Empty State
  if (!leads || leads.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-800 flex items-center justify-center">
          <svg className="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No leads found</h3>
        <p className="text-slate-400 max-w-md mx-auto">
          Try adjusting your filters or start a new search with different criteria.
        </p>
      </div>
    );
  }

  // Results Table
  return (
    <div className="table-container">
      <table className="table">
        <thead>
          <tr>
            <th className="min-w-[150px]">Name</th>
            <th className="min-w-[200px]">Address</th>
            <th className="min-w-[130px]">Phone</th>
            <th className="min-w-[100px]">Rating</th>
            <th className="min-w-[80px]">Reviews</th>
            <th className="min-w-[100px]">Website</th>
            <th className="min-w-[80px]">Map</th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead, index) => (
            <tr key={lead.id || index} className="group">
              {/* Name */}
              <td className="font-medium text-white">
                {truncateText(lead.name, 30)}
              </td>
              
              {/* Address */}
              <td className="text-slate-300">
                {truncateText(lead.address, 35)}
              </td>
              
              {/* Phone */}
              <td>
                {formatPhone(lead.phone)}
              </td>
              
              {/* Rating */}
              <td>
                <span className="text-yellow-400">
                  {formatRating(lead.rating)}
                </span>
              </td>
              
              {/* Reviews */}
              <td className="text-slate-300">
                {lead.total_reviews?.toLocaleString() || '-'}
              </td>
              
              {/* Has Website */}
              <td>
                {lead.has_website ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Yes
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    No
                  </span>
                )}
              </td>
              
              {/* Google Maps Link */}
              <td>
                {lead.google_maps_url ? (
                  <a
                    href={lead.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-blue-400 hover:text-blue-300 transition-colors"
                    title="Open in Google Maps"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="ml-1 text-sm">View</span>
                  </a>
                ) : (
                  <span className="text-slate-500">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ResultsTable;
