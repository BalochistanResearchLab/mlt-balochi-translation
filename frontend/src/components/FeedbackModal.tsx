import React, { useState } from 'react';
import apiClient from '../api/axios';
import { useTranslationStore } from '../store/translationStore'; // Import useTranslationStore for AI translation

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  translationId: number | null;
  originalText: string;
  onFeedbackSubmitted: () => void;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, translationId, originalText, onFeedbackSubmitted }) => {
  const { translationHistory } = useTranslationStore();
  const [correctedText, setCorrectedText] = useState('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen) return null;

  // Find the AI translation corresponding to the reported originalText
  const aiTranslation = translationHistory.find(entry => entry.id === translationId)?.translatedText || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!translationId) {
      setError('Translation ID is missing.');
      return;
    }
    if (!correctedText.trim()) {
      setError('Please provide a corrected translation.');
      return;
    }

    try {
      // Note: The backend /feedback endpoint still requires authentication.
      // This will likely fail if the user is not logged in.
      await apiClient.post('/feedback/', {
        translation_id: translationId,
        original_text: originalText,
        corrected_text: correctedText,
        comment: comment, // Include optional comment
      });
      setSuccess('Thank you. Your correction has been saved for future model improvement.');
      setCorrectedText('');
      setComment('');
      onFeedbackSubmitted();
      setTimeout(onClose, 3000); // Give user time to read success message
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to submit feedback. You might need to log in.');
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex justify-center items-center z-50 p-4">
      <div className="bg-surface p-6 rounded-2xl shadow-2xl w-full max-w-md border border-gray-200">
        <h2 className="text-2xl font-bold text-text-primary mb-4">Report a Mistake</h2>
        {error && <p className="text-red-500 text-center mb-4 text-sm">{error}</p>}
        {success && <p className="text-green-600 text-center mb-4 text-sm">{success}</p>}
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-text-secondary text-sm font-medium mb-2">
              Original Text
            </label>
            <textarea
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-text-primary resize-none"
              rows={2}
              value={originalText}
              readOnly
            />
          </div>
          <div className="mb-4">
            <label className="block text-text-secondary text-sm font-medium mb-2">
              AI Translation
            </label>
            <textarea
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-text-primary resize-none"
              rows={2}
              value={aiTranslation}
              readOnly
            />
          </div>
          <div className="mb-4">
            <label htmlFor="correctedText" className="block text-text-secondary text-sm font-medium mb-2">
              Your Corrected Translation <span className="text-red-500">*</span>
            </label>
            <textarea
              id="correctedText"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-text-primary resize-none"
              rows={3}
              value={correctedText}
              onChange={(e) => setCorrectedText(e.target.value)}
              placeholder="Enter your suggested correction here..."
              required
            />
          </div>
          <div className="mb-6">
            <label htmlFor="comment" className="block text-text-secondary text-sm font-medium mb-2">
              Optional Comment
            </label>
            <textarea
              id="comment"
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary text-text-primary resize-none"
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Any additional notes about the correction..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-gray-200 text-text-secondary rounded-xl hover:bg-gray-300 transition-colors duration-200 shadow-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-primary text-white rounded-xl hover:bg-secondary transition-colors duration-200 shadow-md"
            >
              Submit Feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FeedbackModal;