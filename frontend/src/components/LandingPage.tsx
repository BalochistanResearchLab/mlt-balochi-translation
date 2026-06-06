import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-700 flex flex-col items-center justify-center text-white p-4">
      <header className="text-center mb-12">
        <h1 className="text-6xl font-extrabold mb-4 animate-fade-in-down">
          <span className="bg-gradient-brand bg-clip-text text-transparent">ZobánAI</span>
        </h1>
        <p className="text-xl md:text-2xl font-light opacity-90 animate-fade-in-up">
          Bridging languages with cutting-edge AI. Translate, learn, and connect.
        </p>
      </header>

      <section className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-xl shadow-2xl p-8 md:p-12 max-w-2xl w-full text-center animate-scale-in">
        <h2 className="text-3xl font-bold mb-6">Welcome!</h2>
        <p className="text-lg mb-8 opacity-90">
          Experience seamless translation with ZobánAI, your AI-powered English Balochi Latin translator.
        </p>
        <div className="flex flex-col md:flex-row justify-center gap-4">
          <Link
            to="/dashboard"
            className="bg-white text-blue-700 hover:bg-gray-100 font-bold py-3 px-8 rounded-full transition duration-300 ease-in-out transform hover:scale-105 shadow-lg"
          >
            Go to Translator
          </Link>
        </div>
      </section>

      <footer className="mt-12 text-center text-sm opacity-70">
        <p>&copy; {new Date().getFullYear()} ZobánAI. All rights reserved.</p>
      </footer>

      {/* Basic Animations (add to index.css or a separate CSS file if needed) */}
      <style>{`
        @keyframes fade-in-down {
          from { opacity: 0; transform: translateY(-20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in-down { animation: fade-in-down 1s ease-out forwards; }
        .animate-fade-in-up { animation: fade-in-up 1s ease-out 0.5s forwards; }
        .animate-scale-in { animation: scale-in 0.8s ease-out 1s forwards; }
      `}</style>
    </div>
  );
};

export default LandingPage;