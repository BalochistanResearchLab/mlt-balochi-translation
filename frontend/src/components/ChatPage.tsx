import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';
import ConversationSidebar from './ConversationSidebar';
import FeedbackModal from './FeedbackModal';

const MAX_CHARS = 500;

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
    return { label: 'Unavailable', color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-100', pct: 0 };
  }
  const srcLen = source.trim().length;
  const tgtLen = translation.trim().length;
  if (srcLen === 0) return { label: 'N/A', color: 'text-gray-400', bg: 'bg-gray-50', border: 'border-gray-100', pct: 0 };
  const ratio = tgtLen / srcLen;
  const wSrc = source.trim().split(/\s+/).length;
  const wTgt = translation.trim().split(/\s+/).length;
  const wRatio = wTgt / wSrc;
  let score = 100;
  if (ratio < 0.3 || ratio > 4) score -= 40; else if (ratio < 0.5 || ratio > 3) score -= 20;
  if (wRatio < 0.3 || wRatio > 4) score -= 30; else if (wRatio < 0.5 || wRatio > 3) score -= 15;
  if (wTgt < 1) score = 10;
  score = Math.max(10, Math.min(100, score));
  if (score >= 80) return { label: 'High', color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', pct: score };
  if (score >= 50) return { label: 'Medium', color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100', pct: score };
  return { label: 'Low', color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100', pct: score };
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
  const [sourceLang, setSourceLang] = useState<'en' | 'bal'>('en');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sidebarRefreshKey, setSidebarRefreshKey] = useState(0);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [thumbsUpId, setThumbsUpId] = useState<number | null>(null);
  const [thumbsUpSubmitting, setThumbsUpSubmitting] = useState<number | null>(null);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackMsgId, setFeedbackMsgId] = useState<number | null>(null);
  const [feedbackSourceText, setFeedbackSourceText] = useState('');
  const [feedbackOutputText, setFeedbackOutputText] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const charCount = inputText.length;
  const charPct = Math.min((charCount / MAX_CHARS) * 100, 100);
  const charOverLimit = charCount > MAX_CHARS;

  const direction = sourceLang === 'en' ? 'bal' : 'en';
  const targetLang = sourceLang === 'en' ? 'Balochi (Latin)' : 'English';
  const sourceLangLabel = sourceLang === 'en' ? 'English' : 'Balochi (Latin)';

  // Load messages when conversationId changes
  useEffect(() => {
    if (!conversationId) { setMessages([]); return; }
    setIsLoadingMessages(true);
    setMessages([]);
    apiClient.get(`/conversations/${conversationId}/messages`)
      .then((res) => setMessages(res.data))
      .catch(() => setError('Failed to load conversation. It may have been deleted.'))
      .finally(() => setIsLoadingMessages(false));
  }, [conversationId]);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-grow textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const h = Math.min(textareaRef.current.scrollHeight, 180);
      textareaRef.current.style.height = h + 'px';
      textareaRef.current.style.overflowY = h >= 180 ? 'auto' : 'hidden';
    }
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
    setIsTranslating(true);

    // If no conversation, create one first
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

    // Optimistic user bubble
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
        const res = await apiClient.post(`/conversations/${convId}/translate`, {
          text,
          direction,
        });
        const { user_message, assistant_message, title_updated } = res.data;

        setMessages((prev) => [
          ...prev.filter((m) => m.id !== TEMP_ID),
          user_message,
          assistant_message,
        ]);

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

  const handleCopy = async (text: string, id: number) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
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

  const swapLanguage = () => setSourceLang((l) => (l === 'en' ? 'bal' : 'en'));

  // Pair-up messages for rendering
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
    <div className="flex h-screen bg-[#F7F8FC] font-sans overflow-hidden">
      <ConversationSidebar
        activeId={conversationId}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        refreshKey={sidebarRefreshKey}
        onNewChat={handleNewChat}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header bar */}
        <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm
                           sticky top-0 z-20 flex items-center justify-between px-4 md:px-6 py-3 flex-shrink-0">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="hidden md:flex items-center gap-2 text-sm text-gray-400 font-medium">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Balóchi-Látini AI · English ↔ Balochi (Latin)
          </div>
          <div className="flex md:hidden items-center gap-1.5 text-sm font-semibold text-gray-700">
            <span className="font-bold text-blue-500">ب</span> Balóchi-Látini AI
          </div>

          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold
                       bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-all duration-150"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </header>

        {/* Disclaimer banner */}
        <div className="bg-amber-50 border-b border-amber-100 px-4 py-2.5 flex items-start gap-2.5 flex-shrink-0">
          <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-[12px] text-amber-700 leading-relaxed">
            <strong>Experimental model — Public Preview.</strong> Translations may have errors.
            Use <strong>👍 Good</strong> or <strong>Report Mistake</strong> to help us improve.
          </p>
        </div>

        {/* Chat area */}
        <div
          className="flex-1 overflow-y-auto px-4 md:px-8 py-6 pb-52"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#e5e7eb transparent' }}
        >
          <div className="max-w-2xl mx-auto space-y-6">

            {/* Empty / welcome state */}
            {!conversationId && messages.length === 0 && (
              <div className="flex flex-col items-center justify-center pt-16 pb-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400
                                flex items-center justify-center mb-5 shadow-lg shadow-blue-200">
                  <span className="text-white text-2xl font-black" style={{ fontFamily: 'serif' }}>ب</span>
                </div>
                <h3 className="text-[17px] font-bold text-gray-800 mb-2">How can I translate for you?</h3>
                <p className="text-sm text-gray-400 max-w-xs leading-relaxed">
                  Type in the input below. Toggle the language direction and press Enter.
                </p>
                <div className="flex flex-wrap justify-center gap-3 mt-6">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm text-sm text-gray-600">
                    <span>🇬🇧</span> English
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span className="font-bold text-blue-500">ب</span> Balochi (Latin)
                  </div>
                  <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 shadow-sm text-sm text-gray-600">
                    <span className="font-bold text-blue-500">ب</span> Balochi (Latin)
                    <svg className="w-3.5 h-3.5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                    <span>🇬🇧</span> English
                  </div>
                </div>
              </div>
            )}

            {/* Loading state */}
            {isLoadingMessages && (
              <div className="flex justify-center py-12">
                <div className="flex items-center gap-2.5 text-gray-400 text-sm">
                  <svg className="w-5 h-5 animate-spin text-blue-400" fill="none" viewBox="0 0 24 24">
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
                  : { pct: 0, label: '', color: '', bg: '', border: '' };

                return (
                  <motion.div
                    key={userMsg.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    {/* User bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-[80%] md:max-w-[72%]">
                        <div className="bg-gradient-to-br from-blue-600 to-blue-500 text-white
                                        rounded-2xl rounded-br-md px-4 py-3 shadow-md shadow-blue-200/60">
                          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-60 mb-1">
                            {userMsg.direction === 'bal' ? '🇬🇧 English' : '🌐 Balochi (Latin)'}
                          </p>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{userMsg.text}</p>
                          <p className="text-[10px] opacity-50 mt-1.5 text-right">
                            {userMsg.text.length} chars
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Assistant bubble */}
                    {assistantMsg ? (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] md:max-w-[72%]">
                          {/* Avatar row */}
                          <div className="flex items-center gap-2 mb-1.5 ml-1">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400
                                            flex items-center justify-center shadow-sm flex-shrink-0">
                              <span className="text-white text-[11px] font-black" style={{ fontFamily: 'serif' }}>ب</span>
                            </div>
                            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Balóchi-Látini AI</span>
                            {quality.pct > 0 && (
                              <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${quality.color} ${quality.bg} ${quality.border}`}>
                                <svg className="w-3 h-3" viewBox="0 0 12 12">
                                  <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" />
                                  <circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" strokeWidth="2"
                                    strokeDasharray={`${(quality.pct / 100) * 28.27} 28.27`}
                                    strokeLinecap="round" transform="rotate(-90 6 6)" />
                                </svg>
                                {quality.label} confidence
                              </div>
                            )}
                          </div>

                          <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-300 mb-1">
                              {assistantMsg.direction === 'bal' ? '🌐 Balochi (Latin)' : '🇬🇧 English'}
                            </p>
                            <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">
                              {assistantMsg.text}
                            </p>
                            <p className="text-[10px] text-gray-300 mt-1.5">{assistantMsg.text.length} chars</p>

                            {/* Action row */}
                            <div className="flex items-center gap-1 mt-2.5 pt-2.5 border-t border-gray-50 flex-wrap">
                              {/* Copy */}
                              <button
                                onClick={() => handleCopy(assistantMsg.text, assistantMsg.id)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                            transition-all duration-150 border
                                            ${copiedId === assistantMsg.id
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                    : 'text-gray-400 hover:text-gray-700 hover:bg-gray-50 border-transparent'}`}
                              >
                                {copiedId === assistantMsg.id ? (
                                  <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Copied!</>
                                ) : (
                                  <><svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>Copy</>
                                )}
                              </button>

                              <div className="w-px h-4 bg-gray-100 mx-0.5" />

                              {/* Thumbs Up */}
                              <button
                                onClick={() => handleThumbsUp(assistantMsg, userMsg.text)}
                                disabled={thumbsUpSubmitting === assistantMsg.id}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                            transition-all duration-150 border
                                            ${thumbsUpId === assistantMsg.id
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                    : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 border-transparent hover:border-emerald-100'
                                  } disabled:opacity-50`}
                              >
                                {thumbsUpSubmitting === assistantMsg.id ? (
                                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill={thumbsUpId === assistantMsg.id ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                                  </svg>
                                )}
                                {thumbsUpId === assistantMsg.id ? 'Helpful!' : 'Good'}
                              </button>

                              {/* Report */}
                              <button
                                onClick={() => handleReport(assistantMsg.id, userMsg.text, assistantMsg.text)}
                                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                                           text-gray-400 hover:text-red-500 hover:bg-red-50 border border-transparent
                                           hover:border-red-100 transition-all duration-150"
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
                      /* Translating loading bubble */
                      <div className="flex justify-start">
                        <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
                          <div className="flex items-center gap-2.5">
                            <div className="flex gap-1">
                              {[0, 1, 2].map((i) => (
                                <div key={i} className="w-2 h-2 rounded-full bg-blue-400 animate-bounce"
                                  style={{ animationDelay: `${i * 0.15}s` }} />
                              ))}
                            </div>
                            <span className="text-xs text-gray-400 font-medium">Translating…</span>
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

        {/* ── Input bar ── */}
        <div className="fixed bottom-0 left-0 right-0 md:left-72 bg-[#F7F8FC]/95 backdrop-blur-md
                        border-t border-gray-100 px-4 md:px-8 py-4 z-20">
          <div className="max-w-2xl mx-auto">

            {/* Language toggle row */}
            <div className="flex items-center justify-between mb-2 px-0.5">
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-1 py-1 shadow-sm">
                <button
                  onClick={() => setSourceLang('en')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-150
                              ${sourceLang === 'en' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  🇬🇧 English
                </button>
                <button
                  onClick={swapLanguage}
                  className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                  title="Swap languages"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </button>
                <button
                  onClick={() => setSourceLang('bal')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-150
                              ${sourceLang === 'bal' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <span className="font-bold">ب</span> Balochi
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                <svg className="w-3 h-3 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                {targetLang}
                {charCount > 0 && (
                  <span className={`ml-2 tabular-nums ${charOverLimit ? 'text-red-500' : charPct > 80 ? 'text-amber-500' : 'text-gray-400'}`}>
                    {charCount}/{MAX_CHARS}
                  </span>
                )}
              </div>
            </div>

            {/* Textarea + send */}
            <div className={`relative flex items-end bg-white rounded-2xl shadow-lg border transition-all duration-200
                            ${charOverLimit ? 'border-red-300 shadow-red-100' : inputText.trim() ? 'border-blue-300 shadow-blue-100' : 'border-gray-200'}`}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleTranslate(); }
                }}
                placeholder={`Type in ${sourceLangLabel} — press Enter to translate`}
                className="flex-1 resize-none bg-transparent text-[15px] text-gray-900
                           placeholder-gray-300 px-4 py-4 pr-32 focus:outline-none leading-relaxed"
                style={{ minHeight: '56px', maxHeight: '180px' }}
              />
              <div className="absolute right-3 bottom-2.5 flex items-center gap-1.5">
                {inputText && (
                  <button
                    onClick={() => setInputText('')}
                    className="p-1.5 rounded-lg text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={handleTranslate}
                  disabled={isTranslating || !inputText.trim() || charOverLimit}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl
                             bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-semibold
                             shadow-md shadow-blue-200 hover:from-blue-500 hover:to-blue-400
                             transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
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
                  <span className="hidden sm:inline">{isTranslating ? 'Translating' : 'Translate'}</span>
                </button>
              </div>
            </div>

            {charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-xl">
                <svg className="w-4 h-4 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-500 font-medium">{charCount - MAX_CHARS} characters over the {MAX_CHARS}-character limit</p>
              </div>
            )}

            {error && !charOverLimit && (
              <div className="mt-2 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-xl">
                <svg className="w-4 h-4 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-xs text-red-500 font-medium">{error}</p>
              </div>
            )}

            <p className="text-center text-[10px] text-gray-300 mt-2">
              Shift+Enter for new line · Enter to translate · Chats saved to database
            </p>
          </div>
        </div>
      </div>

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
