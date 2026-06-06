import React from 'react';
import { motion } from 'framer-motion';
import { useTranslationStore } from '../store/translationStore';

// Icons
const CopyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m-4 4H12m0 0l-1 1m1-1l1 1m-1-1v4" />
  </svg>
);
const DownloadIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);
const ShareIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
  </svg>
);
const FlagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
  </svg>
);
const SaveIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
  </svg>
);


interface TargetPanelProps {
  onReportMistake: (translationId: number | null, originalText: string) => void;
  lastTranslationId: number | null;
  lastOriginalText: string;
}

const TargetPanel: React.FC<TargetPanelProps> = ({ onReportMistake, lastTranslationId, lastOriginalText }) => {
  const { currentTranslatedText } = useTranslationStore();

  const handleCopy = () => {
    navigator.clipboard.writeText(currentTranslatedText);
    // Optionally, show a "Copied!" message
  };

  const handleDownload = () => {
    const element = document.createElement("a");
    const file = new Blob([currentTranslatedText], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = "translation.txt";
    document.body.appendChild(element); // Required for this to work in FireFox
    element.click();
    document.body.removeChild(element);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'ZobánAI Translation',
        text: currentTranslatedText,
      })
        .then(() => console.log('Successful share'))
        .catch((error) => console.log('Error sharing', error));
    } else {
      alert('Web Share API is not supported in your browser. You can copy the text manually.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: 0.2 }}
      className="flex-1 bg-surface rounded-xl shadow-md p-6 flex flex-col border border-gray-200 relative"
    >
      <h2 className="text-lg font-semibold text-text-primary mb-4">Translation Output</h2>
      <div className="flex-1 w-full p-3 text-lg bg-gray-50 rounded-lg outline-none resize-none custom-scrollbar text-text-primary border border-gray-200 overflow-y-auto"> {/* Added overflow-y-auto */}
        {currentTranslatedText || "Your translation will appear here."}
      </div>

      <div className="flex justify-between items-center mt-4 border-t border-gray-200 pt-4">
        <div className="flex space-x-3">
          <button
            onClick={handleCopy}
            disabled={!currentTranslatedText}
            className="flex items-center text-text-secondary hover:text-primary transition-colors duration-200 p-2 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Copy translation"
          >
            <CopyIcon />
            <span className="ml-1 text-sm hidden sm:inline">Copy</span>
          </button>
          <button
            onClick={handleDownload}
            disabled={!currentTranslatedText}
            className="flex items-center text-text-secondary hover:text-primary transition-colors duration-200 p-2 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Download translation"
          >
            <DownloadIcon />
            <span className="ml-1 text-sm hidden sm:inline">Download</span>
          </button>
          <button
            onClick={handleShare}
            disabled={!currentTranslatedText}
            className="flex items-center text-text-secondary hover:text-primary transition-colors duration-200 p-2 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Share translation"
          >
            <ShareIcon />
            <span className="ml-1 text-sm hidden sm:inline">Share</span>
          </button>
        </div>
        <button
          onClick={() => onReportMistake(lastTranslationId, lastOriginalText)}
          disabled={!lastTranslationId}
          className="flex items-center text-text-secondary hover:text-red-600 transition-colors duration-200 p-2 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Report mistake"
        >
          <FlagIcon />
          <span className="ml-1 text-sm hidden sm:inline">Report Mistake</span>
        </button>
      </div>
    </motion.div>
  );
};

export default TargetPanel;