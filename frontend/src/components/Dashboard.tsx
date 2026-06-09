import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslationStore, TranslationHistoryEntry } from '../store/translationStore';
import apiClient from '../api/axios';
import Header from './Header';
import HistoryDrawer from './HistoryDrawer';
import FeedbackModal from './FeedbackModal';
import { motion, AnimatePresence } from 'framer-motion';

const MAX_CHARS = 500;

// Derive a quality score from source + translation texts
function getQualityScore(source: string, translation: string): { label: string; color: string; bg: string; border: string; pct: number } {
  if (!translation || translation.startsWith('[Model not loaded]')) {
    return { label: 'Unavailable', color: 'text-slate-500', bg: 'bg-white/5', border: 'border-white/10', pct: 0 };
  }
  const src = source.trim();
  const tgt = translation.trim();
  if (src.length === 0) return { label: 'N/A', color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-100', pct: 0 };

  const srcWords = src.split(/\s+/).length;
  const tgtWords = tgt.split(/\s+/).length;
  const charRatio = tgt.length / src.length;

  let score = 100;

  // 1. Length expansion logic: En -> Bal (Latin) typically expands slightly (1.1x to 1.6x)
  if (charRatio < 0.5 || charRatio > 3.5) score -= 45;
  else if (charRatio < 0.8 || charRatio > 2.2) score -= 20;

  // 2. Word count correlation
  const wordDiff = Math.abs(srcWords - tgtWords);
  if (srcWords > 2 && wordDiff > srcWords * 0.7) score -= 25;

  // 3. Repetition Detection
  const hasRepetitiveChars = /(.)\1{4,}/.test(tgt);
  const hasRepetitiveWords = /(\b\w+\b)( \1){2,}/.test(tgt);
  if (hasRepetitiveChars || hasRepetitiveWords) score -= 60;

  // 4. Hallucination Guard
  if (src.length < 12 && tgt.length > 60) score -= 70;

  // 5. Balochi Suffix Check
  const hasBalochiPatterns = /[áíú]|ant\b|ag\b|án\b|ay\b|e\b/i.test(tgt);
  if (!hasBalochiPatterns && tgtWords > 3) score -= 15;

  if (tgtWords < 1) score = 10;

  score = Math.max(10, Math.min(100, score));

  if (score >= 80) return { label: 'High', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', pct: score };
  if (score >= 50) return { label: 'Medium', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', pct: score };
  return { label: 'Low', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', pct: score };
}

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
  const [thumbsUpId, setThumbsUpId] = useState<number | null>(null);
  const [thumbsUpSubmitting, setThumbsUpSubmitting] = useState<number | null>(null);
  const [showLowConfidenceToast, setShowLowConfidenceToast] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const detectedLang = useMemo(() => {
    const balochiRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
    return balochiRegex.test(currentSourceText) ? 'Balochi' : 'English';
  }, [currentSourceText]);

  const targetLang = detectedLang === 'English' ? 'Balochi' : 'English';
  const charCount = currentSourceText.length;
  const charPct = Math.min((charCount / MAX_CHARS) * 100, 100);
  const charOverLimit = charCount > MAX_CHARS;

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

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    setShowScrollTop(top > 400);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
    if (!currentSourceText.trim() || isLoading || charOverLimit) return;

    // Capture text and direction now; clear input so UX feels instant
    const sourceText = currentSourceText;
    const direction = detectedLang === 'English' ? 'bal' : 'en';
    setSourceText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsLoading(true);
    setShowLowConfidenceToast(false);
    setError('');

    const MAX_RETRIES = 3;
    const RETRY_DELAY_MS = 2000;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await apiClient.post('/translate', { text: sourceText, direction });

        const translatedText: string = res.data?.result ?? '';
        if (!translatedText) throw new Error('Empty response from translation service.');

        const quality = getQualityScore(sourceText, translatedText);
        if (quality.pct < 30) {
          setShowLowConfidenceToast(true);
          setTimeout(() => setShowLowConfidenceToast(false), 5000);
        }

        // Only add to history once we have a real result
        addTranslationToHistory({
          name: sourceText.slice(0, 40) + (sourceText.length > 40 ? '…' : ''),
          sourceText,
          translatedText,
        });
        setIsLoading(false);
        return; // success — exit the retry loop
      } catch (err: any) {
        const isNetworkError = !err.response; // Axios network error (no HTTP response)
        const isServerBusy =
          err.response?.status === 503 || err.response?.status === 502;

        if ((isNetworkError || isServerBusy) && attempt < MAX_RETRIES) {
          // Backend may still be loading model — wait and retry silently
          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
          continue;
        }

        // Final failure — restore input and show error
        setSourceText(sourceText);
        setError(
          err.response?.data?.message ||
          err.response?.data?.detail ||
          (isNetworkError
            ? `Backend is starting up — please try again in a few seconds.`
            : err.message) ||
          'Translation failed. Please try again.'
        );
        break;
      }
    }

    setIsLoading(false);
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

  const handleThumbsUp = async (entry: TranslationHistoryEntry) => {
    if (thumbsUpId === entry.id || thumbsUpSubmitting === entry.id) return;
    setThumbsUpSubmitting(entry.id);
    try {
      await apiClient.post('/feedback/', {
        input_text: entry.sourceText,
        output_text: entry.translatedText,
        user_correction: 'Correct translation',
        issue_category: 'positive',
      });
      setThumbsUpId(entry.id);
    } catch {
    } finally {
      setThumbsUpSubmitting(null);
    }
  };

  return (
    <div className="flex h-screen bg-[#070B18] text-white font-sans overflow-hidden selection:bg-blue-500/30">
      {/* Decorative Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[10%] left-1/2 -translate-x-1/2 w-[800px] h-[500px]
                        bg-blue-700/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[10%] right-[10%] w-[400px] h-[300px]
                        bg-cyan-600/5 rounded-full blur-[100px]" />
      </div>
      <div className="fixed inset-0 opacity-[0.02] pointer-events-none z-0"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,.7) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.7) 1px,transparent 1px)',
          backgroundSize: '64px 64px',
        }} />

      {/* Sidebar — desktop: natural flow; mobile: fixed overlay */}
      <HistoryDrawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
      />

      {/* Main — flex-1 naturally fills remaining space beside the sidebar */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <Header
          onToggleHistory={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
          isHistoryOpen={isHistoryDrawerOpen}
        />

        {/* ── Experimental disclaimer banner ── */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2.5 flex items-start gap-2.5 flex-shrink-0">
          <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-[12px] text-amber-200/80 leading-relaxed">
            <strong>Experimental model — Public Preview.</strong> This AI is still learning and may make mistakes.
            Please use <strong>👍 Thumbs Up</strong> or <strong>Report Mistake</strong> on each translation to help us improve.
          </p>
        </div>

        {/* Chat area */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-52"
          style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
        >
          <div className="max-w-3xl mx-auto space-y-6">

            {/* Empty state */}
            {translationHistory.length === 0 && (
              <div className="flex flex-col items-center justify-center pt-16 pb-8 text-center">
                <div className="mb-4">
                  <Logo size="lg" showWordmark={false} />
                </div>
                <h3 className="text-[18px] font-bold text-white mb-2">Start translating</h3>
                <p className="text-sm text-slate-400 max-w-xs leading-relaxed">
                  Type English or Balochi (Latin script) below. The AI detects the language and translates instantly.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 shadow-sm text-sm text-slate-300">
                    <span>🇬🇧</span> English
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span className="font-bold text-blue-500 text-base">Balóchi-Látini</span> Balochi
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 shadow-sm text-sm text-slate-300">
                    <span className="font-bold text-blue-500 text-base">Balóchi-Látini</span> Balochi
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span>🇬🇧</span> English
                  </div>
                </div>
              </div>
            )}

            {/* Translation bubbles */}
            <AnimatePresence initial={false}>
              {translationHistory.map((entry) => {
                const quality = getQualityScore(entry.sourceText, entry.translatedText);
                return (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200, mass: 0.8 }}
                    className="space-y-3"
                  >
                    {/* User bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] md:max-w-[80%]">
                        <div className="bg-gradient-to-br from-blue-600 to-blue-500 text-white
                                        rounded-2xl rounded-br-md px-4 py-2.5 shadow-lg shadow-blue-900/40">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-100 opacity-70 mb-1">You</p>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{entry.sourceText}</p>
                          <p className="text-[10px] opacity-50 mt-1.5 text-right">
                            {entry.sourceText.length} chars
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* AI bubble */}
                    {entry.translatedText ? (
                      <div className="flex justify-start">
                        <div className="max-w-[85%] md:max-w-[80%]">
                          {/* Avatar row */}
                          <div className="flex items-center gap-2 mb-1.5 ml-1">
                            <Logo size="sm" showWordmark={false} />
                            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Balóchi-Látini AI</span>

                            {/* Quality score badge */}
                            {quality.pct > 0 && (
                              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold ${quality.color} ${quality.bg} ${quality.border}`}>
                                {/* Mini arc indicator */}
                                <svg className="w-3 h-3" viewBox="0 0 12 12">
                                  <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
                                  <circle
                                    cx="6" cy="6" r="4.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeDasharray={`${(quality.pct / 100) * 28.27} 28.27`}
                                    strokeLinecap="round"
                                    transform="rotate(-90 6 6)"
                                  />
                                </svg>
                                {quality.label} Confidence
                              </div>
                            )}
                          </div>

                          <div className="bg-white/[0.03] border border-white/[0.08] backdrop-blur-md rounded-2xl rounded-bl-md px-4 py-2.5 shadow-sm">
                            <p className="text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
                              {entry.translatedText}
                            </p>
                            <p className="text-[10px] text-slate-600 mt-1.5">
                              {entry.translatedText.length} chars
                            </p>

                            {/* Action row */}
                            <div className="flex items-center gap-1 mt-2.5 pt-2.5 border-t border-white/[0.05] flex-wrap">
                              {/* Copy */}
                              <button
                                onClick={() => handleCopy(entry.translatedText, entry.id)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                            transition-all duration-150
                                            ${copiedId === entry.id
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : 'text-slate-500 hover:text-slate-200 hover:bg-white/5 border border-transparent'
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

                              {/* Divider */}
                              <div className="w-px h-4 bg-white/5 mx-0.5" />

                              {/* Thumbs Up */}
                              <button
                                onClick={() => handleThumbsUp(entry)}
                                disabled={thumbsUpSubmitting === entry.id}
                                title="Good translation"
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                            transition-all duration-150 border
                                            ${thumbsUpId === entry.id
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                    : 'text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 border-transparent hover:border-emerald-500/20'
                                  } disabled:opacity-50`}
                              >
                                {thumbsUpSubmitting === entry.id ? (
                                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                  </svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill={thumbsUpId === entry.id ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                                  </svg>
                                )}
                                {thumbsUpId === entry.id ? 'Helpful!' : 'Good'}
                              </button>

                              {/* Thumbs Down / Report */}
                              <button
                                onClick={() => handleReport(entry.id, entry.sourceText)}
                                title="Report a mistake"
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                           text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent
                                           hover:border-red-500/20 transition-all duration-150"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                                </svg>
                                Report mistake
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Loading state */
                      <div className="flex justify-start">
                        <div className="bg-white/[0.03] border border-white/[0.08] backdrop-blur-md rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                          <div className="flex items-center gap-2.5">
                            <div className="flex gap-1">
                              {[0, 1, 2].map((i) => (
                                <div
                                  key={i}
                                  className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                                  style={{ animationDelay: `${i * 0.15}s` }}
                                />
                              ))}
                            </div>
                            <span className="text-xs text-slate-500 font-medium">Translating…</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Scroll to top */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToTop}
              className="fixed bottom-32 right-6 md:right-10 z-30 p-3 rounded-full 
                         bg-blue-600 text-white shadow-xl hover:bg-blue-500 transition-colors
                         border border-white/10"
              title="Scroll to top"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>

        {/* ── Input bar (fixed, offset for desktop sidebar) ── */}
        <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-[#070B18]/90 backdrop-blur-xl
                        border-t border-white/[0.06] px-4 md:px-8 py-4 z-20">
          <div className="max-w-3xl mx-auto">

            {/* Top row: language direction + char counter */}
            <div className="flex items-center justify-between mb-2 px-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                  {detectedLang}
                </span>
                <svg className="w-3.5 h-3.5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wide">
                  {targetLang}
                </span>
              </div>

              {/* Character counter */}
              {charCount > 0 && (
                <div className="flex items-center gap-2">
                  {/* Progress arc */}
                  <div className="relative w-5 h-5">
                    <svg className="w-5 h-5 -rotate-90" viewBox="0 0 20 20">
                      <circle cx="10" cy="10" r="8" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="2.5" />
                      <circle
                        cx="10" cy="10" r="8"
                        fill="none"
                        stroke={charOverLimit ? '#ef4444' : charPct > 80 ? '#f59e0b' : '#3b82f6'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={`${(charPct / 100) * 50.27} 50.27`}
                        className="transition-all duration-200"
                      />
                    </svg>
                  </div>
                  <span className={`text-[11px] font-semibold tabular-nums transition-colors duration-200
                    ${charOverLimit ? 'text-red-500' : charPct > 80 ? 'text-amber-500' : 'text-gray-400'}`}>
                    {charCount}/{MAX_CHARS}
                  </span>
                </div>
              )}
            </div>

            {/* Textarea + send button */}
            <div className={`relative flex items-end bg-white rounded-2xl shadow-lg border transition-all duration-200
                            ${charOverLimit
                ? 'border-red-300 shadow-red-100'
                : currentSourceText.trim()
                  ? 'border-blue-300 shadow-blue-100'
                  : 'border-gray-200'
              }`}>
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
                className="flex-1 resize-none bg-transparent text-[15px] text-slate-200
                           placeholder-slate-600 px-4 py-4 pr-32 focus:outline-none leading-relaxed"
                style={{ minHeight: '56px', maxHeight: '180px' }}
              />

              {/* Input action buttons */}
              <div className="absolute right-3 bottom-2.5 flex items-center gap-1.5">
                {currentSourceText && (
                  <button
                    onClick={() => setSourceText('')}
                    className="p-1.5 rounded-lg text-slate-600 hover:text-slate-400 hover:bg-white/5 transition-colors"
                    title="Clear"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={handleTranslate}
                  disabled={isLoading || !currentSourceText.trim() || charOverLimit}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl
                             bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-semibold
                             shadow-lg shadow-blue-900/40 hover:from-blue-500 hover:to-blue-400
                             transition-all duration-200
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

            {/* Over-limit warning */}
            {charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl">
                <svg className="w-4 h-4 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-500 font-medium">
                  {charCount - MAX_CHARS} characters over the {MAX_CHARS}-character limit
                </p>
              </div>
            )}

            {/* API error */}
            {error && !charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl">
                <svg className="w-4 h-4 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-400 font-medium">{error}</p>
              </div>
            )}

            <p className="text-center text-[10px] text-slate-600 mt-2">
              Shift+Enter for new line · Enter to translate
            </p>
          </div>
        </div>
      </div>

      {/* Low Confidence Warning Toast */}
      <AnimatePresence>
        {showLowConfidenceToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className="fixed bottom-28 left-1/2 z-[100] px-4 py-3 rounded-xl 
                       bg-red-500/90 backdrop-blur-md text-white shadow-2xl border border-red-400/50 
                       flex items-center gap-3 min-w-[320px] max-w-[90vw]"
          >
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-bold">Low Confidence Warning</p>
              <p className="text-xs opacity-90">The AI is unsure about this translation. Please review carefully.</p>
            </div>
            <button onClick={() => setShowLowConfidenceToast(false)} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        translationId={feedbackTranslationId}
        originalText={feedbackOriginalText}
        onFeedbackSubmitted={() => { }}
      />
    </div>
  );
};

export default Dashboard;
