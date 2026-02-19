import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';

export function Home() {
  const { settings, recordingState, startRecording, stopRecording, asrAvailable } = useApp();
  const [recentTranscripts, setRecentTranscripts] = useState<Array<{
    original: string;
    refined: string;
    appName: string;
    timestamp: number;
  }>>([]);

  useEffect(() => {
    // Listen for completed transcriptions
    window.voiced.on('transcription-complete', (data: any) => {
      setRecentTranscripts(prev => [
        { ...data, timestamp: Date.now() },
        ...prev.slice(0, 9) // Keep last 10
      ]);
    });
  }, []);

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
        Voice Dictation
      </h1>

      {/* Recording Control */}
      <div className="card p-8 mb-8">
        <div className="flex flex-col items-center">
          {/* Main Recording Button */}
          <button
            onClick={() => recordingState.isRecording ? stopRecording() : startRecording()}
            disabled={!asrAvailable}
            className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
              recordingState.isRecording
                ? 'bg-red-500 hover:bg-red-600 recording-pulse'
                : asrAvailable
                  ? 'bg-primary-500 hover:bg-primary-600'
                  : 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed'
            }`}
          >
            {recordingState.isRecording ? (
              <StopIcon className="w-16 h-16 text-white" />
            ) : (
              <MicIcon className="w-16 h-16 text-white" />
            )}
          </button>

          {/* Status Text */}
          <p className="mt-6 text-lg font-medium text-gray-700 dark:text-gray-300">
            {recordingState.isRecording
              ? recordingState.processing
                ? 'Processing...'
                : 'Recording...'
              : asrAvailable
                ? 'Click to start recording'
                : 'Please configure ASR in settings'}
          </p>

          {/* Timer */}
          {recordingState.isRecording && recordingState.duration && (
            <p className="mt-2 text-3xl font-mono text-gray-900 dark:text-white">
              {formatDuration(recordingState.duration)}
            </p>
          )}

          {/* Partial Transcript */}
          {recordingState.partialTranscript && (
            <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg w-full max-w-lg">
              <p className="text-gray-600 dark:text-gray-300 text-center italic">
                {recordingState.partialTranscript}
              </p>
            </div>
          )}

          {/* Hotkey Info */}
          {settings && (
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Hotkey: <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-xs">{settings.hotkey}</kbd>
              {' '}({settings.hotkeyMode === 'toggle' ? 'Toggle mode' : 'Push-to-talk'})
            </p>
          )}
        </div>

        {/* Mode Toggles */}
        {settings && (
          <div className="mt-8 flex justify-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.defaultCodingMode}
                onChange={(e) => window.voiced.updateSettings({ defaultCodingMode: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Coding Mode</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.enableLlmPolish}
                onChange={(e) => window.voiced.updateSettings({ enableLlmPolish: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">LLM Polish</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.privacyMode}
                onChange={(e) => window.voiced.updateSettings({ privacyMode: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Privacy Mode</span>
            </label>
          </div>
        )}
      </div>

      {/* Recent Transcripts */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transcripts</h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {recentTranscripts.length === 0 ? (
            <div className="p-6 text-center text-gray-500 dark:text-gray-400">
              No transcripts yet. Start recording to see your dictations here.
            </div>
          ) : (
            recentTranscripts.map((transcript, index) => (
              <div key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-primary-600 dark:text-primary-400">
                    {transcript.appName || 'Unknown App'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(transcript.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-gray-900 dark:text-white">{transcript.refined}</p>
                {transcript.original !== transcript.refined && (
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 line-through">
                    {transcript.original}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  );
}
