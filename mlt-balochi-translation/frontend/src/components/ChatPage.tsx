import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';
import FeedbackModal from './FeedbackModal';
import Logo from './Logo';

const MAX_CHARS = 10000;

interface Message {
  id: number;
  conversation_id: number;
  role: 'user' | 'assistant';
  text: string;
  direction: 'en' | 'bal';
  created_at: string;
}

function getQualityScore(source: string, translation: string, currentDirection: 'en' | 'bal') {
  if (!translation || translation.startsWith('[Model not loaded]')) {
    return { label: 'Unavailable', color: 'text-gray-400', bg: 'bg-gray-100', pct: 0 };
  }
  const src = source.trim();
  const tgt = translation.trim();
  if (src.length === 0) return { label: 'N/A', color: 'text-gray-400', bg: 'bg-gray-100', pct: 0 };

  const srcWords = src.split(/\s+/).length;
  const tgtWords = tgt.split(/\s+/).length;
  const charRatio = tgt.length / src.length;

  let score = 100;
  if (charRatio < 0.5 || charRatio > 3.5) score -= 45;
  else if (charRatio < 0.8 || charRatio > 2.2) score -= 20;
  const wordDiff = Math.abs(srcWords - tgtWords);
  if (srcWords > 2 && wordDiff > srcWords * 0.7) score -= 25;

  const hasRepetitiveChars = /(.)\1{4,}/.test(tgt);
  const hasRepetitiveWords = /(\b\w+\b)( \1){2,}/.test(tgt);
  if (hasRepetitiveChars || hasRepetitiveWords) score -= 60;
  if (src.length < 12 && tgt.length > 60) score -= 70;

  // Language Direction Heuristics Check Fix
  if (currentDirection === 'bal') {
    const hasBalochiPatterns = /[áíú]|ant\b|ag\b|án\b|ay\b|e\b/i.test(tgt);
    if (!hasBalochiPatterns && tgtWords > 3) score -= 15;
  } else {
    const hasBalochiLeakageInEnglish = /[áíú]/i.test(tgt);
    if (hasBalochiLeakageInEnglish) score -= 30;
  }

  if (tgtWords < 1) score = 10;
  score = Math.max(10, Math.min(100, score));

  if (score >= 80) return { label: 'High', color: 'text-emerald-700', bg: 'bg-emerald-50', pct: score };
  if (score >= 50) return { label: 'Medium', color: 'text-amber-700', bg: 'bg-amber-50', pct: score };
  return { label: 'Low', color: 'text-red-700', bg: 'bg-red-50', pct: score };
}

const TEMP_ID = -1;

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  }),
};

const EXAMPLE_CHIPS = {
  bal: ['Good morning', 'Welcome.', 'Ask me anything.', 'Thank you so much'],
  en:  ['Drót o drahbát!', 'Wasshatkay!', 'Mennatwár.', 'Maná madat kan!'],
};

