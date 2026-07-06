import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OcrResult {
  status: string;
  text: string | null;
  confidence: number | null;
  language: string | null;
  word_count: number | null;
  message?: string;
}

const OcrPage: React.FC = () => {
  const [result, setResult] = useState<OcrResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, JPEG, WebP)');
      return;
    }

    // Validate size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Maximum size is 10MB.');
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);

    // Upload to backend
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        setResult(data);
      } else {
        setError(data.detail || data.message || 'Failed to extract text.');
      }
    } catch (err) {
      setError('Network error. Is the backend running on port 8000?');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) handleFile(file);
        break;
      }
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-slate-50 to-teal-50/30 pt-16"
      onPaste={handlePaste}
    >
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Balochi Latini OCR
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Upload an image of Balochi text — extract it digitally
          </p>
        </div>

        {/* Upload Area */}
        <div
          className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
            dragActive
              ? 'border-teal-500 bg-teal-50'
              : 'border-slate-300 bg-white hover:border-teal-400 hover:bg-teal-50/30'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />

          {loading ? (
            <div className="py-8">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-teal-200 border-t-teal-500 animate-spin" />
              <p className="text-sm text-slate-500 font-medium">Extracting text...</p>
            </div>
          ) : preview ? (
            <div className="py-4">
              <img
                src={preview}
                alt="Preview"
                className="max-h-48 mx-auto rounded-lg shadow-md mb-4"
              />
              <p className="text-xs text-slate-400">Click or drop to replace</p>
            </div>
          ) : (
            <div className="py-8">
              <svg
                className="w-12 h-12 mx-auto mb-4 text-slate-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                />
              </svg>
              <p className="text-sm font-semibold text-slate-600 mb-1">
                Drop image here, click to upload, or paste (Ctrl+V)
              </p>
              <p className="text-xs text-slate-400">
                PNG, JPG, JPEG, WebP — Max 10MB
              </p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 text-center"
          >
            {error}
          </motion.div>
        )}

        {/* Results */}
        <AnimatePresence>
          {result && result.text && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mt-6"
            >
              {/* Stats Bar */}
              <div className="flex gap-4 mb-4">
                {result.confidence !== null && (
                  <div className="flex-1 bg-white border border-slate-200 rounded-xl p-3 text-center">
                    <p className="text-xs text-slate-400 mb-1">Confidence</p>
                    <p className={`text-lg font-bold ${
                      result.confidence >= 80 ? 'text-emerald-600' :
                      result.confidence >= 50 ? 'text-amber-600' : 'text-red-600'
                    }`}>
                      {result.confidence}%
                    </p>
                  </div>
                )}
                {result.word_count !== null && (
                  <div className="flex-1 bg-white border border-slate-200 rounded-xl p-3 text-center">
                    <p className="text-xs text-slate-400 mb-1">Words</p>
                    <p className="text-lg font-bold text-teal-600">
                      {result.word_count}
                    </p>
                  </div>
                )}
                <div className="flex-1 bg-white border border-slate-200 rounded-xl p-3 text-center">
                  <p className="text-xs text-slate-400 mb-1">Model</p>
                  <p className="text-sm font-bold text-slate-600 truncate">
                    Balochi Latini
                  </p>
                </div>
              </div>

              {/* Extracted Text */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-700">Extracted Text</h3>
                  <button
                    onClick={() => copyToClipboard(result.text || '')}
                    className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                    </svg>
                    Copy
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 max-h-64 overflow-y-auto">
                  <p className="text-sm text-slate-700 whitespace-pre-wrap font-mono leading-relaxed">
                    {result.text}
                  </p>
                </div>
              </div>

              {/* Warning if confidence is low */}
              {result.confidence !== null && result.confidence < 50 && (
                <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700">
                  ⚠️ Low confidence detected. The image may be blurry, rotated, or contain
                  text the model wasn't trained on. Try a clearer image.
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tips */}
        {!result && !loading && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h4 className="text-sm font-bold text-slate-700 mb-2">📸 Best Results</h4>
              <ul className="text-xs text-slate-500 space-y-1">
                <li>• High resolution images (300dpi+)</li>
                <li>• Good lighting and contrast</li>
                <li>• Text should be straight (not rotated)</li>
                <li>• Dark text on light background</li>
              </ul>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h4 className="text-sm font-bold text-slate-700 mb-2">🔤 Supported Text</h4>
              <ul className="text-xs text-slate-500 space-y-1">
                <li>• Balochi Latini script (á, é, í, ó, ú)</li>
                <li>• Printed text (not handwritten)</li>
                <li>• Books, documents, screenshots</li>
                <li>• Newspapers and articles</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OcrPage;