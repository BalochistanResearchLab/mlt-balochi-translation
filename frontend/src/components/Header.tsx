import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

interface HeaderProps {
  onToggleHistory: () => void;
  isHistoryOpen: boolean;
}

const Header: React.FC<HeaderProps> = ({ onToggleHistory, isHistoryOpen }) => {
  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/';
  };

  return (
    <header className="bg-[#070B18]/80 backdrop-blur-xl border-b border-white/[0.06] shadow-sm
                       sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleHistory}
          className="md:hidden p-2 rounded-xl hover:bg-white/5 text-slate-400 transition-colors"
          aria-label="Toggle history sidebar"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <Link to="/" className="group">
          <Logo size="sm" wordmarkLight />
        </Link>
      </div>

      <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 font-medium">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        AI Translator · English ↔ Balóchi (Látini)
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onToggleHistory}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200
            ${isHistoryOpen
              ? 'bg-blue-500/10 text-blue-300 border border-blue-500/20'
              : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10 hover:text-white'
            }`}
          aria-label="Toggle history"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="hidden sm:inline">History</span>
        </button>

        <button
          onClick={handleLogout}
          className="p-2 md:px-3.5 md:py-2 rounded-xl text-sm font-medium text-slate-500 
                     hover:text-red-400 hover:bg-red-500/10 border border-transparent 
                     hover:border-red-500/20 transition-all duration-200"
          title="Logout"
        >
          <svg className="w-4 h-4 md:mr-1.5 inline" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span className="hidden md:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
