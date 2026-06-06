import React, { useRef, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranslationStore } from '../store/translationStore';

// Icons
const ClearIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const PasteIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 3h3m-3 3h3M9 21v-7a2 2 0 012-2h2a2 2 0 012 2v7" />
  </svg>
);
const TranslateIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
  </svg>
);

interface SourcePanelProps {
  onTranslate: () => void;
  isLoading: boolean;
}

const SourcePanel: React.FC<SourcePanelProps> = ({ onTranslate, isLoading }) => {
  const { currentSourceText, setSourceText } = useTranslationStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const characterCount = currentSourceText.length;
  const maxCharacters = 5000; // Example max characters

  // Auto-adjust textarea height and handle overflow
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(newHeight, 300)}px`; // Cap at 300px for SourcePanel
      textareaRef.current.style.overflowY = newHeight > 300 ? 'auto' : 'hidden';
    }
  }, [currentSourceText]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setSourceText(text);
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
      // Optionally, show a user-friendly error message
    }
  };

  const detectedLanguage = useMemo(() => {
    const balochiRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/; // Arabic script range
    if (balochiRegex.test(currentSourceText)) {
      return 'Balochi';
    }
    return 'English';
  }, [currentSourceText]);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="flex-1 bg-surface rounded-xl shadow-md p-6 flex flex-col border border-gray-200 relative"
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-text-primary">Source Text</h2>
        <span className="text-sm text-text-secondary px-3 py-1 bg-gray-100 rounded-full">
          {detectedLanguage}
        </span>
      </div>

      <textarea
        id="source-textarea" // Added ID for potential focus
        ref={textareaRef}
        className="flex-1 w-full p-3 text-lg bg-transparent outline-none resize-none custom-scrollbar"
        placeholder="Enter English or Balochi text..."
        value={currentSourceText}
        onChange={(e) => setSourceText(e.target.value)}
        maxLength={maxCharacters}
      ></textarea>

      <div className="flex justify-between items-center mt-4 border-t border-gray-200 pt-4">
        <div className="flex space-x-3">
          <button
            onClick={() => setSourceText('')}
            className="flex items-center text-text-secondary hover:text-primary transition-colors duration-200 p-2 rounded-md hover:bg-gray-100"
            aria-label="Clear text"
          >
            <ClearIcon />
            <span className="ml-1 text-sm hidden sm:inline">Clear</span>
          </button>
          <button
            onClick={handlePaste}
            className="flex items-center text-text-secondary hover:text-primary transition-colors duration-200 p-2 rounded-md hover:bg-gray-100"
            aria-label="Paste text"
          >
            <PasteIcon />
            <span className="ml-1 text-sm hidden sm:inline">Paste</span>
          </button>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-text-secondary">
            {characterCount}/{maxCharacters}
          </span>
          <button
            onClick={onTranslate}
            disabled={isLoading || !currentSourceText.trim()}
            className="flex items-center px-4 py-2 bg-primary text-white rounded-lg shadow-md hover:bg-secondary transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Translate"
          >
            {isLoading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <TranslateIcon />
            )}
            <span className="ml-2 hidden sm:inline">Translate</span>
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-surface bg-opacity-70 flex items-center justify-center rounded-xl z-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center text-primary"
          >
            <svg className="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-2 text-md">Generating Translation...</p>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default SourcePanel;