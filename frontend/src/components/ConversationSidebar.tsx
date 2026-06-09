import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';
import Logo from './Logo';

export interface ConversationSummary {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  preview: string | null;
}

interface Props {
  activeId: number | null;
  isOpen: boolean;
  onClose: () => void;
  refreshKey: number;
  onNewChat: () => void;
}

function groupByDate(conversations: ConversationSummary[]) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const week = new Date(today); week.setDate(week.getDate() - 7);

  const groups: { label: string; items: ConversationSummary[] }[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Previous 7 Days', items: [] },
    { label: 'Older', items: [] },
  ];

  conversations.forEach((c) => {
    const d = new Date(c.updated_at); d.setHours(0, 0, 0, 0);
    if (d >= today) groups[0].items.push(c);
    else if (d >= yesterday) groups[1].items.push(c);
    else if (d >= week) groups[2].items.push(c);
    else groups[3].items.push(c);
  });

  return groups.filter((g) => g.items.length > 0);
}

const ConversationSidebar: React.FC<Props> = ({
  activeId,
  isOpen,
  onClose,
  refreshKey,
  onNewChat,
}) => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchConversations = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/conversations/');
      setConversations(res.data);
    } catch {
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations, refreshKey]);

  const handleSelect = (id: number) => {
    navigate(`/chat/${id}`);
    onClose();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/';
  };

  const startEdit = (e: React.MouseEvent, id: number, title: string) => {
    e.stopPropagation();
    setEditingId(id);
    setEditName(title);
  };

  const saveEdit = async (id: number) => {
    if (!editName.trim()) { setEditingId(null); return; }
    try {
      const res = await apiClient.patch(`/conversations/${id}`, { title: editName.trim() });
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title: res.data.title } : c))
      );
    } catch { }
    setEditingId(null);
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setDeletingId(id);
  };

  const confirmDelete = async (id: number) => {
    try {
      await apiClient.delete(`/conversations/${id}`);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) navigate('/chat');
    } catch { }
    setDeletingId(null);
  };

  const groups = groupByDate(conversations);

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#070B18]">
      {/* Logo + new chat */}
      <div className="px-4 pt-5 pb-3 space-y-3 flex-shrink-0">
        <Logo size="sm" wordmarkLight />
        <button
          onClick={onNewChat}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl
                     bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-semibold
                     shadow-md shadow-blue-200/60 hover:from-blue-500 hover:to-blue-400
                     transition-all duration-200 hover:shadow-blue-300/60"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Chat
        </button>
      </div>

      <div className="h-px bg-white/[0.06] mx-4" />

      {/* Conversation list */}
      <div
        className="flex-1 overflow-y-auto py-2 px-2"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.08) transparent' }}
      >
        {isLoading ? (
          <div className="space-y-2 px-2 mt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-white/[0.03] animate-pulse" />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-3">
              <svg className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-500">No chats yet</p>
            <p className="text-xs text-slate-600 mt-1">Click New Chat to begin</p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-3 py-1.5">
                {group.label}
              </p>
              {group.items.map((conv) => (
                <div key={conv.id} className="relative group">
                  {deletingId === conv.id ? (
                    <div className="mx-1 mb-1 p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                      <p className="text-[12px] text-red-400 font-medium mb-2">Delete this chat?</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => confirmDelete(conv.id)}
                          className="flex-1 py-1.5 rounded-lg bg-red-500 text-white text-[12px] font-semibold
                                     hover:bg-red-600 transition-colors"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setDeletingId(null)}
                          className="flex-1 py-1.5 rounded-lg bg-white/10 text-slate-300 text-[12px] font-semibold
                                     hover:bg-white/15 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleSelect(conv.id)}
                      className={`w-full text-left mx-1 mb-0.5 p-3 rounded-xl transition-all duration-150 pr-16
                                  ${activeId === conv.id
                          ? 'bg-blue-500/10 border border-blue-500/20 text-blue-300'
                          : 'hover:bg-white/[0.03] border border-transparent text-slate-400 hover:border-white/[0.05]'
                        }`}
                    >
                      {editingId === conv.id ? (
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onBlur={() => saveEdit(conv.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit(conv.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full text-sm font-medium bg-white border border-blue-400
                                     rounded-lg px-2 py-0.5 focus:outline-none focus:ring-2 focus:ring-blue-300"
                          autoFocus
                        />
                      ) : (
                        <>
                          <p className={`text-[13px] font-semibold truncate leading-snug ${activeId === conv.id ? 'text-blue-300' : 'text-slate-200'}`}>{conv.title}</p>
                          {conv.preview && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">{conv.preview}</p>
                          )}
                          <p className="text-[10px] text-slate-600 mt-1">
                            {new Date(conv.updated_at).toLocaleDateString(undefined, {
                              month: 'short', day: 'numeric',
                            })}
                            {conv.message_count > 0 && ` · ${conv.message_count / 2 | 0} messages`}
                          </p>
                        </>
                      )}
                    </button>
                  )}

                  {/* Hover actions */}
                  {editingId !== conv.id && deletingId !== conv.id && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5">
                      <button
                        onClick={(e) => startEdit(e, conv.id, conv.title)}
                        className="p-1.5 rounded-lg hover:bg-blue-500/20 text-slate-600 hover:text-blue-400 transition-colors"
                        title="Rename"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => handleDelete(e, conv.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-600 hover:text-red-400 transition-colors"
                        title="Delete"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] flex-shrink-0 space-y-3">
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-medium
                     text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Logout
        </button>
        <p className="text-[10px] text-center text-slate-700">Balóchi-Látini AI</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop always-visible sidebar */}
      <aside className="hidden md:flex flex-col w-72 flex-shrink-0 bg-[#070B18] border-r border-white/[0.06] h-screen sticky top-0 overflow-hidden">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      <div className="md:hidden">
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
        <motion.div
          initial={false}
          animate={{ x: isOpen ? 0 : '-100%' }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="fixed inset-y-0 left-0 w-72 bg-[#070B18] border-r border-white/[0.06] shadow-2xl z-50 flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] md:hidden">
            <span className="text-sm font-bold text-white">Chats</span>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-hidden">
            <SidebarContent />
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default ConversationSidebar;
