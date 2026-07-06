import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from '../components/Logo';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const isNlpSuite = location.pathname === '/nlp-suite';

  // The NLP suite is a full-screen app, so it doesn't need the global header/footer
  if (isNlpSuite) {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  const navLinks = [
    { 
      name: 'Home', 
      path: '/',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z"/>
          <path d="M9 21V12h6v9"/>
        </svg>
      )
    },
    { 
      name: 'About', 
      path: '/about',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <path d="M12 16v-4"/>
          <path d="M12 8h.01"/>
        </svg>
      )
    },
    { 
      name: 'BAIR AI', 
      path: '/balochi-ai',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
      )
    },
    { 
      name: 'Translate', 
      path: '/chat',
      icon: (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
          <path d="M2 12h20"/>
          <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
        </svg>
      )
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-lg border-b border-slate-200 shadow-sm">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" onClick={() => setIsMenuOpen(false)}>
                <Logo size="sm" />
              </Link>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link 
                  key={link.path}
                  to={link.path} 
                  className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                    location.pathname === link.path 
                      ? 'text-teal-600 bg-teal-50/80' 
                      : 'text-slate-700 hover:text-teal-600 hover:bg-slate-50'
                  }`}
                >
                  {link.icon}
                  {link.name}
                </Link>
              ))}
              <Link 
                to="/asr" 
                className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                  location.pathname === '/asr' 
                    ? 'text-teal-600 bg-teal-50/80' 
                    : 'text-slate-700 hover:text-teal-600 hover:bg-slate-50'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                  <line x1="12" y1="19" x2="12" y2="23"/>
                  <line x1="8" y1="23" x2="16" y2="23"/>
                </svg>
                Speech (ASR)
              </Link>
              <Link 
                to="/ocr" 
                className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                  location.pathname === '/ocr' 
                    ? 'text-teal-600 bg-teal-50/80' 
                    : 'text-slate-700 hover:text-teal-600 hover:bg-slate-50'
                }`}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
                  <line x1="8" y1="7" x2="16" y2="7"/>
                  <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
                OCR
              </Link>
              <a 
                href="/nlp-suite.html" 
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg text-slate-700 hover:text-teal-600 hover:bg-slate-50 transition-all duration-200"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
                </svg>
                NLP Toolkit
              </a>
            </div>

            <div className="flex items-center gap-3">
              {/* Hamburger Button */}
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 rounded-lg text-slate-700 hover:text-teal-600 hover:bg-slate-100 focus:outline-none transition-colors"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                ) : (
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="3" y1="6" x2="21" y2="6"/>
                    <line x1="3" y1="12" x2="21" y2="12"/>
                    <line x1="3" y1="18" x2="21" y2="18"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Menu */}
          {isMenuOpen && (
            <div className="md:hidden border-t border-slate-200 py-4 space-y-1 bg-white">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    location.pathname === link.path 
                      ? 'bg-teal-50 text-teal-600' 
                      : 'text-slate-700 hover:bg-slate-50 hover:text-teal-600'
                  }`}
                >
                  <span className="w-5 h-5">{link.icon}</span>
                  {link.name}
                </Link>
              ))}
              <Link
                to="/asr"
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  location.pathname === '/asr'
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-teal-600'
                }`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                  <line x1="12" y1="19" x2="12" y2="23"/>
                  <line x1="8" y1="23" x2="16" y2="23"/>
                </svg>
                Speech (ASR)
              </Link>
              <Link
                to="/ocr"
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  location.pathname === '/ocr'
                    ? 'bg-teal-50 text-teal-600'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-teal-600'
                }`}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/>
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
                  <line x1="8" y1="7" x2="16" y2="7"/>
                  <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
                OCR
              </Link>
              <a 
                href="/nlp-suite.html"
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-teal-600 transition-all duration-200"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
                </svg>
                NLP Toolkit
              </a>
            </div>
          )}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-2">
              <Logo size="sm" wordmarkLight={true} />
              <p className="mt-4 text-sm text-slate-400 max-w-md font-medium">
                BAIR is an open-source organization dedicated to promoting the Balochi language and its heritage by empowering it with Artificial Intelligence.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Tools</h3>
              <ul className="space-y-3 text-sm">
                <li><Link to="/chat" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">AI Translator</Link></li>
                <li><Link to="/asr" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">Speech (ASR)</Link></li>
                <li><Link to="/ocr" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">OCR</Link></li>
                <li><a href="/nlp-suite.html" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">NLP Suite</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Organization</h3>
              <ul className="space-y-3 text-sm">
                <li><Link to="/about" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">About Us</Link></li>
                <li><Link to="/privacy" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">Terms of Service</Link></li>
                <li><Link to="/feedback" className="text-slate-400 hover:text-teal-400 transition-colors font-medium">Feedback</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center">
            <p className="text-xs text-slate-500 font-medium">© {new Date().getFullYear()} BAIR — Balochistan AI Research. All rights reserved.</p>
            <p className="text-xs text-slate-500 mt-2 sm:mt-0 font-medium">Built for the Balochi community.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}