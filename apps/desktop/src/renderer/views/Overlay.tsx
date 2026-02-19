import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export function Overlay() {
  const { isRecording, recordingTime, partialTranscript } = useApp();
  const [waveformBars, setWaveformBars] = useState<number[]>([0.3, 0.5, 0.7, 0.5, 0.3]);

  // Animate waveform while recording
  useEffect(() => {
    if (!isRecording) {
      setWaveformBars([0.3, 0.3, 0.3, 0.3, 0.3]);
      return;
    }

    const interval = setInterval(() => {
      setWaveformBars(prev => prev.map(() => 0.2 + Math.random() * 0.8));
    }, 100);

    return () => clearInterval(interval);
  }, [isRecording]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen w-screen bg-transparent flex items-center justify-center">
      <div className={`
        bg-white dark:bg-gray-800 rounded-2xl shadow-2xl 
        border-2 transition-all duration-300
        ${isRecording ? 'border-red-500' : 'border-gray-200 dark:border-gray-700'}
        overflow-hidden
      `}>
        {/* Header */}
        <div className={`
          px-4 py-2 flex items-center justify-between
          ${isRecording ? 'bg-red-500' : 'bg-gray-100 dark:bg-gray-700'}
        `}>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isRecording ? 'bg-white animate-pulse' : 'bg-gray-400'}`} />
            <span className={`text-sm font-medium ${isRecording ? 'text-white' : 'text-gray-600 dark:text-gray-300'}`}>
              {isRecording ? 'Recording' : 'Ready'}
            </span>
          </div>
          <span className={`text-sm font-mono ${isRecording ? 'text-white' : 'text-gray-500 dark:text-gray-400'}`}>
            {formatTime(recordingTime)}
          </span>
        </div>

        {/* Waveform */}
        <div className="px-6 py-4 flex items-center justify-center gap-1">
          {waveformBars.map((height, i) => (
            <div
              key={i}
              className={`w-1.5 rounded-full transition-all duration-100 ${
                isRecording ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
              style={{
                height: `${height * 32}px`,
                minHeight: '8px',
              }}
            />
          ))}
        </div>

        {/* Partial transcript */}
        {partialTranscript && (
          <div className="px-4 pb-4 max-w-xs">
            <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
              {partialTranscript.length > 50 ? `...${partialTranscript.slice(-50)}` : partialTranscript}
            </p>
          </div>
        )}

        {/* Instructions */}
        <div className="px-4 pb-3 border-t border-gray-100 dark:border-gray-700 pt-2">
          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            Press hotkey to {isRecording ? 'stop' : 'start'}
          </p>
        </div>
      </div>
    </div>
  );
}
