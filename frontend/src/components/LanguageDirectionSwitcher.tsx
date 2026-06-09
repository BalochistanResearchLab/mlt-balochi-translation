import React, { useState } from 'react';
import { motion } from 'framer-motion';

// Icon
const SwitchIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
  </svg>
);

interface LanguageDirectionSwitcherProps {
  onSwitch: (newDirection: { source: string; target: string }) => void;
  initialSource: string;
  initialTarget: string;
}

const LanguageDirectionSwitcher: React.FC<LanguageDirectionSwitcherProps> = ({ onSwitch, initialSource, initialTarget }) => {
  const [sourceLang, setSourceLang] = useState(initialSource);
  const [targetLang, setTargetLang] = useState(initialTarget);

  const handleSwitch = () => {
    const newSource = targetLang;
    const newTarget = sourceLang;
    setSourceLang(newSource);
    setTargetLang(newTarget);
    onSwitch({ source: newSource, target: newTarget });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, delay: 0.3 }}
      className="flex items-center justify-center my-4 md:my-0 md:mx-4"
    >
      <button
        onClick={handleSwitch}
        className="p-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-full 
                   shadow-md shadow-blue-200 hover:shadow-lg hover:shadow-blue-300 
                   hover:from-blue-500 hover:to-blue-400 transition-all duration-200 
                   focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        aria-label="Switch language direction"
      >
        <SwitchIcon />
      </button>
    </motion.div>
  );
};

export default LanguageDirectionSwitcher;