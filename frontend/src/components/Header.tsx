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
    <header className="bg-white/80 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3">
      <div className="flex items-center gap-3">
        <Link to="/dashboard" className="group">
          <Logo size="sm" wordmarkLight={false} />
        </Link>
      </div>

      <div className="hidden md:flex items-center gap-2 text-sm text-gray-500 font-medium">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        AI Translator · English ↔ Balóchi (Látini)
      </div>

      <div className="flex items-center gap-2">
      </div>
    </header>
  );
};

export default Header;