"""
Google Places API Scraper for Lead Generation

This file handles all interactions with the Google Places API.
It fetches business data based on search queries and extracts relevant information.

Google Places API Documentation:
https://developers.google.com/maps/documentation/places/web-service/overview
"""

import requests
import os
from typing import List, Dict, Optional
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Get the Google Places API key from environment variables
GOOGLE_PLACES_API_KEY = os.getenv("GOOGLE_PLACES_API_KEY")

# Google Places API endpoints
PLACES_TEXTSEARCH_URL = "https://maps.googleapis.com/maps/api/place/textsearch/json"
PLACES_DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"


def search_places(business_type: str, city: str, max_results: int = 60) -> List[Dict]:
    """
    Search for businesses using Google Places Text Search API.
    
    The Text Search API takes a text query (like "restaurants in New York")
    and returns matching places. It returns up to 60 results per query
    (20 per page, 3 pages max).
    
    Args:
        business_type: Type of business (e.g., "restaurant", "plumber", "dentist")
        city: City to search in (e.g., "New York", "Los Angeles")
        max_results: Maximum number of results to return (default 60, max 60)
    
    Returns:
        List of dictionaries containing basic place information
        Each dictionary contains: place_id, name, formatted_address, etc.
    
    Raises:
        ValueError: If GOOGLE_PLACES_API_KEY is not set
        Exception: If the API request fails
    """
    # Check if API key is configured
    if not GOOGLE_PLACES_API_KEY:
        raise ValueError("GOOGLE_PLACES_API_KEY not found in environment variables")
    
    # Build the search query
    # Format: "business_type in city" (e.g., "restaurants in New York")
    query = f"{business_type} in {city}"
    
    all_results = []
    next_page_token = None
    page_count = 0
    max_pages = 3  # Google Places API limits to 3 pages (60 results)
    
    print(f"🔍 Searching for: {query}")
    
    while page_count < max_pages and len(all_results) < max_results:
        # Prepare API request parameters
        params = {
            "query": query,
            "key": GOOGLE_PLACES_API_KEY,
            "type": "business"  # Filter to business establishments
        }
        
        # Add page token if we have one (for pagination)
        if next_page_token:
            params["pagetoken"] = next_page_token
        
        # Make the API request
        try:
            response = requests.get(PLACES_TEXTSEARCH_URL, params=params, timeout=30)
            response.raise_for_status()  # Raise exception for bad status codes
        except requests.RequestException as e:
            print(f"❌ API request failed: {e}")
            raise Exception(f"Failed to fetch data from Google Places API: {e}")
        
        # Parse the response
        data = response.json()
        
        # Check for API errors
        if data.get("status") != "OK" and data.get("status") != "ZERO_RESULTS":
            error_msg = data.get("error_message", data.get("status", "Unknown error"))
            raise Exception(f"Google Places API error: {error_msg}")
        
        # Add results to our list
        results = data.get("results", [])
        all_results.extend(results)
        print(f"  📄 Page {page_count + 1}: Found {len(results)} results")
        
        # Check if there are more results
        next_page_token = data.get("next_page_token")
        if not next_page_token:
            break  # No more pages available
        
        # Google requires a delay before requesting the next page
        import time
        time.sleep(2)  # Wait 2 seconds for the token to become valid
        
        page_count += 1
    
    print(f"✅ Total results found: {len(all_results)}")
    return all_results[:max_results]


