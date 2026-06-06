import { create } from 'zustand';

export interface TranslationHistoryEntry {
  id: number;
  name: string; // A name for the conversation/translation (e.g., first few words of source)
  sourceText: string;
  translatedText: string;
  timestamp: Date;
}

interface TranslationState {
  currentSourceText: string;
  currentTranslatedText: string;
  translationHistory: TranslationHistoryEntry[];
  setSourceText: (text: string) => void;
  setTranslatedText: (text: string) => void;
  addTranslationToHistory: (entry: Omit<TranslationHistoryEntry, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  updateHistoryEntryName: (id: number, newName: string) => void;
  loadHistory: (history: TranslationHistoryEntry[]) => void;
  setCurrentTranslation: (entry: TranslationHistoryEntry) => void; // New action to load history into current panels
}

export const useTranslationStore = create<TranslationState>((set) => ({
  currentSourceText: '',
  currentTranslatedText: '',
  translationHistory: [],
  setSourceText: (text) => set({ currentSourceText: text }),
  setTranslatedText: (text) => set({ currentTranslatedText: text }),
  addTranslationToHistory: (entry) =>
    set((state) => {
      const newEntry: TranslationHistoryEntry = {
        ...entry,
        id: Date.now() + Math.random(), // More robust unique ID
        timestamp: new Date(),
      };
      return {
        translationHistory: [...state.translationHistory, newEntry],
        currentSourceText: '', // Clear current input after adding to history
        // currentTranslatedText is NOT cleared here, it remains in the output panel
      };
    }),
  clearHistory: () => set({ translationHistory: [] }),
  updateHistoryEntryName: (id, newName) =>
    set((state) => ({
      translationHistory: state.translationHistory.map((entry) =>
        entry.id === id ? { ...entry, name: newName } : entry
      ),
    })),
  loadHistory: (history) => set({ translationHistory: history }),
  setCurrentTranslation: (entry) => set({ // Load a history entry into the main panels
    currentSourceText: entry.sourceText,
    currentTranslatedText: entry.translatedText,
  }),
}));