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
    { name: 'Home', path: '/' },
    { name: 'About', path: '/about' },
    { name: 'BAIR AI', path: '/balochi-ai' },
    { name: 'Translate', path: '/chat' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-lg border-b border-slate-100">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link to="/" onClick={() => setIsMenuOpen(false)}>
                <Logo size="sm" />
              </Link>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link 
                  key={link.path}
                  to={link.path} 
                  className={`text-sm font-medium transition-colors ${
                    location.pathname === link.path ? 'text-teal-600' : 'text-slate-600 hover:text-teal-600'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <a href="/nlp-suite.html" className="text-sm font-medium text-slate-600 hover:text-teal-600 transition-colors">NLP Toolkit</a>
            </div>

            <div className="flex items-center gap-3">
              <Link 
                to="/chat" 
                className="hidden sm:inline-flex text-sm font-semibold px-5 py-2 rounded-full bg-teal-600 text-white hover:bg-teal-700 transition-colors"
              >
                Get Started
              </Link>
              
              {/* Hamburger Button */}
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="md:hidden p-2 rounded-md text-slate-600 hover:text-teal-600 hover:bg-slate-100 focus:outline-none"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                ) : (
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Menu */}
          {isMenuOpen && (
            <div className="md:hidden border-t border-slate-100 py-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block px-3 py-2 rounded-md text-base font-medium ${
                    location.pathname === link.path 
                      ? 'bg-teal-50 text-teal-600' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-teal-600'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              <a 
                href="/nlp-suite.html"
                className="block px-3 py-2 rounded-md text-base font-medium text-slate-600 hover:bg-slate-50 hover:text-teal-600"
              >
                NLP Toolkit
              </a>
              <div className="pt-4 pb-2 border-t border-slate-100 mt-4">
                <Link
                  to="/chat"
                  onClick={() => setIsMenuOpen(false)}
                  className="block w-full text-center px-4 py-2 rounded-full bg-teal-600 text-white font-semibold hover:bg-teal-700"
                >
                  Get Started
                </Link>
              </div>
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
              <p className="mt-4 text-sm text-slate-400 max-w-md">
                BAIR is an open-source organization dedicated to promoting the Balochi language and its heritage by empowering it with Artificial Intelligence.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Tools</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/chat" className="text-slate-400 hover:text-teal-400 transition-colors">AI Translator</Link></li>
                <li><a href="/nlp-suite.html" className="text-slate-400 hover:text-teal-400 transition-colors">NLP Suite</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4">Organization</h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/about" className="text-slate-400 hover:text-teal-400 transition-colors">About Us</Link></li>
                <li><Link to="/privacy" className="text-slate-400 hover:text-teal-400 transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-slate-400 hover:text-teal-400 transition-colors">Terms of Service</Link></li>
                <li><Link to="/feedback" className="text-slate-400 hover:text-teal-400 transition-colors">Feedback</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center">
            <p className="text-xs text-slate-500">© {new Date().getFullYear()} BAIR — Balochistan AI Research. All rights reserved.</p>
            <p className="text-xs text-slate-500 mt-2 sm:mt-0">Built for the Balochi community.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}