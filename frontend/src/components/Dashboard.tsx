import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslationStore, TranslationHistoryEntry } from '../store/translationStore';
import apiClient from '../api/axios';
import Header from './Header';
import HistoryDrawer from './HistoryDrawer';
import FeedbackModal from './FeedbackModal';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard: React.FC = () => {
  const {
    currentSourceText,
    translationHistory,
    setSourceText,
    addTranslationToHistory,
  } = useTranslationStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackTranslationId, setFeedbackTranslationId] = useState<number | null>(null);
  const [feedbackOriginalText, setFeedbackOriginalText] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const detectedLang = useMemo(() => {
    const balochiRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
    return balochiRegex.test(currentSourceText) ? 'Balochi' : 'English';
  }, [currentSourceText]);

  const targetLang = detectedLang === 'English' ? 'Balochi' : 'English';

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('translationHistory');
    if (saved) {
      try {
        const parsed: TranslationHistoryEntry[] = JSON.parse(saved).map((e: any) => ({
          ...e,
          timestamp: new Date(e.timestamp),
        }));
        useTranslationStore.setState({ translationHistory: parsed });
      } catch {
        useTranslationStore.setState({ translationHistory: [] });
      }
    }
  }, []);

  // Persist history + scroll to bottom
  useEffect(() => {
    localStorage.setItem('translationHistory', JSON.stringify(translationHistory));
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [translationHistory]);

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const h = Math.min(textareaRef.current.scrollHeight, 180);
      textareaRef.current.style.height = h + 'px';
      textareaRef.current.style.overflowY = h >= 180 ? 'auto' : 'hidden';
    }
  }, [currentSourceText]);

  const handleTranslate = async () => {
    if (!currentSourceText.trim() || isLoading) return;
    setIsLoading(true);
    setError('');

    const entry: TranslationHistoryEntry = {
      id: Date.now() + Math.random(),
      name: currentSourceText.slice(0, 40) + (currentSourceText.length > 40 ? '…' : ''),
      sourceText: currentSourceText,
      translatedText: '',
      timestamp: new Date(),
    };

    addTranslationToHistory(entry);
    setSourceText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    try {
      const direction = detectedLang === 'English' ? 'bal' : 'en';
      const res = await apiClient.post('/translate', { text: entry.sourceText, direction });
      useTranslationStore.setState((state) => ({
        translationHistory: state.translationHistory.map((e) =>
          e.id === entry.id ? { ...e, translatedText: res.data.result } : e
        ),
      }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Translation failed. Please try again.');
      useTranslationStore.setState((state) => ({
        translationHistory: state.translationHistory.filter((e) => e.id !== entry.id),
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (text: string, id: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleReport = (id: number, originalText: string) => {
    setFeedbackTranslationId(id);
    setFeedbackOriginalText(originalText);
    setIsFeedbackModalOpen(true);
  };

  return (
    <div className="flex h-screen bg-[#F7F8FC] font-sans overflow-hidden">
      {/* Sidebar */}
      <HistoryDrawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
      />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-72">
        <Header
          onToggleHistory={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
          isHistoryOpen={isHistoryDrawerOpen}
        />

        {/* Chat area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-44"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#e5e7eb transparent' }}>
          <div className="max-w-2xl mx-auto space-y-6">

            {/* Empty state */}
            {translationHistory.length === 0 && (
              <div className="flex flex-col items-center justify-center pt-20 pb-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400
                                flex items-center justify-center mb-5 shadow-lg shadow-blue-200">
                  <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                  </svg>
                </div>
                <h3 className="text-[17px] font-bold text-gray-800 mb-2">Start translating</h3>
                <p className="text-sm text-gray-400 max-w-xs leading-relaxed">
                  Type English or Balochi text below. The AI will automatically detect the language and translate it.
                </p>

                {/* Language hint pills */}
                <div className="flex gap-3 mt-6">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm text-sm text-gray-600">
                    <span className="text-base">🇬🇧</span> English
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span className="text-base">🌍</span> Balochi
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm text-sm text-gray-600">
                    <span className="text-base">🌍</span> Balochi
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span className="text-base">🇬🇧</span> English
                  </div>
                </div>
              </div>
            )}

            {/* Translation bubbles */}
            <AnimatePresence initial={false}>
              {translationHistory.map((entry) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  {/* User bubble */}
                  <div className="flex justify-end">
                    <div className="max-w-[78%] md:max-w-[70%]">
                      <div className="bg-gradient-to-br from-blue-600 to-blue-500 text-white
                                      rounded-2xl rounded-br-md px-4 py-3 shadow-md shadow-blue-200">
                        <p className="text-[13px] font-semibold opacity-70 mb-1">You</p>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{entry.sourceText}</p>
                      </div>
                    </div>
                  </div>

                  {/* AI bubble */}
                  {entry.translatedText ? (
                    <div className="flex justify-start">
                      <div className="max-w-[78%] md:max-w-[70%]">
                        {/* AI avatar + label */}
                        <div className="flex items-center gap-2 mb-1.5 ml-1">
                          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400
                                          flex items-center justify-center shadow-sm">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                            </svg>
                          </div>
                          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">ZobánAI</span>
                        </div>

                        <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md
                                        px-4 py-3 shadow-sm">
                          <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">
                            {entry.translatedText}
                          </p>

                          {/* Actions */}
                          <div className="flex items-center gap-1 mt-3 pt-2.5 border-t border-gray-50">
                            <button
                              onClick={() => handleCopy(entry.translatedText, entry.id)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                          transition-all duration-150
                                          ${copiedId === entry.id
                                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                                  : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50 border border-transparent'
                                }`}
                            >
                              {copiedId === entry.id ? (
                                <>
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                  Copied!
                                </>
                              ) : (
                                <>
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                  </svg>
                                  Copy
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => handleReport(entry.id, entry.sourceText)}
                              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                         text-gray-400 hover:text-red-500 hover:bg-red-50 border border-transparent
                                         hover:border-red-100 transition-all duration-150"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                              </svg>
                              Report mistake
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Loading skeleton */
                    <div className="flex justify-start">
                      <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                        <div className="flex items-center gap-2">
                          <div className="flex gap-1">
                            {[0, 1, 2].map((i) => (
                              <div
                                key={i}
                                className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                                style={{ animationDelay: `${i * 0.15}s` }}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-400 font-medium">Translating…</span>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            <div ref={chatEndRef} />
          </div>
        </div>

        {/* ── Input bar ── */}
        <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-[#F7F8FC]/90 backdrop-blur-md
                        border-t border-gray-100 px-4 md:px-8 py-4 z-20">
          <div className="max-w-2xl mx-auto">
            {/* Language direction */}
            <div className="flex items-center gap-2 mb-2 px-1">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                {detectedLang}
              </span>
              <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
              <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wide">
                {targetLang}
              </span>
            </div>

            <div className={`relative flex items-end bg-white rounded-2xl shadow-lg border transition-all duration-200
                            ${currentSourceText.trim() ? 'border-blue-300 shadow-blue-100' : 'border-gray-200'}`}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={currentSourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleTranslate();
                  }
                }}
                placeholder={`Type in ${detectedLang} — press Enter to translate`}
                className="flex-1 resize-none bg-transparent text-[15px] text-gray-900
                           placeholder-gray-300 px-4 py-4 pr-24 focus:outline-none leading-relaxed"
                style={{ minHeight: '56px', maxHeight: '180px' }}
              />

              {/* Actions inside input */}
              <div className="absolute right-3 bottom-2.5 flex items-center gap-2">
                {currentSourceText && (
                  <button
                    onClick={() => setSourceText('')}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-colors"
                    title="Clear"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={handleTranslate}
                  disabled={isLoading || !currentSourceText.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500
                             text-white text-sm font-semibold shadow-md shadow-blue-200
                             hover:from-blue-500 hover:to-blue-400 transition-all duration-200
                             disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  {isLoading ? (
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  )}
                  <span className="hidden sm:inline">{isLoading ? 'Translating' : 'Translate'}</span>
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-xl">
                <svg className="w-4 h-4 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-500 font-medium">{error}</p>
              </div>
            )}

            <p className="text-center text-[10px] text-gray-300 mt-2">
              Shift+Enter for new line · Enter to translate
            </p>
          </div>
        </div>
      </div>

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        translationId={feedbackTranslationId}
        originalText={feedbackOriginalText}
        onFeedbackSubmitted={() => {}}
      />
    </div>
  );
};

export default Dashboard;
