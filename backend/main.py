"""
Lead Generation API - FastAPI Backend

This is the main FastAPI application that provides REST API endpoints
for the lead generation web app. It handles:
- Starting search jobs
- Tracking job progress
- Retrieving and filtering results
- Exporting data to CSV/Excel

Run with: uvicorn main:app --reload --host 0.0.0.0 --port 8000
"""

import os
import uuid
import threading
from typing import Optional, List
from datetime import datetime
from contextlib import contextmanager

from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Import our modules
from database import get_db, init_db, SessionLocal
from models import SearchJob, Lead
from scraper import scrape_leads
from filters import LeadFilter, get_filter_statistics
from export import export_to_csv, export_to_excel, get_export_filename, get_content_type

# ═══════════════════════════════════════════════════════════════
# FASTAPI APP SETUP
# ═══════════════════════════════════════════════════════════════

# Create the FastAPI application
app = FastAPI(
    title="Lead Generation API",
    description="API for scraping and filtering business leads from Google Places",
    version="1.0.0"
)

# Enable CORS (Cross-Origin Resource Sharing)
# This allows the frontend (running on a different port/domain) to make requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins (change this in production!)
    allow_credentials=True,
    allow_methods=["*"],  # Allow all HTTP methods
    allow_headers=["*"],  # Allow all headers
)

# ═══════════════════════════════════════════════════════════════
# PYDANTIC MODELS (Request/Response Schemas)
# ═══════════════════════════════════════════════════════════════

class SearchRequest(BaseModel):
    """
    Request body for starting a new search.
    
    Attributes:
        business_type: Type of business to search for (e.g., "restaurant")
        city: City to search in (e.g., "New York")
    """
    business_type: str = Field(..., min_length=1, description="Type of business to search")
    city: str = Field(..., min_length=1, description="City to search in")


class FilterRequest(BaseModel):
    """
    Request body for applying filters to search results.
    
    All filters are optional. If not provided, they won't be applied.
    """
    no_website: Optional[bool] = Field(None, description="Only show leads without websites")
    has_website: Optional[bool] = Field(None, description="Only show leads with websites")
    min_rating: Optional[float] = Field(None, ge=0, le=5, description="Minimum rating (0-5)")
    max_rating: Optional[float] = Field(None, ge=0, le=5, description="Maximum rating (0-5)")
    min_reviews: Optional[int] = Field(None, ge=0, description="Minimum number of reviews")
    max_reviews: Optional[int] = Field(None, ge=0, description="Maximum number of reviews")
    has_phone: Optional[bool] = Field(None, description="Only show leads with phone numbers")


class SearchResponse(BaseModel):
    """Response when a search is started successfully."""
    job_id: str
    message: str
    status: str


class JobStatusResponse(BaseModel):
    """Response for job status endpoint."""
    job_id: str
    status: str  # pending, running, completed, failed
    progress_percent: int
    total_results: int
    processed_results: int
    message: Optional[str] = None
    error_message: Optional[str] = None
    created_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class LeadResponse(BaseModel):
    """Response schema for a single lead."""
    id: int
    name: str
    address: Optional[str]
    phone: Optional[str]
    website: Optional[str]
    rating: Optional[float]
    total_reviews: Optional[int]
    has_website: bool
    google_maps_url: Optional[str]
    business_type: Optional[str]


class LeadsListResponse(BaseModel):
    """Response for getting leads list."""
    job_id: str
    total: int
    filtered: int
    leads: List[LeadResponse]
    statistics: dict


class FilterStatsResponse(BaseModel):
    """Response for filter statistics."""
    total: int
    with_website: int
    without_website: int
    with_phone: int
    avg_rating: Optional[float]
    avg_reviews: Optional[float]


# ═══════════════════════════════════════════════════════════════
# IN-MEMORY JOB STORAGE (for background task tracking)
# ═══════════════════════════════════════════════════════════════

# Dictionary to store job progress information
# This is shared between the main thread and background threads
# In production, you might use Redis or another shared storage
job_progress = {}


def update_job_progress(job_id: str, current: int, total: int, message: str = ""):
    """
    Update the progress of a job.
    
    This function is called by the scraper to report progress.
    """
    percent = int((current / total) * 100) if total > 0 else 0
    job_progress[job_id] = {
        "current": current,
        "total": total,
        "percent": percent,
        "message": message
    }


# ═══════════════════════════════════════════════════════════════
# BACKGROUND TASK FUNCTIONS
# ═══════════════════════════════════════════════════════════════

