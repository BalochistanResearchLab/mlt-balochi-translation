import React from 'react';
import { motion } from 'framer-motion';

interface TranslationWorkspaceProps {
  children: React.ReactNode;
}

const TranslationWorkspace: React.FC<TranslationWorkspaceProps> = ({ children }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex-1 flex flex-col md:flex-row items-stretch justify-center p-4 md:p-6 bg-gradient-to-br from-gray-50 via-white to-gray-100"
    >
      {children}
    </motion.div>
  );
};

export default TranslationWorkspace;