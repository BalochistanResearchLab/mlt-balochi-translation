import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  source?: 'corpus' | 'gemini';
}

const SUGGESTIONS = [
  { en: 'Hello, how are you?' },
  { en: 'What is your name?' },
  { en: 'Tell me about Balochistan' },
  { en: 'Write a short poem'},
];

const isUrdu = (text: string) => {
  const urduRange = /[\u0600-\u06FF]/;
  return urduRange.test(text);
};

const BalochiChatPage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'BAIR AI — Balochi Language Assistant';
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async (text?: string) => {
    const message = (text || input).trim();
    if (!message || loading) return;

    setInput('');
    setError('');
    setLoading(true);

    const userMsg: ChatMessage = { role: 'user', text: message };
    setMessages(prev => [...prev, userMsg]);

    try {
      const res = await apiClient.post('/api/bair-chat', {
        message,
        history: messages.slice(-6).map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          text: m.text
        }))
      });

      if (res.data.status === 'success' && res.data.response) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          text: res.data.response,
          source: res.data.source || 'gemini'
        }]);
      } else {
        setError(res.data.message || 'Could not get response.');
        setMessages(prev => prev.slice(0, -1));
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Network error';
      setError(msg);
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-teal-50/30 flex flex-col pt-16 font-sans">
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-6 flex flex-col">
        <div className="text-center mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">BAIR AI</h1>
          <p className="text-sm text-slate-500 mt-2 font-medium">Powered by BAIR</p>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-[300px] max-h-[55vh] p-2">
          {messages.length === 0 && !loading && (
            <div className="text-center py-10">
              <h3 className="text-lg font-bold text-slate-700 mb-2">BAIR AI Chat</h3>
              <p className="text-sm text-slate-500 mb-6">Ask anything — I respond in Balochi.</p>
              <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                {SUGGESTIONS.map(s => (
                  <button key={s.en} onClick={() => handleSend(s.en)}
                    className="flex items-center gap-2 p-3 rounded-xl bg-white border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all text-left text-sm text-slate-700">
                    <span className="font-medium">{s.en}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => {
              const blocks = msg.text.split('\n\n').filter(b => b.trim());
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div 
                    className={`max-w-[85%] rounded-2xl px-5 py-4 ${
                      msg.role === 'user' 
                        ? 'bg-teal-600 text-white rounded-br-none shadow-md shadow-teal-100' 
                        : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none shadow-sm'
                    } message-content`}
                  >
                    {blocks.map((block, idx) => {
                      const urdu = isUrdu(block);
                      return (
                        <div 
                          key={idx}
                          dir={urdu ? 'rtl' : 'ltr'}
                          className={`${urdu ? 'font-urdu text-xl mb-2' : 'text-[15px] mb-1'} leading-relaxed text-justify-custom`}
                          style={{ unicodeBidi: 'plaintext' }}
                        >
                          {block}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-none px-5 py-4 shadow-sm">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {error && <div className="mb-3 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600 text-center font-medium">{error}</div>}

        <div className="flex gap-2 items-end">
          <textarea 
            value={input} 
            onChange={e => setInput(e.target.value)} 
            onKeyDown={handleKeyDown}
            placeholder="Type your message..." 
            rows={1}
            dir="auto"
            className={`flex-1 resize-none border border-slate-200 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 max-h-32 bg-white shadow-sm transition-all ${
              isUrdu(input) ? 'font-urdu text-lg' : 'text-[15px]'
            }`}
            style={{ 
              minHeight: '56px',
              unicodeBidi: 'plaintext'
            }} 
          />
          <button onClick={() => handleSend()} disabled={!input.trim() || loading}
            className="bg-teal-600 text-white p-4 rounded-2xl hover:bg-teal-700 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 shadow-lg shadow-teal-100">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BalochiChatPage;