# Lead Generation Frontend

A modern React frontend for the Lead Generation API. Built with Vite, React, and Tailwind CSS.

![Lead Generation App](https://img.shields.io/badge/React-18.2-blue?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=flat-square&logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3-38B2AC?style=flat-square&logo=tailwind-css)

## Features

- **Modern Dark Theme** - Sleek dark UI with gradient accents
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Real-time Progress** - Live progress bar during searches
- **Smart Filters** - Filter by website, rating, reviews, phone
- **Export Options** - Download as CSV or Excel
- **Fast Performance** - Built with Vite for lightning-fast development

## Screenshots

### Home Page - Search Form
- Business type dropdown (25+ options)
- City dropdown (25+ cities)
- Results count slider
- Filter checkboxes
- Gradient "Generate Leads" button

### Loading Screen
- Animated progress indicator
- Real-time status messages
- Statistics display
- Cancel button

### Results Page
- Statistics cards
- Filter sidebar
- Responsive data table
- Download CSV/Excel buttons

## Quick Start

### Prerequisites

- Node.js 16+ installed
- Backend API running at `http://localhost:8000`

### Installation

```bash
# 1. Navigate to the frontend folder
cd frontend

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The app will be available at `http://localhost:5173`

## Project Structure

```
frontend/
├── public/                 # Static assets
├── src/
│   ├── components/         # React components
│   │   ├── SearchForm.jsx      # Main search form
│   │   ├── LoadingScreen.jsx   # Progress/loading view
│   │   ├── ResultsPage.jsx     # Results container
│   │   ├── ResultsTable.jsx    # Data table
│   │   ├── FilterPanel.jsx     # Filter sidebar
│   │   └── DownloadButtons.jsx # CSV/Excel download
│   ├── utils/
│   │   └── api.js          # API communication functions
│   ├── App.jsx             # Main app component
│   ├── main.jsx            # Entry point
│   └── index.css           # Global styles
├── index.html              # HTML template
├── package.json            # Dependencies
├── vite.config.js          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
└── README.md               # This file
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## API Integration

The frontend communicates with the backend API at `http://localhost:8000`.

### API Endpoints Used

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/search` | POST | Start a new search |
| `/api/status/{job_id}` | GET | Check search progress |
| `/api/results/{job_id}` | GET | Get search results |
| `/api/filter/{job_id}` | POST | Apply filters |
| `/api/download/{job_id}` | GET | Download CSV/Excel |

### Proxy Configuration

During development, API requests are automatically proxied to the backend:

```javascript
// vite.config.js
server: {
  proxy: {
    '/api': {
      target: 'http://localhost:8000',
      changeOrigin: true,
    }
  }
}
```

## Components

### SearchForm

The main search interface with:
- Business type dropdown (25+ options)
- City dropdown (25+ cities)
- Results count slider (10-60)
- Filter checkboxes (No Website, Has Phone, Rating filters)
- Form validation
- Loading state

### LoadingScreen

Displays during active searches:
- Animated spinner
- Progress bar with percentage
- Status messages
- Statistics (processed/total)
- Cancel button
- Polling for updates every 1.5 seconds

### ResultsPage

Main results view containing:
- Header with search info
- Statistics cards
- Filter panel (sidebar)
- Results table
- Download buttons

### ResultsTable

Responsive data table showing:
- Business name
- Address
- Phone number (clickable)
- Rating (with stars)
- Review count
- Website status (Yes/No badge)
- Google Maps link

### FilterPanel

Sidebar with filter controls:
- Website status (No Website, Has Website)
- Minimum rating slider (0-5)
- Minimum reviews input
- Has phone checkbox
- Apply/Clear buttons
- Statistics display

### DownloadButtons

Export functionality:
- CSV download button
- Excel download button
- Loading states
- Applies current filters to download

## Styling

### Tailwind Configuration

Custom colors and utilities in `tailwind.config.js`:

```javascript
colors: {
  primary: { 400: '#60a5fa', 500: '#3b82f6', 600: '#2563eb' },
  accent: { 400: '#c084fc', 500: '#a855f7', 600: '#9333ea' },
  dark: { 800: '#1e293b', 900: '#0f172a', 950: '#020617' }
}
```

### Custom CSS

Additional styles in `index.css`:
- Custom scrollbar (dark theme)
- Range slider styling
- Checkbox styling
- Gradient text effect
- Glass morphism effect
- Animations

## Business Types Available

1. Dermatologist
2. Dentist
3. Restaurant
4. Gym / Fitness Center
5. Hair Salon / Beauty Salon
6. Lawyer / Law Firm
7. Plumber
8. Electrician
9. Doctor / Clinic
10. Pharmacy
11. Hotel
12. Cafe / Coffee Shop
13. Bakery
14. Auto Mechanic
15. Real Estate Agent
16. Accountant
17. Business Consultant
18. General Contractor
19. Cleaning Service
20. Landscaping Service
21. Pet Grooming
22. Veterinarian
23. Daycare / Preschool
24. Tutoring Service
25. Photographer

## Cities Available

### India
- Bhopal, Indore, Mumbai, Delhi, Bangalore, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad, Jaipur, Lucknow, Kanpur, Nagpur, Patna

### International
- New York, Los Angeles, Chicago, Houston, Phoenix, London, Toronto, Sydney, Dubai, Singapore

## Environment Variables

Create a `.env` file in the frontend root:

```env
# API URL (optional, defaults to /api with proxy)
VITE_API_URL=http://localhost:8000/api
```

## Building for Production

```bash
# Build the app
npm run build

# Preview the production build
npm run preview
```

The production build will be in the `dist/` folder.

## Deployment

### Static Hosting

The built app is a static site that can be deployed to:
- Vercel
- Netlify
- GitHub Pages
- AWS S3
- Any static host

### Example: Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Example: Netlify

```bash
# Build first
npm run build

# Deploy dist folder
netlify deploy --prod --dir=dist
```

## Development Tips

### Adding New Business Types

Edit `BUSINESS_TYPES` array in `SearchForm.jsx`:

```javascript
const BUSINESS_TYPES = [
  { value: 'new_type', label: 'New Business Type' },
  // ... existing types
];
```

### Adding New Cities

Edit `CITIES` array in `SearchForm.jsx`:

```javascript
const CITIES = [
  { value: 'New City', label: 'New City' },
  // ... existing cities
];
```

### Customizing the Theme

Edit `tailwind.config.js`:

```javascript
colors: {
  primary: {
    500: '#your-color', // Change primary color
  }
}
```

## Troubleshooting

### "Cannot connect to backend"

1. Make sure the backend is running: `python main.py`
2. Check the backend is on port 8000
3. Verify CORS is enabled in the backend

### "npm install fails"

1. Update Node.js to version 16+
2. Clear npm cache: `npm cache clean --force`
3. Delete node_modules and reinstall: `rm -rf node_modules && npm install`

### "Styles not loading"

1. Check Tailwind is configured correctly
2. Ensure `index.css` imports Tailwind directives
3. Restart the dev server

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Technologies Used

- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Router** - Client-side routing
- **Lucide React** - Icons

## License

Open source. Feel free to use and modify.

---

**Happy lead hunting!** 🚀
