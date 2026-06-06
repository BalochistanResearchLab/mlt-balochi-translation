import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslationStore, TranslationHistoryEntry } from '../store/translationStore';

// Icons
const CloseIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const EditIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
);
const DeleteIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, onClose }) => {
  const { translationHistory, updateHistoryEntryName, setCurrentTranslation } = useTranslationStore();
  const [editingNameId, setEditingNameId] = useState<number | null>(null);
  const [newName, setNewName] = useState('');

  const startEditingName = (id: number, currentName: string) => {
    setEditingNameId(id);
    setNewName(currentName);
  };

  const saveNewName = (id: number) => {
    if (newName.trim()) {
      updateHistoryEntryName(id, newName.trim());
    }
    setEditingNameId(null);
    setNewName('');
  };

  const handleHistoryEntryClick = (entry: TranslationHistoryEntry) => {
    setCurrentTranslation(entry);
    onClose(); // Close drawer after selection
  };

  return (
    <motion.div
      initial={false}
      animate={{ x: isOpen ? 0 : '-100%' }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed inset-y-0 left-0 w-64 bg-surface shadow-lg z-50 flex flex-col p-4
                 md:relative md:translate-x-0 md:shadow-none md:border-r border-gray-200 md:flex" // Always visible on desktop
    >
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-text-primary">Recent Translations</h2>
        <button onClick={onClose} className="md:hidden p-2 rounded-full hover:bg-gray-100" aria-label="Close history">
          <CloseIcon />
        </button>
      </div>
      <div className="flex-grow overflow-y-auto space-y-2 custom-scrollbar">
        {translationHistory.length === 0 ? (
          <p className="text-text-secondary text-sm">No recent translations.</p>
        ) : (
          [...translationHistory].reverse().map((entry) => ( // Reverse to show most recent first
            <div
              key={entry.id}
              className="p-3 bg-gray-50 rounded-xl shadow-sm cursor-pointer hover:bg-blue-50 transition-colors duration-200"
              onClick={() => handleHistoryEntryClick(entry)}
            >
              {editingNameId === entry.id ? (
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onBlur={() => saveNewName(entry.id)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      saveNewName(entry.id);
                    }
                  }}
                  className="w-full text-sm font-medium text-text-primary bg-white border border-primary rounded px-1 py-0.5 focus:outline-none"
                  autoFocus
                />
              ) : (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium truncate text-text-primary">{entry.name}</span>
                  <button onClick={(e) => { e.stopPropagation(); startEditingName(entry.id, entry.name); }} className="p-1 rounded-full hover:bg-gray-200 text-text-secondary">
                    <EditIcon />
                  </button>
                </div>
              )}
              <p className="text-xs text-text-secondary mt-1">{entry.timestamp.toLocaleDateString()}</p>
              <p className="text-xs text-text-secondary truncate mt-1">{entry.sourceText}</p>
            </div>
          ))
        )}
      </div>
      <div className="mt-6 space-y-3">
        <button className="w-full py-2 px-4 bg-primary text-white rounded-xl hover:bg-secondary transition-colors duration-200 shadow-md">
          Export Corrections (Coming Soon)
        </button>
        <a href="#" className="block text-center text-sm text-primary hover:underline">
          Acknowledgments
        </a>
      </div>
    </motion.div>
  );
};

export default HistoryDrawer;