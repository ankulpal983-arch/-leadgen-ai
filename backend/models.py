"""
Database Models for Lead Generation App

This file defines the SQLAlchemy models (tables) for our SQLite database.
Each class represents a table in the database.
"""

from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text
from sqlalchemy.sql import func
from database import Base


class SearchJob(Base):
    """
    Stores information about each search job.
    
    A search job represents one user search for businesses in a city.
    It tracks the progress and status of the background scraping task.
    """
    __tablename__ = "search_jobs"
    
    # Primary key - unique identifier for each job
    id = Column(String, primary_key=True, index=True)
    
    # Search parameters (what the user searched for)
    business_type = Column(String, nullable=False)  # e.g., "restaurant", "plumber"
    city = Column(String, nullable=False)           # e.g., "New York", "Los Angeles"
    
    # Job status tracking
    status = Column(String, default="pending")      # pending, running, completed, failed
    total_results = Column(Integer, default=0)      # Total businesses found
    processed_results = Column(Integer, default=0)  # How many we've processed
    progress_percent = Column(Integer, default=0)   # 0-100 progress percentage
    error_message = Column(Text, nullable=True)     # Error details if job failed
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)


class Lead(Base):
    """
    Stores individual business leads found during searches.
    
    Each lead represents one business with all its details.
    Leads are linked to a SearchJob via job_id.
    """
    __tablename__ = "leads"
    
    # Primary key
    id = Column(Integer, primary_key=True, autoincrement=True)
    
    # Foreign key - links this lead to a search job
    job_id = Column(String, nullable=False, index=True)
    
    # Business information from Google Places API
    place_id = Column(String, nullable=True)        # Google's unique place ID
    name = Column(String, nullable=False)           # Business name
    address = Column(Text, nullable=True)           # Full address
    phone = Column(String, nullable=True)           # Phone number
    website = Column(String, nullable=True)         # Website URL (null if none)
    rating = Column(Float, nullable=True)           # Google rating (1-5)
    total_reviews = Column(Integer, nullable=True)  # Number of Google reviews
    
    # Derived/calculated fields for filtering
    has_website = Column(Boolean, default=False)    # True if website exists
    
    # Category information
    business_type = Column(String, nullable=True)   # The type of business
    
    # Location details (if available)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    
    # Additional data from Google Places
    google_maps_url = Column(String, nullable=True) # Link to Google Maps
    photos = Column(Text, nullable=True)            # JSON string of photo references
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
