import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface Settings {
  hotkey: string;
  hotkeyMode: 'push-to-talk' | 'toggle';
  asrProvider: 'whisper-api' | 'whisper-local';
  privacyMode: boolean;
  enableLlmPolish: boolean;
  defaultCodingMode: boolean;
  autoCodingModeApps: string[];
  defaultStyle: 'formal' | 'casual' | 'technical' | 'neutral';
  overlayPosition: { x: number; y: number };
  overlayOpacity: number;
}

interface RecordingState {
  isRecording: boolean;
  codingMode?: boolean;
  appName?: string;
  partialTranscript?: string;
  duration?: number;
  processing?: boolean;
}

interface AppContextType {
  settings: Settings | null;
  updateSettings: (updates: Partial<Settings>) => Promise<void>;
  recordingState: RecordingState;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<void>;
  asrAvailable: boolean;
  platform: string;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [recordingState, setRecordingState] = useState<RecordingState>({ isRecording: false });
  const [asrAvailable, setAsrAvailable] = useState(false);
  const [platform, setPlatform] = useState('');

  useEffect(() => {
    // Load initial data
    const loadData = async () => {
      const [loadedSettings, asrStatus, platformValue] = await Promise.all([
        window.voiced.getSettings(),
        window.voiced.getAsrStatus(),
        window.voiced.getPlatform()
      ]);
      
      setSettings(loadedSettings);
      setAsrAvailable(asrStatus.available);
      setPlatform(platformValue);
    };

    loadData();

    // Set up event listeners
    window.voiced.on('recording-state', (state: RecordingState) => {
      setRecordingState(prev => ({ ...prev, ...state }));
    });

    window.voiced.on('partial-transcript', (text: string) => {
      setRecordingState(prev => ({ ...prev, partialTranscript: text }));
    });

    window.voiced.on('recording-timer', (duration: number) => {
      setRecordingState(prev => ({ ...prev, duration }));
    });

    window.voiced.on('transcription-complete', () => {
      setRecordingState({ isRecording: false });
    });

    window.voiced.on('asr-error', () => {
      setRecordingState({ isRecording: false });
    });

    return () => {
      // Cleanup listeners if needed
    };
  }, []);

  const updateSettings = async (updates: Partial<Settings>) => {
    const newSettings = await window.voiced.updateSettings(updates);
    setSettings(newSettings);
    
    // Check ASR status if provider changed
    if (updates.asrProvider) {
      const status = await window.voiced.getAsrStatus();
      setAsrAvailable(status.available);
    }
  };

  const startRecording = async () => {
    await window.voiced.startRecording();
  };

  const stopRecording = async () => {
    await window.voiced.stopRecording();
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        recordingState,
        startRecording,
        stopRecording,
        asrAvailable,
        platform
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
