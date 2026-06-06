import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

interface HeaderProps {
  onToggleHistory: () => void;
  isHistoryOpen: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleHistory, isHistoryOpen }) => {
  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm
                       sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3">
      {/* Left: mobile hamburger + logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleHistory}
          className="md:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
          aria-label="Toggle history sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <Link to="/" className="group">
          <Logo size="sm" />
        </Link>
      </div>

      {/* Center label (desktop only) */}
      <div className="hidden md:flex items-center gap-2 text-sm text-gray-400 font-medium">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        AI Translator · English ↔ Balochi (Latin)
      </div>

      {/* Right: history toggle */}
      <button
        onClick={onToggleHistory}
        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200
          ${isHistoryOpen
            ? 'bg-blue-50 text-blue-700 border border-blue-200'
            : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100 hover:text-gray-700'
          }`}
        aria-label="Toggle history"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="hidden sm:inline">History</span>
      </button>
    </header>
  );
};

export default Header;
