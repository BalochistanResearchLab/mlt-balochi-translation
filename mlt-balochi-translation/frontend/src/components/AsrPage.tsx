import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AsrPage: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError('');
    setTranscript('');
    setAudioBlob(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioUrl(audioUrl);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      setError('Microphone access denied. Please allow microphone permissions or upload a file.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      setError('Please upload an audio file (MP3, WAV, etc.)');
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    
    setAudioBlob(file);
    setAudioUrl(URL.createObjectURL(file));
    setTranscript('');
    setError('');
  };

  const transcribeAudio = async () => {
    if (!audioBlob) return;

    setLoading(true);
    setError('');
    setTranscript('');

    const formData = new FormData();
    // Convert webm to wav name just to help backend, though librosa reads the actual content
    const filename = audioBlob instanceof File ? audioBlob.name : 'recording.webm';
    formData.append('file', audioBlob, filename);

    try {
      const response = await fetch('/api/asr', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        setTranscript(data.text);
      } else {
        setError(data.detail || data.message || 'Failed to transcribe audio.');
      }
    } catch (err) {
      setError('Network error. Is the backend running on port 8000?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-teal-50/30 pt-16">
      <div className="max-w-3xl mx-auto px-4 py-8">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Balochi Speech-to-Text
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Record or upload Balochi audio — get text instantly
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          {!isRecording && !audioUrl && (
            <div className="flex flex-col items-center gap-6">
              <button
                onClick={startRecording}
                className="w-20 h-20 rounded-full bg-teal-600 hover:bg-teal-700 flex items-center justify-center text-white shadow-lg transition-all hover:scale-105"
              >
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                </svg>
              </button>
              <p className="text-sm text-slate-500">Click to start recording</p>
              
              <div className="flex items-center gap-2 w-full max-w-xs">
                <div className="flex-1 h-px bg-slate-200"></div>
                <span className="text-xs text-slate-400">OR</span>
                <div className="flex-1 h-px bg-slate-200"></div>
              </div>

              <input
                type="file"
                accept="audio/*"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileUpload}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-sm font-semibold text-teal-600 hover:text-teal-700"
              >
                Upload Audio File
              </button>
            </div>
          )}

          {isRecording && (
            <div className="flex flex-col items-center gap-6">
              <button
                onClick={stopRecording}
                className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white shadow-lg animate-pulse"
              >
                <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              </button>
              <p className="text-sm text-red-500 font-medium animate-pulse">Recording... Click to stop</p>
            </div>
          )}

          {audioUrl && !isRecording && (
            <div className="flex flex-col items-center gap-6">
              <audio controls src={audioUrl} className="w-full max-w-md"></audio>
              
              <div className="flex gap-4">
                <button
                  onClick={transcribeAudio}
                  disabled={loading}
                  className="px-6 py-3 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Transcribing...
                    </>
                  ) : (
                    'Transcribe Audio'
                  )}
                </button>
                
                <button
                  onClick={() => {
                    setAudioBlob(null);
                    setAudioUrl(null);
                    setTranscript('');
                  }}
                  className="px-6 py-3 border border-slate-300 text-slate-600 rounded-xl font-semibold hover:bg-slate-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Transcript Result */}
        <AnimatePresence>
          {transcript && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-slate-700">Transcription</h3>
                  <button
                    onClick={() => navigator.clipboard.writeText(transcript)}
                    className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                    </svg>
                    Copy Text
                  </button>
                </div>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-lg text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {transcript}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AsrPage;