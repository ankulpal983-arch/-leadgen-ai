/**
 * Main Entry Point for React Application
 * 
 * This file is the entry point that renders our React app into the DOM.
 * It imports the root App component and mounts it to the 'root' element.
 */

import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'

// Create a root and render the app
// React 18 uses createRoot instead of ReactDOM.render
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* BrowserRouter enables client-side routing */}
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)
