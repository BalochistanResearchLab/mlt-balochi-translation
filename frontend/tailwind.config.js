/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#2563EB',    // Blue-700
        secondary: '#1E40AF',  // Blue-800
        accent: '#06B6D4',     // Cyan-500
        background: '#F8FAFC', // Gray-50
        surface: '#FFFFFF',    // White
        'text-primary': '#111827', // Gray-900
        'text-secondary': '#6B7280', // Gray-500
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Poppins', 'serif'], // Using Poppins for serif, though it's often sans-serif
        mono: ['Geist', 'monospace'], // Using Geist for mono
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(to right, #2563EB, #06B6D4)', // Updated gradient to new primary/accent
      },
      borderRadius: {
        'xl': '16px', // Soft rounded corners
        '2xl': '24px',
      }
    },
  },
  plugins: [],
}