import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslationStore, TranslationHistoryEntry } from '../store/translationStore';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, onClose }) => {
  const { translationHistory, updateHistoryEntryName, setCurrentTranslation } = useTranslationStore();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newName, setNewName] = useState('');

  const startEditing = (id: number, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(id);
    setNewName(name);
  };

  const saveName = (id: number) => {
    if (newName.trim()) updateHistoryEntryName(id, newName.trim());
    setEditingId(null);
    setNewName('');
  };

  const handleEntryClick = (entry: TranslationHistoryEntry) => {
    setCurrentTranslation(entry);
    onClose();
  };

  const clearAll = () => {
    useTranslationStore.setState({ translationHistory: [] });
    localStorage.removeItem('translationHistory');
  };

  const DrawerContent = () => (
    <>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div>
          <h2 className="text-[15px] font-bold text-gray-900">History</h2>
          <p className="text-[11px] text-gray-400 mt-0.5">{translationHistory.length} translations</p>
        </div>
        <button
          onClick={onClose}
          className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Entries */}
      <div
        className="flex-1 overflow-y-auto py-3 px-3 space-y-1"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#e5e7eb transparent' }}
      >
        {translationHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-400">No translations yet</p>
            <p className="text-xs text-gray-300 mt-1">Your history will appear here</p>
          </div>
        ) : (
          [...translationHistory].reverse().map((entry) => (
            <div
              key={entry.id}
              onClick={() => handleEntryClick(entry)}
              className="group relative p-3 rounded-xl cursor-pointer hover:bg-blue-50/60
                         border border-transparent hover:border-blue-100 transition-all duration-150"
            >
              {editingId === entry.id ? (
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onBlur={() => saveName(entry.id)}
                  onKeyDown={(e) => e.key === 'Enter' && saveName(entry.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full text-sm font-medium text-gray-900 bg-white border border-blue-400
                             rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-300"
                  autoFocus
                />
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-gray-800 truncate leading-snug">{entry.name}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5 truncate">{entry.sourceText}</p>
                  </div>
                  <button
                    onClick={(e) => startEditing(entry.id, entry.name, e)}
                    className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-1.5 rounded-lg
                               hover:bg-blue-100 text-gray-400 hover:text-blue-600 transition-all mt-0.5"
                    title="Rename"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                </div>
              )}
              <p className="text-[10px] text-gray-300 mt-1.5">
                {entry.timestamp.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-100 space-y-2">
        {translationHistory.length > 0 && (
          <button
            onClick={clearAll}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-sm
                       text-red-400 hover:text-red-600 hover:bg-red-50 border border-transparent
                       hover:border-red-100 transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            Clear all history
          </button>
        )}
        <p className="text-center text-[11px] text-gray-300">Stored locally in your browser</p>
      </div>
    </>
  );

  return (
    <>
      {/* ── Desktop: always-visible sidebar ── */}
      <aside className="hidden md:flex flex-col w-72 flex-shrink-0 bg-white border-r border-gray-100 h-screen sticky top-0">
        <DrawerContent />
      </aside>

      {/* ── Mobile: slide-in overlay ── */}
      <div className="md:hidden">
        {/* Backdrop */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/20 backdrop-blur-[2px] z-40"
            />
          )}
        </AnimatePresence>

        {/* Drawer panel */}
        <motion.div
          initial={false}
          animate={{ x: isOpen ? 0 : '-100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="fixed inset-y-0 left-0 w-72 bg-white border-r border-gray-100 shadow-2xl z-50 flex flex-col"
        >
          <DrawerContent />
        </motion.div>
      </div>
    </>
  );
};

export default HistoryDrawer;
