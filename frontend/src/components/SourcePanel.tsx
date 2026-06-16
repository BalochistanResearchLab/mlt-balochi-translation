import React, { useRef, useEffect, useMemo, useState } from 'react';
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
const ImageIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

interface SourcePanelProps {
  onTranslate: () => void;
  isLoading: boolean;
}

const SourcePanel: React.FC<SourcePanelProps> = ({ onTranslate, isLoading }) => {
  const { currentSourceText, setSourceText } = useTranslationStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isOcrLoading, setIsOcrLoading] = useState(false);

  const characterCount = currentSourceText.length;
  const maxCharacters = 5000;

  // Auto-adjust textarea height and handle overflow
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(newHeight, 300)}px`;
      textareaRef.current.style.overflowY = newHeight > 300 ? 'auto' : 'hidden';
    }
  }, [currentSourceText]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setSourceText(text);
    } catch (err) {
      console.error('Failed to read clipboard contents: ', err);
    }
  };

  const handleImageUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:8000/ocr', { // Assuming backend is on 8000
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'OCR failed');
      }

      const data = await response.json();
      setSourceText(data.text);
    } catch (error) {
      console.error('Error during OCR:', error);
      alert(`OCR failed: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setIsOcrLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Clear the input to allow re-uploading the same file
      }
    }
  };

  const detectedLanguage = useMemo(() => {
    const balochiRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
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
      className="flex-1 bg-white rounded-xl shadow-lg p-6 flex flex-col relative"
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Source Text</h2>
        <span className="text-sm text-gray-600 px-3 py-1 bg-gray-100 rounded-full">
          {detectedLanguage}
        </span>
      </div>

      <textarea
        id="source-textarea"
        ref={textareaRef}
        className="flex-1 w-full p-3 text-lg bg-transparent outline-none resize-none text-gray-800 placeholder-gray-400"
        placeholder="Enter English or Balochi text..."
        value={currentSourceText}
        onChange={(e) => setSourceText(e.target.value)}
        maxLength={maxCharacters}
        disabled={isOcrLoading}
      />

      <div className="flex justify-between items-center mt-4 pt-4">
        <div className="flex space-x-3">
          <button
            onClick={() => setSourceText('')}
            className="flex items-center text-gray-500 hover:text-blue-600 transition-colors duration-200 p-2 rounded-md hover:bg-gray-100"
            aria-label="Clear text"
            disabled={isOcrLoading}
          >
            <ClearIcon />
            <span className="ml-1 text-sm hidden sm:inline">Clear</span>
          </button>
          <button
            onClick={handlePaste}
            className="flex items-center text-gray-500 hover:text-blue-600 transition-colors duration-200 p-2 rounded-md hover:bg-gray-100"
            aria-label="Paste text"
            disabled={isOcrLoading}
          >
            <PasteIcon />
            <span className="ml-1 text-sm hidden sm:inline">Paste</span>
          </button>
          <button
            onClick={handleImageUploadClick}
            className="flex items-center text-gray-500 hover:text-blue-600 transition-colors duration-200 p-2 rounded-md hover:bg-gray-100"
            aria-label="Upload Image for OCR"
            disabled={isOcrLoading}
          >
            <ImageIcon />
            <span className="ml-1 text-sm hidden sm:inline">OCR Image</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-sm text-gray-500">
            {characterCount}/{maxCharacters}
          </span>
          <button
            onClick={onTranslate}
            disabled={isLoading || !currentSourceText.trim() || isOcrLoading}
            className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg 
                       shadow-md shadow-blue-200 hover:shadow-lg hover:shadow-blue-300 transition-all duration-200 
                       disabled:opacity-50 disabled:cursor-not-allowed"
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
      {(isLoading || isOcrLoading) && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center rounded-xl z-10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center text-blue-600"
          >
            <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="mt-2 text-md text-gray-700">
              {isOcrLoading ? "Performing OCR..." : "Generating Translation..."}
            </p>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default SourcePanel;