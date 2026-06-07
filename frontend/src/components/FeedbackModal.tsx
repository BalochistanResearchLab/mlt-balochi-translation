import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import apiClient from '../api/axios';
import { useTranslationStore } from '../store/translationStore';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  translationId: number | null;
  originalText: string;
  outputText?: string;
  onFeedbackSubmitted?: () => void;
}

const ISSUE_CATEGORIES = [
  { value: 'wrong_translation', label: 'Wrong translation' },
  { value: 'grammar_error',     label: 'Grammar error' },
  { value: 'missing_word',      label: 'Missing word / phrase' },
  { value: 'extra_word',        label: 'Extra word / phrase' },
  { value: 'wrong_direction',   label: 'Wrong language direction' },
  { value: 'other',             label: 'Other' },
] as const;

type IssueCategory = typeof ISSUE_CATEGORIES[number]['value'];

const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  translationId,
  originalText,
  outputText,
  onFeedbackSubmitted,
}) => {
  const { translationHistory } = useTranslationStore();
  const [userCorrection, setUserCorrection] = useState('');
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('wrong_translation');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Use direct outputText prop if provided, otherwise look up from history store
  const aiTranslation =
    outputText ||
    translationHistory.find((e) => e.id === translationId)?.translatedText ||
    '';

  const handleClose = () => {
    setError('');
    setSuccess(false);
    setUserCorrection('');
    setIssueCategory('wrong_translation');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!userCorrection.trim()) {
      setError('Please provide a corrected translation.');
      return;
    }
    setIsSubmitting(true);
    try {
      await apiClient.post('/feedback/', {
        input_text: originalText,
        output_text: aiTranslation,
        user_correction: userCorrection,
        issue_category: issueCategory,
      });
      setSuccess(true);
      onFeedbackSubmitted?.();
      setTimeout(handleClose, 2800);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to submit feedback. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md pointer-events-auto
                            border border-gray-100 overflow-hidden">

              {/* Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
                    <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-[15px] font-bold text-gray-900">Report a mistake</h2>
                    <p className="text-[11px] text-gray-400 mt-0.5">Help improve the translation model</p>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Body */}
              <div className="px-6 py-5">
                {success ? (
                  <div className="flex flex-col items-center py-8 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100
                                    flex items-center justify-center mb-4">
                      <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="text-base font-bold text-gray-900 mb-1">Thank you!</h3>
                    <p className="text-sm text-gray-400 max-w-xs">
                      Your correction has been saved and will help improve future translations.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Read-only translation comparison */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                          Original text
                        </label>
                        <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm text-gray-600 leading-relaxed min-h-[64px]">
                          {originalText || <span className="text-gray-300 italic">Not available</span>}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1.5">
                          AI translation
                        </label>
                        <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-sm text-gray-700 leading-relaxed min-h-[64px]">
                          {aiTranslation || <span className="text-gray-300 italic">Not available</span>}
                        </div>
                      </div>
                    </div>

                    {/* Issue category */}
                    <div>
                      <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                        Issue type
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {ISSUE_CATEGORIES.map((cat) => (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => setIssueCategory(cat.value)}
                            className={`px-3 py-2 rounded-xl text-[12px] font-medium border text-left transition-all duration-150
                              ${issueCategory === cat.value
                                ? 'bg-blue-50 border-blue-300 text-blue-700'
                                : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                              }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Correction */}
                    <div>
                      <label className="block text-[13px] font-semibold text-gray-700 mb-1.5">
                        Your correction <span className="text-red-400">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={userCorrection}
                        onChange={(e) => setUserCorrection(e.target.value)}
                        placeholder="Enter the correct translation…"
                        required
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-900
                                   focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-blue-400
                                   resize-none placeholder-gray-300 transition-shadow"
                      />
                    </div>

                    {/* Error */}
                    {error && (
                      <p className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                        {error}
                      </p>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleClose}
                        className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium
                                   text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting || !userCorrection.trim()}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500
                                   text-white text-sm font-semibold shadow-md shadow-blue-200
                                   hover:from-blue-500 hover:to-blue-400 transition-all duration-200
                                   disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isSubmitting ? 'Submitting…' : 'Submit feedback'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default FeedbackModal;