def run_scrape_job(job_id: str, business_type: str, city: str):
    """
    Background task to scrape leads from Google Places API.
    
    This function runs in a separate thread and:
    1. Updates the job status to "running"
    2. Scrapes leads using the scraper module
    3. Saves results to the database
    4. Updates job status to "completed" or "failed"
    
    Args:
        job_id: Unique identifier for this job
        business_type: Type of business to search for
        city: City to search in
    """
    # Create a new database session for this thread
    db = SessionLocal()
    
    try:
        # Get the job from database
        job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
        if not job:
            print(f"❌ Job {job_id} not found")
            return
        
        # Update status to running
        job.status = "running"
        db.commit()
        print(f"🚀 Starting scrape job {job_id}: {business_type} in {city}")
        
        # Define progress callback
        def progress_callback(current, total, message):
            update_job_progress(job_id, current, total, message)
            job.processed_results = current
            job.total_results = total
            job.progress_percent = int((current / total) * 100) if total > 0 else 0
            db.commit()
        
        # Run the scraper
        leads_data = scrape_leads(business_type, city, progress_callback)
        
        # Save leads to database
        print(f"💾 Saving {len(leads_data)} leads to database...")
        for lead_data in leads_data:
            lead = Lead(
                job_id=job_id,
                place_id=lead_data.get("place_id"),
                name=lead_data.get("name", "Unknown"),
                address=lead_data.get("address"),
                phone=lead_data.get("phone"),
                website=lead_data.get("website"),
                rating=lead_data.get("rating"),
                total_reviews=lead_data.get("total_reviews"),
                has_website=lead_data.get("has_website", False),
                latitude=lead_data.get("latitude"),
                longitude=lead_data.get("longitude"),
                google_maps_url=lead_data.get("google_maps_url"),
                business_type=lead_data.get("business_type"),
                photos=lead_data.get("photos")
            )
            db.add(lead)
        
        # Update job to completed
        job.status = "completed"
        job.total_results = len(leads_data)
        job.processed_results = len(leads_data)
        job.progress_percent = 100
        job.completed_at = datetime.utcnow()
        db.commit()
        
        print(f"✅ Job {job_id} completed successfully with {len(leads_data)} leads")
        
    except Exception as e:
        # Update job to failed
        print(f"❌ Job {job_id} failed: {str(e)}")
        job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
        if job:
            job.status = "failed"
            job.error_message = str(e)
            db.commit()
    
    finally:
        db.close()


# ═══════════════════════════════════════════════════════════════
# API ENDPOINTS
# ═══════════════════════════════════════════════════════════════

@app.get("/")
def read_root():
    """
    Root endpoint - provides basic API info.
    """
    return {
        "message": "Lead Generation API",
        "version": "1.0.0",
        "docs": "/docs",
        "endpoints": {
            "search": "POST /api/search",
            "status": "GET /api/status/{job_id}",
            "results": "GET /api/results/{job_id}",
            "download": "GET /api/download/{job_id}?format=csv|excel",
            "filter": "POST /api/filter/{job_id}"
        }
    }


