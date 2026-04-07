/** @type {import('tailwindcss').Config} */
export default {
  // Specify which files should be scanned for Tailwind classes
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Custom colors for our dark theme
      colors: {
        // Primary gradient colors
        primary: {
          400: '#60a5fa', // Light blue
          500: '#3b82f6', // Blue
          600: '#2563eb', // Dark blue
        },
        // Purple accent for gradients
        accent: {
          400: '#c084fc', // Light purple
          500: '#a855f7', // Purple
          600: '#9333ea', // Dark purple
        },
        // Dark theme backgrounds
        dark: {
          800: '#1e293b', // Card background
          900: '#0f172a', // Main background
          950: '#020617', // Deepest background
        }
      },
      // Custom animations
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'bounce-slow': 'bounce 2s infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      // Custom gradients
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-primary': 'linear-gradient(135deg, #3b82f6 0%, #9333ea 100%)',
        'gradient-primary-hover': 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
      }
    },
  },
  plugins: [],
}
