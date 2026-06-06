import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslationStore, TranslationHistoryEntry } from '../store/translationStore';
import apiClient from '../api/axios';
import Header from './Header';
import HistoryDrawer from './HistoryDrawer';
import FeedbackModal from './FeedbackModal';
import { motion, AnimatePresence } from 'framer-motion';

// Icon components
const CopyIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m-4 4H12m0 0l-1 1m1-1l1 1m-1-1v4" />
  </svg>
);
const FlagIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
  </svg>
);
const SendIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
  </svg>
);
const ChatIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
  </svg>
);


const Dashboard: React.FC = () => {
  const {
    currentSourceText,
    translationHistory,
    setSourceText,
    addTranslationToHistory,
    setCurrentTranslation,
  } = useTranslationStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackTranslationId, setFeedbackTranslationId] = useState<number | null>(null);
  const [feedbackOriginalText, setFeedbackOriginalText] = useState('');

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Determine language for badge
  const languageBadge = useMemo(() => {
    const balochiRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/; // Arabic script range
    if (balochiRegex.test(currentSourceText)) {
      return 'Balochi';
    }
    return 'English';
  }, [currentSourceText]);

  // Load history from local storage on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem('translationHistory');
    if (savedHistory) {
      try {
        const parsedHistory: TranslationHistoryEntry[] = JSON.parse(savedHistory).map((entry: any) => ({
          ...entry,
          timestamp: new Date(entry.timestamp),
        }));
        useTranslationStore.setState({ translationHistory: parsedHistory });
      } catch (e) {
        console.error("Failed to parse translation history from localStorage", e);
        useTranslationStore.setState({ translationHistory: [] });
      }
    }
  }, []);

  // Save history to local storage whenever it changes
  useEffect(() => {
    localStorage.setItem('translationHistory', JSON.stringify(translationHistory));
    // Scroll to bottom when history updates
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [translationHistory]);

  // Auto-adjust textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(newHeight, 200)}px`; // Cap at maxHeight
      textareaRef.current.style.overflowY = newHeight > 200 ? 'auto' : 'hidden'; // Show scrollbar only if needed
    }
  }, [currentSourceText]);

  const handleTranslate = async () => {
    if (!currentSourceText.trim()) {
      setError('Please enter text to translate.');
      return;
    }
    setIsLoading(true);
    setError('');
    setTranslatedText(''); // Clear previous translation in case it was set by history click

    const userMessage: TranslationHistoryEntry = {
      id: Date.now() + Math.random(), // More robust unique ID
      name: currentSourceText.substring(0, 30) + (currentSourceText.length > 30 ? '...' : ''),
      sourceText: currentSourceText,
      translatedText: '', // Will be filled by AI
      timestamp: new Date(),
    };

    // Add user's message to history immediately
    addTranslationToHistory(userMessage); // Use the store action

    try {
      // Determine direction for backend: if source is English, target is Balochi, and vice-versa
      const direction = languageBadge === 'English' ? 'bal' : 'en';
      const response = await apiClient.post('/translate', { text: userMessage.sourceText, direction: direction });
      const translatedTextResult = response.data.result;

      // Update the last entry (user's message) with the AI's translation
      useTranslationStore.setState((state) => ({
        translationHistory: state.translationHistory.map((entry) =>
          entry.id === userMessage.id
            ? { ...entry, translatedText: translatedTextResult }
            : entry
        ),
      }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Translation failed. Please try again.');
      // If translation fails, remove the user message from history or mark it as failed
      useTranslationStore.setState((state) => ({
        translationHistory: state.translationHistory.filter(entry => entry.id !== userMessage.id),
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    // Optionally, show a "Copied!" message
  };

  const handleReportMistake = (translationId: number | null, originalText: string) => {
    setFeedbackTranslationId(translationId);
    setFeedbackOriginalText(originalText);
    setIsFeedbackModalOpen(true);
  };

  const handleHistoryEntryClick = (entry: TranslationHistoryEntry) => {
    setCurrentTranslation(entry); // Load selected history entry into current input/output
    setIsHistoryDrawerOpen(false); // Close drawer on mobile after selection
  };

  return (
    <div className="flex h-screen bg-background text-text-primary font-sans overflow-hidden">
      {/* History Drawer (Sidebar) */}
      <HistoryDrawer isOpen={isHistoryDrawerOpen} onClose={() => setIsHistoryDrawerOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:ml-64"> {/* md:ml-64 to offset for desktop sidebar */}
        <Header
          onToggleHistory={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
          isHistoryOpen={isHistoryDrawerOpen}
        />

        {/* Chat Bubbles Container */}
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6 pb-[120px] custom-scrollbar"> {/* pb- to ensure input doesn't cover content */}
          <div className="max-w-[700px] mx-auto space-y-4"> {/* Centered, max-width 700px, gap-4 */}
            {translationHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-text-secondary pt-20">
                <ChatIcon className="text-gray-300 mb-6" />
                <p className="text-xl font-medium">Start a new conversation</p>
                <p className="text-md mt-2">Your translations will appear here.</p>
              </div>
            ) : (
              <AnimatePresence>
                {translationHistory.map((entry) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* User Input Bubble */}
                    <div className="flex justify-end mb-2">
                      <div className="bg-primary text-white p-4 rounded-2xl rounded-br-none shadow-md max-w-[90%] md:max-w-[70%]">
                        <p className="font-medium">You:</p>
                        <p className="whitespace-pre-wrap">{entry.sourceText}</p>
                      </div>
                    </div>

                    {/* AI Translation Bubble */}
                    {entry.translatedText && (
                      <div className="flex justify-start">
                        <div className="bg-gray-100 text-text-primary p-4 rounded-2xl rounded-bl-none shadow-md max-w-[90%] md:max-w-[70%]">
                          <p className="font-medium">AI Translator:</p>
                          <p className="whitespace-pre-wrap">{entry.translatedText}</p>
                          <div className="flex justify-end mt-2 space-x-3 text-text-secondary">
                            <button
                              onClick={() => handleCopy(entry.translatedText)}
                              className="flex items-center text-sm hover:text-primary transition-colors duration-200"
                            >
                              <CopyIcon />
                              <span className="ml-1 hidden sm:inline">Copy</span>
                            </button>
                            <button
                              onClick={() => handleReportMistake(entry.id, entry.sourceText)}
                              className="flex items-center text-sm hover:text-red-600 transition-colors duration-200"
                            >
                              <FlagIcon />
                              <span className="ml-1 hidden sm:inline">Report Mistake</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Input Section at the Bottom */}
        <div className="fixed bottom-0 left-0 right-0 bg-surface p-4 md:p-6 border-t border-gray-200 shadow-lg z-20 md:left-64">
          <div className="max-w-[700px] mx-auto flex flex-col">
            <div className="relative flex items-end border border-gray-300 rounded-2xl shadow-sm">
              <textarea
                ref={textareaRef}
                className="flex-grow pl-4 pr-16 py-4 outline-none resize-none text-lg bg-surface text-text-primary placeholder-text-secondary transition-colors duration-200"
                rows={1}
                style={{ minHeight: '56px', maxHeight: '200px' }}
                placeholder={`Type in ${languageBadge}...`}
                value={currentSourceText}
                onChange={(e) => {
                  setSourceText(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                  e.target.style.overflowY = e.target.scrollHeight > 200 ? 'auto' : 'hidden';
                }}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleTranslate();
                  }
                }}
              ></textarea>
              <div className="absolute right-3 bottom-3 flex items-center space-x-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                  {languageBadge}
                </span>
                <button
                  onClick={handleTranslate}
                  disabled={isLoading || !currentSourceText.trim()}
                  className="p-3 bg-primary text-white rounded-full hover:bg-secondary transition-all duration-200 ease-in-out shadow-md disabled:bg-gray-300 disabled:cursor-not-allowed"
                  aria-label="Translate"
                >
                  <SendIcon />
                </button>
              </div>
            </div>
            {error && <p className="text-red-500 mt-3 text-center text-sm">{error}</p>}
          </div>
        </div>
      </div>

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        translationId={feedbackTranslationId}
        originalText={feedbackOriginalText}
        onFeedbackSubmitted={() => console.log('Feedback submitted!')}
      />
    </div>
  );
};

export default Dashboard;