def get_place_details(place_id: str) -> Dict:
    """
    Get detailed information about a specific place using Place Details API.
    
    The Text Search API only returns basic information. To get phone numbers,
    websites, and other details, we need to make a separate Details API call.
    
    Args:
        place_id: Google's unique identifier for the place
    
    Returns:
        Dictionary containing detailed place information including:
        - phone number
        - website URL
        - opening hours
        - photos
        - etc.
    """
    if not GOOGLE_PLACES_API_KEY:
        raise ValueError("GOOGLE_PLACES_API_KEY not found in environment variables")
    
    # Specify which fields we want to retrieve
    # This helps reduce API costs (Google charges per field)
    fields = [
        "name",
        "formatted_address",
        "formatted_phone_number",
        "website",
        "rating",
        "user_ratings_total",
        "url",  # Google Maps URL
        "geometry",  # For lat/lng coordinates
        "photos",
        "types",  # Business categories
        "place_id"
    ]
    
    params = {
        "place_id": place_id,
        "fields": ",".join(fields),
        "key": GOOGLE_PLACES_API_KEY
    }
    
    try:
        response = requests.get(PLACES_DETAILS_URL, params=params, timeout=30)
        response.raise_for_status()
    except requests.RequestException as e:
        print(f"❌ Details API request failed: {e}")
        return {}  # Return empty dict on failure
    
    data = response.json()
    
    if data.get("status") != "OK":
        print(f"⚠️ Place Details API error: {data.get('status')}")
        return {}
    
    return data.get("result", {})


def process_place_data(place_summary: Dict, details: Dict) -> Dict:
    """
    Combine and process data from Text Search and Details APIs.
    
    This function merges the basic info from Text Search with detailed info
    from Details API, and calculates derived fields like 'has_website'.
    
    Args:
        place_summary: Data from Text Search API
        details: Data from Details API
    
    Returns:
        Processed lead dictionary ready for database storage
    """
    # Get location coordinates if available
    geometry = details.get("geometry", {})
    location = geometry.get("location", {})
    
    # Extract website URL (could be in details or None)
    website = details.get("website")
    
    # Build the processed lead object
    lead = {
        # IDs
        "place_id": place_summary.get("place_id") or details.get("place_id"),
        
        # Basic info (prefer details if available, fallback to summary)
        "name": details.get("name") or place_summary.get("name", "Unknown"),
        "address": details.get("formatted_address") or place_summary.get("formatted_address", ""),
        
        # Contact info (only available from details API)
        "phone": details.get("formatted_phone_number"),
        "website": website,
        
        # Rating info
        "rating": details.get("rating") or place_summary.get("rating"),
        "total_reviews": details.get("user_ratings_total") or place_summary.get("user_ratings_total"),
        
        # Derived fields for filtering
        "has_website": website is not None and website.strip() != "",
        
        # Location
        "latitude": location.get("lat"),
        "longitude": location.get("lng"),
        
        # Additional data
        "google_maps_url": details.get("url"),
        "business_type": ", ".join(details.get("types", [])) if details.get("types") else None,
        "photos": str(details.get("photos", [])) if details.get("photos") else None
    }
    
    return lead


def scrape_leads(business_type: str, city: str, progress_callback=None) -> List[Dict]:
    """
    Main function to scrape leads for a business type in a city.
    
    This function orchestrates the entire scraping process:
    1. Search for places using Text Search API
    2. For each place, fetch detailed information
    3. Process and combine the data
    4. Return a list of processed leads
    
    Args:
        business_type: Type of business to search for
        city: City to search in
        progress_callback: Optional function to call with progress updates
                          Function signature: callback(current, total, message)
    
    Returns:
        List of processed lead dictionaries
    """
    # Step 1: Search for places
    places = search_places(business_type, city)
    total = len(places)
    
    if total == 0:
        return []
    
    print(f"🔄 Fetching details for {total} places...")
    
    # Step 2: Fetch details for each place
    leads = []
    for index, place in enumerate(places):
        place_id = place.get("place_id")
        
        if not place_id:
            continue
        
        # Report progress
        if progress_callback:
            progress_callback(index, total, f"Processing {place.get('name', 'Unknown')}")
        
        # Get detailed information
        try:
            details = get_place_details(place_id)
            lead = process_place_data(place, details)
            leads.append(lead)
            print(f"  ✅ {lead['name'][:50]}...")
        except Exception as e:
            print(f"  ❌ Error processing {place.get('name', 'Unknown')}: {e}")
            continue
    
    print(f"✅ Successfully processed {len(leads)} leads")
    return leads
