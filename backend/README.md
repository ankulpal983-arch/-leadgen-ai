# Lead Generation API

A complete FastAPI backend for scraping and filtering business leads from Google Places API. Built with Python, SQLite, and background task processing.

## Features

- **Search Businesses**: Find businesses by type and city using Google Places API
- **Filter Leads**: Filter by no website, rating, reviews, phone availability
- **Export Data**: Download results as CSV or Excel files
- **Progress Tracking**: Real-time job progress with background processing
- **SQLite Database**: Simple file-based database (no server needed)
- **REST API**: Full-featured API with auto-generated documentation

## Quick Start

### 1. Installation

```bash
# Clone or download this project
cd backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate the virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configuration

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env and add your Google Places API key
# Get your API key: https://developers.google.com/maps/documentation/places/web-service/get-api-key
```

Your `.env` file should look like this:
```
GOOGLE_PLACES_API_KEY=your_actual_api_key_here
ENVIRONMENT=development
DEBUG=true
```

### 3. Run the Server

```bash
# Start the FastAPI server
python main.py

# Or using uvicorn directly:
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- **API Base**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **Alternative Docs**: http://localhost:8000/redoc

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/search` | Start a new search job |
| GET | `/api/status/{job_id}` | Check job progress |
| GET | `/api/results/{job_id}` | Get search results |
| POST | `/api/filter/{job_id}` | Apply filters to results |
| GET | `/api/download/{job_id}?format=csv` | Download as CSV |
| GET | `/api/download/{job_id}?format=excel` | Download as Excel |
| GET | `/api/jobs` | List all jobs |
| DELETE | `/api/jobs/{job_id}` | Delete a job |

## Usage Examples

### Start a Search

```bash
curl -X POST "http://localhost:8000/api/search" \
  -H "Content-Type: application/json" \
  -d '{
    "business_type": "restaurant",
    "city": "New York"
  }'
```

Response:
```json
{
  "job_id": "550e8400-e29b-41d4-a716-446655440000",
  "message": "Search started successfully",
  "status": "pending"
}
```

### Check Status

```bash
curl "http://localhost:8000/api/status/550e8400-e29b-41d4-a716-446655440000"
```

Response:
```json
{
  "job_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "running",
  "progress_percent": 45,
  "total_results": 60,
  "processed_results": 27,
  "message": "Processing Joe's Pizza..."
}
```

### Get Results

```bash
curl "http://localhost:8000/api/results/550e8400-e29b-41d4-a716-446655440000"
```

### Apply Filters

```bash
curl -X POST "http://localhost:8000/api/filter/550e8400-e29b-41d4-a716-446655440000" \
  -H "Content-Type: application/json" \
  -d '{
    "no_website": true,
    "min_rating": 4.0,
    "has_phone": true
  }'
```

### Download CSV

```bash
# Download all results
curl "http://localhost:8000/api/download/550e8400-e29b-41d4-a716-446655440000?format=csv" \
  -o leads.csv

# Download with filters (businesses without websites, rating 4+)
curl "http://localhost:8000/api/download/550e8400-e29b-41d4-a716-446655440000?format=csv&no_website=true&min_rating=4" \
  -o filtered_leads.csv
```

### Download Excel

```bash
curl "http://localhost:8000/api/download/550e8400-e29b-41d4-a716-446655440000?format=excel" \
  -o leads.xlsx
```

## Project Structure

```
backend/
├── main.py              # FastAPI app with all routes
├── scraper.py           # Google Places API data fetcher
├── filters.py           # Filter logic (no website, rating, etc.)
├── export.py            # CSV and Excel generation
├── database.py          # SQLite database setup
├── models.py            # Database models (SQLAlchemy)
├── requirements.txt     # Python dependencies
├── .env.example         # Environment variables template
├── .env                 # Your actual environment variables (not committed)
├── README.md            # This file
└── leads.db             # SQLite database (created automatically)
```

## Filter Options

| Filter | Type | Description |
|--------|------|-------------|
| `no_website` | boolean | Only businesses without websites |
| `has_website` | boolean | Only businesses with websites |
| `min_rating` | float (0-5) | Minimum Google rating |
| `max_rating` | float (0-5) | Maximum Google rating |
| `min_reviews` | integer | Minimum number of reviews |
| `max_reviews` | integer | Maximum number of reviews |
| `has_phone` | boolean | Only businesses with phone numbers |

## How It Works

### 1. Search Process

1. User sends a search request with `business_type` and `city`
2. API creates a job record in SQLite database
3. Background thread starts scraping Google Places API
4. Job status is updated in real-time
5. Results are saved to the database as they're found

### 2. Google Places API Integration

- **Text Search API**: Finds businesses matching the query
- **Place Details API**: Gets detailed info (phone, website, etc.) for each business
- Returns up to 60 results per search (Google's limit)

### 3. Background Processing

- Uses Python threading (not Celery, to keep it simple)
- Progress is tracked in a shared dictionary
- Database sessions are created per thread

### 4. Data Storage

- SQLite database (`leads.db`) stores all data
- Two tables: `search_jobs` and `leads`
- SQLAlchemy ORM for database operations

## Common Issues

### "GOOGLE_PLACES_API_KEY not found"

Make sure you:
1. Created the `.env` file from `.env.example`
2. Added your actual API key to `.env`
3. Saved the file in the same folder as `main.py`

### "No module named 'openpyxl'"

Install the optional Excel dependency:
```bash
pip install openpyxl
```

Or install all dependencies:
```bash
pip install -r requirements.txt
```

### API Rate Limits

Google Places API has rate limits:
- Free tier: Limited requests per month
- Paid tier: Higher limits

If you hit limits, you'll see errors in the job status.

## Development

### Running Tests

```bash
# Install test dependencies
pip install pytest httpx

# Run tests (when you add them)
pytest
```

### Database Migrations

Since we use SQLite with SQLAlchemy, tables are created automatically on startup. If you need to reset:

```bash
# Delete the database file to start fresh
rm leads.db

# Restart the server - tables will be recreated
python main.py
```

### Adding New Filters

1. Add the filter parameter to `FilterRequest` in `main.py`
2. Add the filter logic to `LeadFilter` class in `filters.py`
3. Update the `apply_to_list` and `apply_to_query` methods

## Production Deployment

### Security Checklist

- [ ] Change `CORS_ALLOWED_ORIGINS` to your actual frontend URL
- [ ] Set `DEBUG=false` and `ENVIRONMENT=production`
- [ ] Use a proper WSGI server (Gunicorn + Uvicorn workers)
- [ ] Set up HTTPS
- [ ] Restrict your Google Places API key to your server IP
- [ ] Never commit `.env` file to version control

### Example Production Command

```bash
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

## License

This project is open source. Feel free to use and modify as needed.

## Support

For issues or questions:
1. Check the API docs at `/docs`
2. Review the code comments
3. Check Google Places API documentation

---

**Happy lead generation!** 🚀
