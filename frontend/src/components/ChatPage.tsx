import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';
import ConversationSidebar from './ConversationSidebar';
import FeedbackModal from './FeedbackModal';
import Logo from './Logo';

const MAX_CHARS = 500;
const BALOCHI_INPUT_ENABLED = false;

interface Message {
  id: number;
  conversation_id: number;
  role: 'user' | 'assistant';
  text: string;
  direction: string | null;
  created_at: string;
}

function getQualityScore(source: string, translation: string) {
  if (!translation || translation.startsWith('[Model not loaded]')) {
    return { label: 'Unavailable', color: 'text-gray-400', bg: 'bg-gray-50', pct: 0 };
  }
  const src = source.trim();
  const tgt = translation.trim();
  if (src.length === 0) return { label: 'N/A', color: 'text-gray-400', bg: 'bg-gray-50', pct: 0 };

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

  const hasBalochiPatterns = /[áíú]|ant\b|ag\b|án\b|ay\b|e\b/i.test(tgt);
  if (!hasBalochiPatterns && tgtWords > 3) score -= 15;

  if (tgtWords < 1) score = 10;

  score = Math.max(10, Math.min(100, score));
  if (score >= 80) return { label: 'High confidence', color: 'text-emerald-600', bg: 'bg-emerald-50', pct: score };
  if (score >= 50) return { label: 'Medium confidence', color: 'text-amber-600', bg: 'bg-amber-50', pct: score };
  return { label: 'Low confidence', color: 'text-red-600', bg: 'bg-red-50', pct: score };
}

const TEMP_ID = -1;

const ChatPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const conversationId = id ? parseInt(id) : null;
  const navigate = useNavigate();

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [thumbsUpId, setThumbsUpId] = useState<number | null>(null);
  const [thumbsUpSubmitting, setThumbsUpSubmitting] = useState<number | null>(null);
  const [showLowConfidenceToast, setShowLowConfidenceToast] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackMsgId, setFeedbackMsgId] = useState<number | null>(null);
  const [feedbackSourceText, setFeedbackSourceText] = useState('');
  const [feedbackOutputText, setFeedbackOutputText] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const charCount = inputText.length;
  const charPct = Math.min((charCount / MAX_CHARS) * 100, 100);
  const charOverLimit = charCount > MAX_CHARS;
  const direction = 'bal';

  useEffect(() => {
    if (!conversationId || !localStorage.getItem('token')) { setMessages([]); return; }
    setIsLoadingMessages(true);
    setMessages([]);
    apiClient.get(`/conversations/${conversationId}/messages`)
      .then((res) => setMessages(res.data))
      .catch(() => setError('Failed to load conversation. It may have been deleted.'))
      .finally(() => setIsLoadingMessages(false));
  }, [conversationId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    setShowScrollTop(top > 400);
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const h = Math.min(textareaRef.current.scrollHeight, 180);
      textareaRef.current.style.height = h + 'px';
      textareaRef.current.style.overflowY = h >= 180 ? 'auto' : 'hidden';
    }
  }, [inputText]);

  useEffect(() => {
    if (inputText) setError('');
  }, [inputText]);

  const handleNewChat = useCallback(async () => {
    try {
      const res = await apiClient.post('/conversations/');
      setSidebarRefreshKey((k) => k + 1);
      navigate(`/chat/${res.data.id}`);
    } catch {
      setError('Failed to create new chat.');
    }
  }, [navigate]);

  const handleTranslate = async () => {
    if (!inputText.trim() || isTranslating || charOverLimit) return;

    const text = inputText.trim();
    setInputText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setError('');
    setShowLowConfidenceToast(false);
    setIsTranslating(true);

    let convId = conversationId;
    if (!convId) {
      try {
        const res = await apiClient.post('/conversations/');
        convId = res.data.id;
        setSidebarRefreshKey((k) => k + 1);
        navigate(`/chat/${convId}`, { replace: true });
      } catch {
        setError('Failed to create conversation.');
        setInputText(text);
        setIsTranslating(false);
        return;
      }
    }

    const optimisticUser: Message = {
      id: TEMP_ID,
      conversation_id: convId,
      role: 'user',
      text,
      direction,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);

    const MAX_RETRIES = 3;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await apiClient.post(`/conversations/${convId}/translate`, { text, direction });
        const { user_message, assistant_message, title_updated } = res.data;
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== TEMP_ID),
          user_message,
          assistant_message,
        ]);

        const quality = getQualityScore(text, assistant_message.text);
        if (quality.pct < 30) {
          setShowLowConfidenceToast(true);
          setTimeout(() => setShowLowConfidenceToast(false), 5000);
        }

        if (title_updated) setSidebarRefreshKey((k) => k + 1);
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
    } catch { }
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
    <div className="flex h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 text-gray-900 font-sans overflow-hidden selection:bg-blue-500/30">
      {/* Decorative Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[10%] left-1/2 -translate-x-1/2 w-[800px] h-[500px]
                        bg-blue-100 rounded-full blur-[120px] opacity-40" />
        <div className="absolute bottom-[10%] right-[10%] w-[400px] h-[300px]
                        bg-cyan-100 rounded-full blur-[100px] opacity-40" />
      </div>

      <ConversationSidebar
        activeId={conversationId}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        refreshKey={sidebarRefreshKey}
        onNewChat={handleNewChat}
      />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">

        {/* Header */}
        <header className="bg-white/80 backdrop-blur-xl sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3 flex-shrink-0">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors"
            aria-label="Open sidebar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="hidden md:flex items-center">
            <Logo size="md" />
          </div>

          <div className="md:hidden absolute left-1/2 -translate-x-1/2">
            <Logo size="sm" showWordmark={true} />
          </div>

          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold
                       bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </header>

        {/* Chat area */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-56"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 #f1f5f9' }}
        >
          <div className="max-w-3xl mx-auto space-y-6">

            {/* Welcome state */}
            {!conversationId && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center pt-16 pb-8 text-center">
                <div className="mb-4">
                  <Logo size="lg" showWordmark={false} />
                </div>
                <h3 className="text-[18px] font-bold text-gray-800 mb-2">Translate English to Balochi</h3>
                <p className="text-sm text-gray-500 max-w-[260px] leading-relaxed">
                  Type anything in English and press Enter — the AI translates it into Balochi (Latin script).
                </p>
                <p className="mt-3 text-[12px] text-amber-600 font-medium">
                  🕐 Balochi → English coming soon
                </p>
              </div>
            )}

            {/* Loading messages */}
            {isLoadingMessages && (
              <div className="flex justify-center py-12">
                <div className="flex items-center gap-2.5 text-gray-500 text-sm">
                  <svg className="w-5 h-5 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Loading conversation…
                </div>
              </div>
            )}

            {/* Message pairs */}
            <AnimatePresence initial={false}>
              {messagePairs.map(({ userMsg, assistantMsg }) => {
                const quality = assistantMsg
                  ? getQualityScore(userMsg.text, assistantMsg.text)
                  : null;

                return (
                  <motion.div
                    key={userMsg.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200, mass: 0.8 }}
                    className="space-y-4"
                  >
                    {/* User bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-[85%] md:max-w-[75%]">
                        <div className="bg-blue-600 text-white rounded-2xl rounded-br-md px-5 py-3 shadow-md">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-medium opacity-80">🇬🇧 English</span>
                          </div>
                          <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{userMsg.text}</p>
                          <p className="text-[10px] opacity-50 mt-2 text-right">{userMsg.text.length} chars</p>
                        </div>
                      </div>
                    </div>

                    {/* Assistant bubble */}
                    {assistantMsg ? (
                      <div className="flex justify-start">
                        <div className="max-w-[85%] md:max-w-[75%] w-full">
                          {/* Header with avatar and badge */}
                          <div className="flex items-center justify-between mb-2 ml-1">
                            <div className="flex items-center gap-2">
                              <Logo size="sm" showWordmark={false} />
                              <span className="text-[12px] font-semibold text-gray-700">Balochi-Latini AI</span>
                            </div>
                            {quality && quality.label !== 'N/A' && quality.label !== 'Unavailable' && (
                              <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${quality.bg} ${quality.color}`}>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
                                </svg>
                                {quality.label}
                              </div>
                            )}
                          </div>

                          {/* Main content card */}
                          <div className="bg-white rounded-2xl rounded-tl-md shadow-md overflow-hidden">
                            <div className="px-5 py-4">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-[11px] font-medium text-gray-500">Balochi (Latin)</span>
                              </div>
                              <p className="text-[15px] leading-relaxed text-gray-800 whitespace-pre-wrap">
                                {assistantMsg.text}
                              </p>
                              <p className="text-[10px] text-gray-400 mt-3">{assistantMsg.text.length} chars</p>
                            </div>

                            {/* Action buttons */}
                            <div className="flex items-center gap-1 px-4 py-2 bg-gray-50/50">
                              <button
                                onClick={() => handleCopy(assistantMsg.text, assistantMsg.id)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
                                          ${copiedId === assistantMsg.id
                                    ? 'text-emerald-600 bg-emerald-50'
                                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'}`}
                              >
                                {copiedId === assistantMsg.id ? (
                                  <>
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>

                              <button
                                onClick={() => handleThumbsUp(assistantMsg, userMsg.text)}
                                disabled={!!thumbsUpSubmitting}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
                                          ${thumbsUpId === assistantMsg.id
                                    ? 'text-emerald-600 bg-emerald-50'
                                    : 'text-gray-600 hover:text-emerald-600 hover:bg-emerald-50'}`}
                              >
                                {thumbsUpSubmitting === assistantMsg.id ? (
                                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                  </svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill={thumbsUpId === assistantMsg.id ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                                  </svg>
                                )}
                                <span>{thumbsUpId === assistantMsg.id ? 'Helpful!' : 'Good'}</span>
                              </button>

                              <button
                                onClick={() => handleReport(assistantMsg.id, userMsg.text, assistantMsg.text)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
                                           text-gray-600 hover:text-red-600 hover:bg-red-50 transition-all duration-150"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                                </svg>
                                <span>Report</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Translating indicator */
                      <div className="flex justify-start">
                        <div className="bg-white rounded-2xl rounded-tl-md px-5 py-4 shadow-md">
                          <div className="flex items-center gap-3">
                            <div className="flex gap-1.5">
                              {[0, 1, 2].map((i) => (
                                <div key={i} className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                                  style={{ animationDelay: `${i * 0.15}s` }} />
                              ))}
                            </div>
                            <span className="text-sm text-gray-600 font-medium">Translating...</span>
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

        {/* Scroll to top - Centered arrow */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              onClick={scrollToTop}
              className="fixed bottom-32 left-1/2 -translate-x-1/2 z-30 p-3 rounded-full 
                         bg-blue-600 text-white shadow-xl hover:bg-blue-500 transition-colors"
              title="Scroll to top"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
              </svg>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Input bar - Clean, no border, no background */}
        <div className="fixed bottom-0 left-0 right-0 md:left-72 px-4 md:px-8 py-4 z-20">
          <div className="max-w-3xl mx-auto">

            {/* Direction + char count row - Centered */}
            <div className="flex items-center justify-center mb-3">
              <div className="flex items-center gap-2 px-4 py-1.5 bg-gray-100/80 backdrop-blur-sm rounded-full">
                <span className="text-[12px] text-gray-700 font-medium">🇬🇧 English</span>
                <svg className="w-3.5 h-3.5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                <span className="text-[12px] text-blue-600 font-semibold">Balochi (Latin)</span>
              </div>
              {charCount > 0 && (
                <span className={`text-[11px] font-medium tabular-nums ml-3 ${charOverLimit ? 'text-red-500' : charPct > 80 ? 'text-amber-500' : 'text-gray-500'}`}>
                  {charCount}/{MAX_CHARS}
                </span>
              )}
            </div>

            {/* Textarea + send button - With border */}
            <div className={`relative flex items-end bg-white rounded-2xl border-2 transition-all duration-200
                            ${charOverLimit ? 'border-red-300 shadow-red-100' : inputText.trim() ? 'border-blue-400 shadow-blue-100' : 'border-gray-200'}`}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleTranslate(); }
                }}
                placeholder="Type in English…"
                className="flex-1 resize-none bg-transparent text-[15px] text-gray-800
                           placeholder-gray-400 px-5 py-4 pr-32 focus:outline-none leading-relaxed"
                style={{ minHeight: '56px', maxHeight: '180px' }}
              />
              <div className="absolute right-3 bottom-2.5 flex items-center gap-1.5">
                {inputText && (
                  <button
                    onClick={() => setInputText('')}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                    aria-label="Clear input"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={handleTranslate}
                  disabled={isSendDisabled}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl
                             bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-semibold
                             shadow-md hover:shadow-lg transition-all duration-200 
                             disabled:opacity-40 disabled:cursor-not-allowed"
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
                  <span className="hidden sm:inline">{isTranslating ? 'Translating…' : 'Translate'}</span>
                </button>
              </div>
            </div>

            {/* Over-limit error */}
            {charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-4 py-2 bg-red-50 rounded-xl">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-600 font-medium">
                  {charCount - MAX_CHARS} characters over the {MAX_CHARS}-character limit
                </p>
              </div>
            )}

            {/* General error */}
            {error && !charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-4 py-2 bg-red-50 rounded-xl">
                <svg className="w-4 h-4 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-600 font-medium">{error}</p>
              </div>
            )}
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
            className="fixed bottom-32 left-1/2 z-[100] px-4 py-3 rounded-xl 
                       bg-amber-500 text-white shadow-2xl flex items-center gap-3 min-w-[320px] max-w-[90vw]"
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
        translationId={feedbackMsgId}
        originalText={feedbackSourceText}
        outputText={feedbackOutputText}
      />
    </div>
  );
};

export default ChatPage;