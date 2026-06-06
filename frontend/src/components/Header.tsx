import React from 'react'; // Removed useState as dark mode toggle is removed
import { motion } from 'framer-motion';

// Icons
const MenuIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);
const HistoryIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

interface HeaderProps {
  onToggleHistory: () => void;
  isHistoryOpen: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleHistory, isHistoryOpen }) => {
  // Removed dark mode state and toggle function

  return (
    <header className="bg-surface shadow-sm p-4 flex items-center justify-between z-20 sticky top-0 border-b border-gray-200 md:pl-4 md:pr-6">
      {/* Mobile Hamburger / Desktop Logo */}
      <div className="flex items-center">
        {/* Mobile-only hamburger to open history drawer */}
        <button onClick={onToggleHistory} className="p-2 rounded-full hover:bg-gray-100 md:hidden mr-4" aria-label="Toggle history sidebar">
          <MenuIcon />
        </button>
        <h1 className="text-2xl font-extrabold tracking-tight">
          <span className="bg-gradient-brand bg-clip-text text-transparent">ZobánAI</span>
        </h1>
      </div>

      {/* Desktop History Button */}
      <nav className="hidden md:flex items-center space-x-6">
        <button
          onClick={onToggleHistory}
          className={`p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 ${isHistoryOpen ? 'bg-gray-100 text-primary' : 'text-text-secondary'}`}
          aria-label="Toggle history"
        >
          <HistoryIcon />
        </button>
      </nav>

      {/* Mobile Right Side Placeholder (for balance if needed) */}
      <div className="md:hidden w-10"></div>
    </header>
  );
};

export default Header;