@app.post("/api/search", response_model=SearchResponse)
def start_search(
    request: SearchRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Start a new search job to scrape leads.
    
    This endpoint creates a new search job and starts scraping in the background.
    The job_id returned can be used to check status and retrieve results.
    
    Example request:
        {
            "business_type": "restaurant",
            "city": "New York"
        }
    
    Example response:
        {
            "job_id": "550e8400-e29b-41d4-a716-446655440000",
            "message": "Search started successfully",
            "status": "pending"
        }
    """
    # Generate a unique job ID
    job_id = str(uuid.uuid4())
    
    # Create job record in database
    job = SearchJob(
        id=job_id,
        business_type=request.business_type,
        city=request.city,
        status="pending",
        total_results=0,
        processed_results=0,
        progress_percent=0
    )
    db.add(job)
    db.commit()
    
    # Start the scraping in a background thread
    # We use threading instead of BackgroundTasks because scraping can take a long time
    thread = threading.Thread(
        target=run_scrape_job,
        args=(job_id, request.business_type, request.city)
    )
    thread.daemon = True  # Thread will exit when main program exits
    thread.start()
    
    return SearchResponse(
        job_id=job_id,
        message="Search started successfully",
        status="pending"
    )


@app.get("/api/status/{job_id}", response_model=JobStatusResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    """
    Get the status of a search job.
    
    This endpoint returns the current progress of a job including:
    - status: pending, running, completed, or failed
    - progress_percent: 0-100 percentage complete
    - total_results: total number of leads found
    - processed_results: how many have been processed
    
    Example response for running job:
        {
            "job_id": "550e8400-e29b-41d4-a716-446655440000",
            "status": "running",
            "progress_percent": 45,
            "total_results": 60,
            "processed_results": 27,
            "message": "Processing Joe's Pizza..."
        }
    """
    job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Get progress message if available
    progress_info = job_progress.get(job_id, {})
    message = progress_info.get("message", "")
    
    return JobStatusResponse(
        job_id=job.id,
        status=job.status,
        progress_percent=job.progress_percent,
        total_results=job.total_results,
        processed_results=job.processed_results,
        message=message,
        error_message=job.error_message,
        created_at=job.created_at,
        completed_at=job.completed_at
    )


@app.get("/api/results/{job_id}", response_model=LeadsListResponse)
def get_results(
    job_id: str,
    skip: int = Query(0, ge=0, description="Number of records to skip (for pagination)"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    db: Session = Depends(get_db)
):
    """
    Get the results (leads) for a completed search job.
    
    This endpoint returns all leads found for a job. You can paginate
    using the skip and limit parameters.
    
    Query parameters:
        - skip: Skip N records (for pagination)
        - limit: Return at most N records (default 100, max 1000)
    
    Example response:
        {
            "job_id": "550e8400-e29b-41d4-a716-446655440000",
            "total": 60,
            "filtered": 60,
            "leads": [
                {
                    "id": 1,
                    "name": "Joe's Pizza",
                    "address": "123 Main St, New York, NY",
                    "phone": "(555) 123-4567",
                    "website": "http://joespizza.com",
                    "rating": 4.5,
                    "total_reviews": 128,
                    "has_website": true,
                    "google_maps_url": "https://maps.google.com/...",
                    "business_type": "restaurant, food"
                }
            ],
            "statistics": {
                "total": 60,
                "with_website": 45,
                "without_website": 15,
                "with_phone": 52,
                "avg_rating": 4.2,
                "avg_reviews": 89.5
            }
        }
    """
    # Check if job exists
    job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Get all leads for this job
    query = db.query(Lead).filter(Lead.job_id == job_id)
    total = query.count()
    
    # Apply pagination
    leads = query.offset(skip).limit(limit).all()
    
    # Get statistics
    all_leads = db.query(Lead).filter(Lead.job_id == job_id).all()
    lead_dicts = [
        {
            "has_website": l.has_website,
            "phone": l.phone,
            "rating": l.rating,
            "total_reviews": l.total_reviews
        }
        for l in all_leads
    ]
    stats = get_filter_statistics(lead_dicts)
    
    return LeadsListResponse(
        job_id=job_id,
        total=total,
        filtered=len(leads),
        leads=[
            LeadResponse(
                id=lead.id,
                name=lead.name,
                address=lead.address,
                phone=lead.phone,
                website=lead.website,
                rating=lead.rating,
                total_reviews=lead.total_reviews,
                has_website=lead.has_website,
                google_maps_url=lead.google_maps_url,
                business_type=lead.business_type
            )
            for lead in leads
        ],
        statistics=stats
    )


@app.post("/api/filter/{job_id}", response_model=LeadsListResponse)
def filter_results(
    job_id: str,
    filters: FilterRequest,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """
    Apply filters to search results and return filtered leads.
    
    This endpoint allows you to filter the leads by various criteria:
    - no_website: Only businesses without websites
    - min_rating: Minimum Google rating
    - min_reviews: Minimum number of reviews
    - has_phone: Only businesses with phone numbers
    
    Example request:
        {
            "no_website": true,
            "min_rating": 4.0,
            "has_phone": true
        }
    
    This would return businesses without websites, with 4+ star rating,
    and that have phone numbers.
    """
    # Check if job exists
    job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Build the filter object from request
    lead_filter = LeadFilter(
        no_website=filters.no_website,
        has_website=filters.has_website,
        min_rating=filters.min_rating,
        max_rating=filters.max_rating,
        min_reviews=filters.min_reviews,
        max_reviews=filters.max_reviews,
        has_phone=filters.has_phone
    )
    
    # Start with base query
    query = db.query(Lead).filter(Lead.job_id == job_id)
    
    # Apply filters to the query
    query = lead_filter.apply_to_query(query, db)
    
    # Get total count after filtering
    filtered_count = query.count()
    
    # Apply pagination
    leads = query.offset(skip).limit(limit).all()
    
    # Get statistics for filtered results
    all_filtered = lead_filter.apply_to_query(
        db.query(Lead).filter(Lead.job_id == job_id), db
    ).all()
    
    lead_dicts = [
        {
            "has_website": l.has_website,
            "phone": l.phone,
            "rating": l.rating,
            "total_reviews": l.total_reviews
        }
        for l in all_filtered
    ]
    stats = get_filter_statistics(lead_dicts)
    
    return LeadsListResponse(
        job_id=job_id,
        total=db.query(Lead).filter(Lead.job_id == job_id).count(),
        filtered=filtered_count,
        leads=[
            LeadResponse(
                id=lead.id,
                name=lead.name,
                address=lead.address,
                phone=lead.phone,
                website=lead.website,
                rating=lead.rating,
                total_reviews=lead.total_reviews,
                has_website=lead.has_website,
                google_maps_url=lead.google_maps_url,
                business_type=lead.business_type
            )
            for lead in leads
        ],
        statistics=stats
    )


@app.get("/api/download/{job_id}")
def download_results(
    job_id: str,
    format: str = Query("csv", regex="^(csv|excel)$", description="Export format: csv or excel"),
    no_website: Optional[bool] = Query(None, description="Filter: no website"),
    min_rating: Optional[float] = Query(None, ge=0, le=5, description="Filter: min rating"),
    min_reviews: Optional[int] = Query(None, ge=0, description="Filter: min reviews"),
    has_phone: Optional[bool] = Query(None, description="Filter: has phone"),
    db: Session = Depends(get_db)
):
    """
    Download search results as CSV or Excel file.
    
    This endpoint exports the leads to a downloadable file. You can also
    apply filters directly in the query parameters.
    
    Query parameters:
        - format: "csv" or "excel"
        - no_website: true/false
        - min_rating: minimum rating (0-5)
        - min_reviews: minimum review count
        - has_phone: true/false
    
    Example: /api/download/xxx?format=csv&no_website=true&min_rating=4
    """
    # Check if job exists
    job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Build filter from query parameters
    lead_filter = LeadFilter(
        no_website=no_website,
        min_rating=min_rating,
        min_reviews=min_reviews,
        has_phone=has_phone
    )
    
    # Get filtered leads
    query = db.query(Lead).filter(Lead.job_id == job_id)
    query = lead_filter.apply_to_query(query, db)
    leads = query.all()
    
    if not leads:
        raise HTTPException(status_code=404, detail="No leads found matching the criteria")
    
    # Convert to dictionaries for export
    lead_dicts = [
        {
            "name": lead.name,
            "address": lead.address,
            "phone": lead.phone,
            "website": lead.website,
            "rating": lead.rating,
            "total_reviews": lead.total_reviews,
            "has_website": lead.has_website,
            "google_maps_url": lead.google_maps_url,
            "business_type": lead.business_type,
            "place_id": lead.place_id
        }
        for lead in leads
    ]
    
    # Generate filename
    filename = get_export_filename(format, job.business_type, job.city)
    
    # Export based on format
    if format == "csv":
        content = export_to_csv(lead_dicts)
        return PlainTextResponse(
            content=content,
            media_type=get_content_type(format),
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    
    else:  # excel
        job_info = {
            "business_type": job.business_type,
            "city": job.city,
            "status": job.status
        }
        content = export_to_excel(lead_dicts, job_info)
        return StreamingResponse(
            io.BytesIO(content),
            media_type=get_content_type(format),
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )


@app.get("/api/jobs")
def list_jobs(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    List all search jobs.
    
    This is useful for the frontend to show a history of searches.
    """
    jobs = db.query(SearchJob).order_by(SearchJob.created_at.desc()).offset(skip).limit(limit).all()
    
    return {
        "jobs": [
            {
                "job_id": job.id,
                "business_type": job.business_type,
                "city": job.city,
                "status": job.status,
                "total_results": job.total_results,
                "progress_percent": job.progress_percent,
                "created_at": job.created_at,
                "completed_at": job.completed_at
            }
            for job in jobs
        ],
        "total": db.query(SearchJob).count()
    }


@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: str, db: Session = Depends(get_db)):
    """
    Delete a search job and all its associated leads.
    """
    job = db.query(SearchJob).filter(SearchJob.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Delete associated leads first
    db.query(Lead).filter(Lead.job_id == job_id).delete()
    
    # Delete the job
    db.delete(job)
    db.commit()
    
    # Clean up progress tracking
    if job_id in job_progress:
        del job_progress[job_id]
    
    return {"message": "Job deleted successfully", "job_id": job_id}


# ═══════════════════════════════════════════════════════════════
# STARTUP EVENT
# ═══════════════════════════════════════════════════════════════

@app.on_event("startup")
def on_startup():
    """
    Run when the application starts.
    
    This initializes the database tables.
    """
    print("🚀 Starting Lead Generation API...")
    init_db()
    
    # Check for API key
    if not os.getenv("GOOGLE_PLACES_API_KEY"):
        print("⚠️  WARNING: GOOGLE_PLACES_API_KEY not set in .env file!")
        print("   The scraper will not work without a valid API key.")
        print("   Get one at: https://developers.google.com/maps/documentation/places/web-service/get-api-key")


# ═══════════════════════════════════════════════════════════════
# MAIN ENTRY POINT
# ═══════════════════════════════════════════════════════════════

if __name__ == "__main__":
    import uvicorn
    
    print("""
    ╔══════════════════════════════════════════════════════════════╗
    ║           Lead Generation API - FastAPI Backend              ║
    ╠══════════════════════════════════════════════════════════════╣
    ║  API Documentation: http://localhost:8000/docs              ║
    ║  Alternative Docs:  http://localhost:8000/redoc             ║
    ╚══════════════════════════════════════════════════════════════╝
    """)
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
