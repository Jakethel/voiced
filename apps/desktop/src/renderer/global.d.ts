import type { Settings, DictionaryEntry, Snippet, StyleRule, UsageMetric } from '@voiced/core';

export {};

declare global {
  interface Window {
    voiced: {
      // Recording
      startRecording: () => Promise<void>;
      stopRecording: () => Promise<string>;
      onRecordingStateChange: (callback: (isRecording: boolean) => void) => () => void;
      onPartialTranscript: (callback: (text: string) => void) => () => void;

      // Settings
      getSettings: () => Promise<Settings>;
      saveSettings: (settings: Partial<Settings>) => Promise<void>;

      // API Keys
      saveApiKey: (provider: string, key: string) => Promise<void>;
      getApiKey: (provider: string) => Promise<string | null>;
      getApiKeyStatus: (provider: string) => Promise<{ hasKey: boolean }>;

      // Dictionary
      getDictionary: () => Promise<DictionaryEntry[]>;
      addDictionaryEntry: (entry: Omit<DictionaryEntry, 'id' | 'createdAt'>) => Promise<DictionaryEntry>;
      updateDictionaryEntry: (id: string, updates: Partial<DictionaryEntry>) => Promise<DictionaryEntry>;
      deleteDictionaryEntry: (id: string) => Promise<void>;
      importDictionary: (json: string) => Promise<void>;
      exportDictionary: () => Promise<string>;

      // Snippets
      getSnippets: () => Promise<Snippet[]>;
      addSnippet: (snippet: Omit<Snippet, 'id' | 'createdAt' | 'usageCount'>) => Promise<Snippet>;
      updateSnippet: (id: string, updates: Partial<Snippet>) => Promise<Snippet>;
      deleteSnippet: (id: string) => Promise<void>;
      importSnippets: (json: string) => Promise<void>;
      exportSnippets: () => Promise<string>;

      // Styles
      getStyles: () => Promise<StyleRule[]>;
      addStyle: (style: Omit<StyleRule, 'id' | 'createdAt'>) => Promise<StyleRule>;
      updateStyle: (id: string, updates: Partial<StyleRule>) => Promise<StyleRule>;
      deleteStyle: (id: string) => Promise<void>;

      // Metrics
      getMetrics: () => Promise<UsageMetric[]>;
      getDailyStats: (days?: number) => Promise<{ date: string; words: number; sessions: number }[]>;
      getTopApps: () => Promise<{ app: string; count: number }[]>;

      // Platform
      getPlatform: () => Promise<NodeJS.Platform>;

      // Window
      minimizeToTray: () => Promise<void>;
      quit: () => Promise<void>;

      // Events
      on: (event: string, callback: (...args: any[]) => void) => () => void;
      off: (event: string, callback: (...args: any[]) => void) => void;
    };
  }
}
