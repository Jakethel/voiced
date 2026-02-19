// Preload script - Bridge between main and renderer processes

import { contextBridge, ipcRenderer } from 'electron';

// Expose safe APIs to renderer
contextBridge.exposeInMainWorld('voiced', {
  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (updates: any) => ipcRenderer.invoke('update-settings', updates),
  
  // API Key management
  saveApiKey: (provider: string, apiKey: string) => 
    ipcRenderer.invoke('save-api-key', { provider, apiKey }),
  getApiKeyStatus: (provider: string) => 
    ipcRenderer.invoke('get-api-key-status', provider),
  
  // Dictionary
  dictionary: {
    getAll: () => ipcRenderer.invoke('dictionary-get-all'),
    add: (term: string, correction: string, caseSensitive: boolean) =>
      ipcRenderer.invoke('dictionary-add', { term, correction, caseSensitive }),
    update: (id: string, updates: any) =>
      ipcRenderer.invoke('dictionary-update', { id, updates }),
    remove: (id: string) => ipcRenderer.invoke('dictionary-remove', id),
    import: (data: any[]) => ipcRenderer.invoke('dictionary-import', data),
    export: () => ipcRenderer.invoke('dictionary-export')
  },
  
  // Snippets
  snippets: {
    getAll: () => ipcRenderer.invoke('snippets-get-all'),
    add: (cuePhrase: string, expandedText: string) =>
      ipcRenderer.invoke('snippets-add', { cuePhrase, expandedText }),
    update: (id: string, updates: any) =>
      ipcRenderer.invoke('snippets-update', { id, updates }),
    remove: (id: string) => ipcRenderer.invoke('snippets-remove', id),
    import: (data: any[]) => ipcRenderer.invoke('snippets-import', data),
    export: () => ipcRenderer.invoke('snippets-export')
  },
  
  // Styles
  styles: {
    getAll: () => ipcRenderer.invoke('styles-get-all'),
    add: (appName: string, style: string, customPrompt?: string) =>
      ipcRenderer.invoke('styles-add', { appName, style, customPrompt }),
    update: (id: string, updates: any) =>
      ipcRenderer.invoke('styles-update', { id, updates }),
    remove: (id: string) => ipcRenderer.invoke('styles-remove', id)
  },
  
  // Metrics
  metrics: {
    getSummary: () => ipcRenderer.invoke('metrics-get-summary'),
    getDailyStats: (days: number) => ipcRenderer.invoke('metrics-get-daily-stats', days),
    clear: () => ipcRenderer.invoke('metrics-clear')
  },
  
  // Recording
  startRecording: () => ipcRenderer.invoke('start-recording'),
  stopRecording: () => ipcRenderer.invoke('stop-recording'),
  getRecordingState: () => ipcRenderer.invoke('get-recording-state'),
  
  // ASR
  getAsrStatus: () => ipcRenderer.invoke('get-asr-status'),
  
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getPlatform: () => ipcRenderer.invoke('get-platform'),
  
  // Event listeners
  on: (channel: string, callback: (...args: any[]) => void) => {
    const validChannels = [
      'recording-state',
      'partial-transcript',
      'transcription-complete',
      'insert-success',
      'asr-error',
      'recording-timer',
      'navigate'
    ];
    
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_, ...args) => callback(...args));
    }
  },
  
  off: (channel: string, callback: (...args: any[]) => void) => {
    ipcRenderer.removeListener(channel, callback);
  }
});

// Type definitions for the exposed API
declare global {
  interface Window {
    voiced: {
      getSettings: () => Promise<any>;
      updateSettings: (updates: any) => Promise<any>;
      saveApiKey: (provider: string, apiKey: string) => Promise<boolean>;
      getApiKeyStatus: (provider: string) => Promise<{ hasKey: boolean }>;
      dictionary: {
        getAll: () => Promise<any[]>;
        add: (term: string, correction: string, caseSensitive: boolean) => Promise<any>;
        update: (id: string, updates: any) => Promise<any>;
        remove: (id: string) => Promise<boolean>;
        import: (data: any[]) => Promise<number>;
        export: () => Promise<any[]>;
      };
      snippets: {
        getAll: () => Promise<any[]>;
        add: (cuePhrase: string, expandedText: string) => Promise<any>;
        update: (id: string, updates: any) => Promise<any>;
        remove: (id: string) => Promise<boolean>;
        import: (data: any[]) => Promise<{ imported: number; skipped: number }>;
        export: () => Promise<any[]>;
      };
      styles: {
        getAll: () => Promise<any[]>;
        add: (appName: string, style: string, customPrompt?: string) => Promise<any>;
        update: (id: string, updates: any) => Promise<any>;
        remove: (id: string) => Promise<boolean>;
      };
      metrics: {
        getSummary: () => Promise<any>;
        getDailyStats: (days: number) => Promise<any[]>;
        clear: () => Promise<void>;
      };
      startRecording: () => Promise<void>;
      stopRecording: () => Promise<void>;
      getRecordingState: () => Promise<{ isRecording: boolean }>;
      getAsrStatus: () => Promise<{ available: boolean; provider: string }>;
      getAppVersion: () => Promise<string>;
      getPlatform: () => Promise<string>;
      on: (channel: string, callback: (...args: any[]) => void) => void;
      off: (channel: string, callback: (...args: any[]) => void) => void;
    };
  }
}
