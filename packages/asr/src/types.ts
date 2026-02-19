// ASR Types

export interface TranscriptionResult {
  text: string;
  language?: string;
  duration?: number;
  segments?: TranscriptionSegment[];
  words?: TranscriptionWord[];
}

export interface TranscriptionSegment {
  id: number;
  start: number;
  end: number;
  text: string;
  confidence?: number;
}

export interface TranscriptionWord {
  word: string;
  start: number;
  end: number;
  confidence?: number;
}

export interface TranscriptionOptions {
  language?: string; // ISO 639-1 code (e.g., 'en', 'es', 'fr')
  prompt?: string; // Initial prompt for context
  temperature?: number; // 0-1, lower = more deterministic
  wordTimestamps?: boolean; // Include word-level timestamps
}

export interface StreamingTranscriptionResult {
  partial: string; // Partial (non-final) transcription
  final: string; // Finalized transcription
  isFinal: boolean;
}

export type AsrProviderType = 'whisper-api' | 'whisper-local' | 'deepgram' | 'azure';

export interface AsrProviderConfig {
  type: AsrProviderType;
  apiKey?: string;
  apiEndpoint?: string;
  model?: string;
  options?: TranscriptionOptions;
}

// Audio format specifications
export interface AudioFormat {
  sampleRate: number; // 16000 or 48000 typical
  channels: number; // 1 for mono, 2 for stereo
  bitDepth: number; // 16 or 32
  format: 'pcm' | 'wav' | 'mp3' | 'webm' | 'ogg';
}

export const DEFAULT_AUDIO_FORMAT: AudioFormat = {
  sampleRate: 16000,
  channels: 1,
  bitDepth: 16,
  format: 'wav'
};

// Streaming callback types
export type OnPartialTranscript = (text: string) => void;
export type OnFinalTranscript = (result: TranscriptionResult) => void;
export type OnError = (error: Error) => void;
