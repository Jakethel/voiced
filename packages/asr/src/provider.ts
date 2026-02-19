// ASR Provider - Abstract interface for speech recognition providers

import {
  TranscriptionResult,
  TranscriptionOptions,
  OnPartialTranscript,
  OnFinalTranscript,
  OnError,
  AsrProviderConfig,
  AsrProviderType
} from './types';

/**
 * Abstract ASR Provider interface
 * All speech recognition providers must implement this interface
 */
export abstract class AsrProvider {
  protected config: AsrProviderConfig;
  protected isRecording: boolean = false;

  constructor(config: AsrProviderConfig) {
    this.config = config;
  }

  /**
   * Get provider type
   */
  abstract getType(): AsrProviderType;

  /**
   * Check if provider is available and configured correctly
   */
  abstract isAvailable(): Promise<boolean>;

  /**
   * Transcribe audio buffer (batch mode)
   */
  abstract transcribe(
    audioBuffer: Buffer,
    options?: TranscriptionOptions
  ): Promise<TranscriptionResult>;

  /**
   * Start streaming transcription
   */
  abstract startStreaming(
    onPartial: OnPartialTranscript,
    onFinal: OnFinalTranscript,
    onError: OnError,
    options?: TranscriptionOptions
  ): Promise<void>;

  /**
   * Send audio chunk during streaming
   */
  abstract sendAudioChunk(chunk: Buffer): void;

  /**
   * Stop streaming transcription
   */
  abstract stopStreaming(): Promise<TranscriptionResult | null>;

  /**
   * Check if currently streaming
   */
  isStreaming(): boolean {
    return this.isRecording;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<AsrProviderConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): AsrProviderConfig {
    return { ...this.config };
  }
}

/**
 * ASR Provider factory
 */
export type AsrProviderFactory = (config: AsrProviderConfig) => AsrProvider;

// Registry of provider factories
const providerFactories = new Map<AsrProviderType, AsrProviderFactory>();

/**
 * Register a provider factory
 */
export function registerAsrProvider(type: AsrProviderType, factory: AsrProviderFactory): void {
  providerFactories.set(type, factory);
}

/**
 * Create an ASR provider instance
 */
export function createAsrProvider(config: AsrProviderConfig): AsrProvider {
  const factory = providerFactories.get(config.type);
  if (!factory) {
    throw new Error(`Unknown ASR provider type: ${config.type}`);
  }
  return factory(config);
}

/**
 * Get available provider types
 */
export function getAvailableProviders(): AsrProviderType[] {
  return Array.from(providerFactories.keys());
}