const ChatPage: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [thumbsUpId, setThumbsUpId] = useState<number | null>(null);
  const [thumbsUpSubmitting, setThumbsUpSubmitting] = useState<number | null>(null);
  const [showLowConfidenceToast, setShowLowConfidenceToast] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackMsgId, setFeedbackMsgId] = useState<number | null>(null);
  const [feedbackSourceText, setFeedbackSourceText] = useState('');
  const [feedbackOutputText, setFeedbackOutputText] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [direction, setDirection] = useState<'en' | 'bal'>('bal');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const charCount = inputText.length;
  const charPct = Math.min((charCount / MAX_CHARS) * 100, 100);
  const charOverLimit = charCount > MAX_CHARS;
  const showWelcome = messages.length === 0;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setShowScrollTop(e.currentTarget.scrollTop > 400);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    const h = Math.min(textareaRef.current.scrollHeight, 180);
    textareaRef.current.style.height = h + 'px';
    textareaRef.current.style.overflowY = h >= 180 ? 'auto' : 'hidden';
  }, [inputText]);

  useEffect(() => {
    if (inputText) setError('');
  }, [inputText]);

  const handleTranslate = async () => {
    if (!inputText.trim() || isTranslating || charOverLimit) return;
    const text = inputText.trim();
    setInputText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setError('');
    setShowLowConfidenceToast(false);
    setIsTranslating(true);

    const optimisticUser: Message = {
      id: TEMP_ID,
      conversation_id: 0,
      role: 'user',
      text,
      direction,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    const MAX_RETRIES = 3;
    let attempt;
    for (attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await apiClient.post('/translate', { text, direction });
        const translatedText = res.data.result;
        const userMessage: Message = { ...optimisticUser, id: Date.now() };
        const assistantMessage: Message = {
          id: Date.now() + 1,
          conversation_id: 0,
          role: 'assistant',
          text: translatedText,
          direction,
          created_at: new Date().toISOString(),
        };
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== TEMP_ID),
          userMessage,
          assistantMessage,
        ]);
        const quality = getQualityScore(text, translatedText, direction);
        if (quality.pct < 30) {
          setShowLowConfidenceToast(true);
          setTimeout(() => setShowLowConfidenceToast(false), 5000);
        }
        setIsTranslating(false);
        return;
      } catch (err: any) {
        const isNetwork = !err.response;
        const isBusy = err.response?.status === 503 || err.response?.status === 502;
        if ((isNetwork || isBusy) && attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        setMessages((prev) => prev.filter((m) => m.id !== TEMP_ID));
        setInputText(text);
        setError(
            err.response?.data?.detail ||
            err.response?.data?.message ||
            (isNetwork ? 'Backend is starting up — please try again.' : 'Translation failed.')
        );
        break;
      }
    }
    setIsTranslating(false);
  };

  const handleCopy = async (text: string, msgId: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleThumbsUp = async (assistantMsg: Message, sourceText: string) => {
    if (thumbsUpId === assistantMsg.id) return;
    setThumbsUpSubmitting(assistantMsg.id);
    try {
      await apiClient.post('/feedback/', {
        input_text: sourceText,
        output_text: assistantMsg.text,
        user_correction: 'Correct translation',
        issue_category: 'positive',
      });
      setThumbsUpId(assistantMsg.id);
    } catch {}
    setThumbsUpSubmitting(null);
  };

  const handleReport = (msgId: number, sourceText: string, outputText: string) => {
    setFeedbackMsgId(msgId);
    setFeedbackSourceText(sourceText);
    setFeedbackOutputText(outputText);
    setIsFeedbackModalOpen(true);
  };

  const isSendDisabled = isTranslating || !inputText.trim() || charOverLimit;

  const messagePairs: { userMsg: Message; assistantMsg: Message | null }[] = [];
  for (let i = 0; i < messages.length; i++) {
    if (messages[i].role === 'user') {
      messagePairs.push({
        userMsg: messages[i],
        assistantMsg: messages[i + 1]?.role === 'assistant' ? messages[i + 1] : null,
      });
      if (messages[i + 1]?.role === 'assistant') i++;
    }
  }

  return (
      <div className="flex h-[calc(100vh-64px)] bg-[#f9f9f8] text-gray-900 font-sans overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 relative">

          {/* ── Translation Control Bar ── */}
          <div className="h-12 bg-white sticky top-0 z-20 flex items-center px-4 md:px-6 border-b border-gray-100 shadow-sm">
            <div className="flex items-center gap-2">
               <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Mode:</span>
               <button
                  onClick={() => setDirection(direction === 'bal' ? 'en' : 'bal')}
                  className="flex items-center gap-2 px-3 py-1 rounded-full border border-slate-200 bg-white
                         hover:border-teal-300 hover:bg-teal-50 transition-all text-[12px] font-semibold text-slate-700"
              >
              <span className={direction === 'bal' ? 'text-slate-400' : 'text-teal-600'}>
                {direction === 'bal' ? 'EN' : 'BAL'}
              </span>
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
                <span className={direction === 'bal' ? 'text-teal-600' : 'text-slate-400'}>
                {direction === 'bal' ? 'BAL' : 'EN'}
              </span>
              </button>
            </div>
            
            <div className="ml-auto flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-md bg-teal-50 border border-teal-100">
                <div className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                <span className="text-[10px] font-bold text-teal-700 uppercase tracking-tighter">v3.0 Live</span>
              </div>
            </div>
          </div>

          {/* ── Scroll area ── */}
          <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto"
              style={{ scrollbarWidth: 'thin', scrollbarColor: '#d1d5db #f9f9f8' }}
          >
            <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 pb-52 space-y-8">

              {showWelcome && (
                  <motion.div
                      variants={fadeUp}
                      initial="hidden"
                      animate="visible"
                      custom={0}
                      className="flex flex-col items-center justify-center pt-12 pb-4 text-center"
                  >
                    <div className="w-16 h-16 rounded-3xl bg-teal-600 flex items-center justify-center mb-6 shadow-xl shadow-teal-100">
                      <Logo size="md" showWordmark={false} />
                    </div>

                    <motion.h1
                        variants={fadeUp}
                        initial="hidden"
                        animate="visible"
                        custom={1}
                        className="text-[28px] md:text-[34px] font-extrabold tracking-tight mb-3 text-slate-900"
                    >
                      Translate to <span className="text-teal-600">Balóchi</span>
                    </motion.h1>

                    <motion.p
                        variants={fadeUp}
                        initial="hidden"
                        animate="visible"
                        custom={2}
                        className="text-[15px] text-slate-500 max-w-md leading-relaxed"
                    >
                      {direction === 'bal'
                          ? 'Empowering the Balochi language through AI. Type in English to receive a translation in Latin script.'
                          : 'Translate Balochi Latin script back into English with our neural translation model.'}
                    </motion.p>
                  </motion.div>
              )}

              {/* ── Message pairs ── */}
              <AnimatePresence initial={false}>
                {messagePairs.map(({ userMsg, assistantMsg }) => {
                  const quality = assistantMsg
                      ? getQualityScore(userMsg.text, assistantMsg.text, direction)
                      : null;

                  return (
                      <motion.div
                          key={userMsg.id}
                          layout
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ type: 'spring', damping: 28, stiffness: 220 }}
                          className="space-y-4"
                      >
                        {/* User Message */}
                        <div className="flex justify-end">
                          <div className="max-w-[85%] sm:max-w-[70%]">
                            <div className="bg-slate-800 text-white rounded-2xl rounded-tr-none px-5 py-3.5 shadow-sm">
                              <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{userMsg.text}</p>
                            </div>
                            <p className="text-[10px] font-bold text-slate-400 mt-1.5 text-right pr-1 uppercase tracking-widest">
                              {userMsg.direction === 'bal' ? 'English Source' : 'Balochi Source'}
                            </p>
                          </div>
                        </div>

                        {/* Assistant Message */}
                        {assistantMsg ? (
                            <div className="flex justify-start gap-3">
                              <div className="w-8 h-8 rounded-xl bg-teal-600 flex items-center justify-center flex-shrink-0 mt-1 shadow-md shadow-teal-100">
                                <Logo size="sm" showWordmark={false} />
                              </div>
                              <div className="max-w-[85%] sm:max-w-[75%] min-w-0">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span className="text-[12px] font-bold text-slate-700 uppercase tracking-tight">BAIR AI</span>
                                  {quality && quality.label !== 'N/A' && quality.label !== 'Unavailable' && (
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter ${quality.bg} ${quality.color}`}>
                                {quality.label} confidence
                              </span>
                                  )}
                                </div>
                                <div className="bg-white rounded-2xl rounded-tl-none border border-slate-100 shadow-sm overflow-hidden">
                                  <div className="px-5 py-4">
                                    <p className="text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap">
                                      {assistantMsg.text}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1 px-3 py-2 border-t border-slate-50 bg-slate-50/50">
                                    <button
                                        onClick={() => handleCopy(assistantMsg.text, assistantMsg.id)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all
                                  ${copiedId === assistantMsg.id ? 'text-emerald-600 bg-emerald-50' : 'text-slate-500 hover:text-teal-600 hover:bg-white'}`}
                                    >
                                      {copiedId === assistantMsg.id ? (
                                          <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Copied</>
                                      ) : (
                                          <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>Copy</>
                                      )}
                                    </button>
                                    <button
                                        onClick={() => handleThumbsUp(assistantMsg, userMsg.text)}
                                        disabled={!!thumbsUpSubmitting}
                                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all
                                  ${thumbsUpId === assistantMsg.id ? 'text-emerald-600 bg-emerald-50' : 'text-slate-500 hover:text-emerald-600 hover:bg-white'}`}
                                    >
                                      {thumbsUpSubmitting === assistantMsg.id ? (
                                          <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                                      ) : (
                                          <svg className="w-3.5 h-3.5" fill={thumbsUpId === assistantMsg.id ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
                                      )}
                                      Good
                                    </button>
                                    <button
                                        onClick={() => handleReport(assistantMsg.id, userMsg.text, assistantMsg.text)}
                                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-slate-500 hover:text-red-600 hover:bg-white transition-all"
                                    >
                                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" /></svg>
                                      Report
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                        ) : (
                            <div className="flex justify-start gap-3">
                              <div className="w-8 h-8 rounded-xl bg-teal-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-teal-100">
                                <Logo size="sm" showWordmark={false} />
                              </div>
                              <div className="bg-white rounded-2xl rounded-tl-none border border-slate-100 shadow-sm px-5 py-4">
                                <div className="flex items-center gap-1.5">
                                  {[0, 1, 2].map((i) => (
                                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                                  ))}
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

          {/* ── Scroll to top button ── */}
          <AnimatePresence>
            {showScrollTop && (
                <motion.button
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    onClick={scrollToTop}
                    className="fixed bottom-40 left-1/2 -translate-x-1/2 z-30 p-2.5 rounded-full
                         bg-white border border-slate-200 text-slate-600 shadow-lg hover:text-teal-600 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                  </svg>
                </motion.button>
            )}
          </AnimatePresence>

          {/* ── Fixed input bar ── */}
          <div className="absolute bottom-0 left-0 right-0 z-20">
            <div className="h-12 bg-gradient-to-t from-[#f9f9f8] to-transparent pointer-events-none" />

            <div className="bg-[#f9f9f8] px-4 md:px-6 pb-6">
              <div className="max-w-3xl mx-auto">

                <AnimatePresence>
                  {showWelcome && (
                      <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          transition={{ duration: 0.2 }}
                          className="flex flex-wrap gap-2 justify-center mb-5"
                      >
                        {EXAMPLE_CHIPS[direction].map((chip, i) => (
                            <button
                                key={i}
                                onClick={() => setInputText(chip)}
                                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-[13px]
                                   text-slate-600 font-medium hover:border-teal-400 hover:text-teal-700 hover:bg-teal-50/50
                                   transition-all duration-150 shadow-sm"
                            >
                              {chip}
                            </button>
                        ))}
                      </motion.div>
                  )}
                </AnimatePresence>

                <div className={`relative bg-white rounded-2xl border transition-all duration-200 shadow-sm overflow-hidden
                              ${charOverLimit
                    ? 'border-red-300 ring-2 ring-red-50'
                    : inputText.trim()
                        ? 'border-teal-400 shadow-teal-100/40 ring-2 ring-teal-50'
                        : 'border-slate-200 hover:border-slate-300 shadow-sm'}`}>
                <textarea
                    ref={textareaRef}
                    rows={1}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleTranslate(); }
                    }}
                    placeholder={direction === 'bal' ? 'Type something in English…' : 'Type something in Balochi…'}
                    className="w-full resize-none bg-transparent text-[16px] text-slate-800 placeholder-slate-400
                             px-5 pt-4 pb-2 focus:outline-none leading-relaxed"
                    style={{ minHeight: '60px', maxHeight: '180px' }}
                />
                  <div className="flex items-center justify-between px-4 pb-3">
                    <div className="flex items-center gap-3">
                        <span className={`text-[11px] tabular-nums font-bold transition-colors
                          ${charOverLimit ? 'text-red-500' : charPct > 80 ? 'text-amber-500' : 'text-slate-400'}`}>
                          {charCount > 0 ? `${charCount} / ${MAX_CHARS}` : ''}
                        </span>
                        {inputText && (
                            <button
                                onClick={() => setInputText('')}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                aria-label="Clear"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                        )}
                    </div>

                    <button
                        onClick={handleTranslate}
                        disabled={isSendDisabled}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 text-white
                                 text-[14px] font-bold hover:bg-teal-700 active:scale-95
                                 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-teal-100"
                    >
                      {isTranslating ? (
                          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                          </svg>
                      ) : (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                      )}
                      <span>
                      {isTranslating ? 'Translating…' : 'Translate'}
                    </span>
                    </button>
                  </div>
                </div>

                {/* Errors */}
                {(charOverLimit || (error && !charOverLimit)) && (
                    <div className="mt-3 flex items-start gap-2 px-4 py-3 bg-red-50 rounded-xl border border-red-100">
                      <svg className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <p className="text-[13px] text-red-700 font-medium">
                        {charOverLimit ? `Character limit exceeded by ${charCount - MAX_CHARS}` : error}
                      </p>
                    </div>
                )}
                
                <p className="text-center text-[10px] text-slate-400 font-medium mt-4">
                  BAIR Translator v3.0 Preview. Models can occasionally produce inaccurate results.
                </p>

              </div>
            </div>
          </div>

        </div>

        {/* ── Low-confidence toast ── */}
        <AnimatePresence>
          {showLowConfidenceToast && (
              <motion.div
                  initial={{ opacity: 0, y: 40, x: '-50%' }}
                  animate={{ opacity: 1, y: 0, x: '-50%' }}
                  exit={{ opacity: 0, y: 40, x: '-50%' }}
                  className="fixed bottom-44 left-1/2 z-[100] flex items-start gap-3 px-4 py-3 rounded-xl
                       bg-white border border-amber-200 shadow-xl min-w-[320px] max-w-[90vw]"
              >
                <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-slate-800">Low confidence</p>
                  <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">This translation might be inaccurate. Please use with caution.</p>
                </div>
                <button
                    onClick={() => setShowLowConfidenceToast(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors flex-shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </motion.div>
          )}
        </AnimatePresence>

        <FeedbackModal
            isOpen={isFeedbackModalOpen}
            onClose={() => setIsFeedbackModalOpen(false)}
            translationId={feedbackMsgId}
            originalText={feedbackSourceText}
            outputText={feedbackOutputText}
        />
      </div>
  );
};

export default ChatPage;