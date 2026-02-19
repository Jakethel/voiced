// Whisper API Provider - OpenAI Whisper API implementation

import {
  TranscriptionResult,
  TranscriptionOptions,
  OnPartialTranscript,
  OnFinalTranscript,
  OnError,
  AsrProviderConfig,
  AsrProviderType,
  DEFAULT_AUDIO_FORMAT
} from './types';
import { AsrProvider, registerAsrProvider } from './provider';
import { createWavBuffer } from './audio-utils';

const DEFAULT_WHISPER_ENDPOINT = 'https://api.openai.com/v1/audio/transcriptions';
const DEFAULT_WHISPER_MODEL = 'whisper-1';

export class WhisperApiProvider extends AsrProvider {
  private audioChunks: Buffer[] = [];
  private streamingCallbacks: {
    onPartial: OnPartialTranscript;
    onFinal: OnFinalTranscript;
    onError: OnError;
  } | null = null;
  private streamingOptions: TranscriptionOptions | null = null;

  constructor(config: AsrProviderConfig) {
    super({
      ...config,
      apiEndpoint: config.apiEndpoint || DEFAULT_WHISPER_ENDPOINT,
      model: config.model || DEFAULT_WHISPER_MODEL
    });
  }

  getType(): AsrProviderType {
    return 'whisper-api';
  }

  async isAvailable(): Promise<boolean> {
    // Check if API key is configured
    if (!this.config.apiKey) {
      return false;
    }

    // Optionally test the API with a minimal request
    // For now, just check if key exists
    return true;
  }

  async transcribe(
    audioBuffer: Buffer,
    options?: TranscriptionOptions
  ): Promise<TranscriptionResult> {
    if (!this.config.apiKey) {
      throw new Error('Whisper API key not configured');
    }

    const endpoint = this.config.apiEndpoint || DEFAULT_WHISPER_ENDPOINT;
    const model = this.config.model || DEFAULT_WHISPER_MODEL;

    // Prepare form data
    const formData = new FormData();
    
    // Create a WAV file buffer
    const wavBuffer = createWavBuffer(audioBuffer, DEFAULT_AUDIO_FORMAT);
    // Convert Buffer to Uint8Array for Blob compatibility
    const audioBlob = new Blob([new Uint8Array(wavBuffer)], { type: 'audio/wav' });
    formData.append('file', audioBlob, 'audio.wav');
    formData.append('model', model);

    if (options?.language) {
      formData.append('language', options.language);
    }

    if (options?.prompt) {
      formData.append('prompt', options.prompt);
    }

    if (options?.temperature !== undefined) {
      formData.append('temperature', options.temperature.toString());
    }

    // Request word timestamps if needed
    if (options?.wordTimestamps) {
      formData.append('response_format', 'verbose_json');
      formData.append('timestamp_granularities[]', 'word');
    }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Whisper API error (${response.status}): ${errorText}`);
      }

      const result = await response.json();

      // Handle different response formats
      if (typeof result === 'string') {
        return { text: result };
      }

      if (options?.wordTimestamps && result.words) {
        return {
          text: result.text,
          language: result.language,
          duration: result.duration,
          words: result.words.map((w: any) => ({
            word: w.word,
            start: w.start,
            end: w.end,
            confidence: w.probability
          })),
          segments: result.segments?.map((s: any, i: number) => ({
            id: i,
            start: s.start,
            end: s.end,
            text: s.text,
            confidence: s.avg_logprob ? Math.exp(s.avg_logprob) : undefined
          }))
        };
      }

      return {
        text: result.text,
        language: result.language,
        duration: result.duration
      };
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error(`Whisper API request failed: ${String(error)}`);
    }
  }

  async startStreaming(
    onPartial: OnPartialTranscript,
    onFinal: OnFinalTranscript,
    onError: OnError,
    options?: TranscriptionOptions
  ): Promise<void> {
    // Note: OpenAI Whisper API doesn't support true streaming
    // We simulate it by accumulating chunks and periodically transcribing
    
    this.audioChunks = [];
    this.isRecording = true;
    this.streamingCallbacks = { onPartial, onFinal, onError };
    this.streamingOptions = options || null;
  }

  sendAudioChunk(chunk: Buffer): void {
    if (!this.isRecording) {
      return;
    }

    this.audioChunks.push(chunk);

    // For simulated streaming, we could periodically send partial results
    // However, Whisper API requires the full audio, so we just emit
    // a placeholder partial transcription
    if (this.streamingCallbacks) {
      // Every few seconds of audio, show "..."
      const totalSamples = this.audioChunks.reduce((sum, c) => sum + c.length, 0) / 2;
      const seconds = totalSamples / DEFAULT_AUDIO_FORMAT.sampleRate;
      
      if (seconds > 0.5) {
        this.streamingCallbacks.onPartial('...');
      }
    }
  }

  async stopStreaming(): Promise<TranscriptionResult | null> {
    if (!this.isRecording) {
      return null;
    }

    this.isRecording = false;

    if (this.audioChunks.length === 0) {
      return null;
    }

    // Combine all audio chunks
    const fullAudio = Buffer.concat(this.audioChunks);
    this.audioChunks = [];

    try {
      const result = await this.transcribe(fullAudio, this.streamingOptions || undefined);
      
      if (this.streamingCallbacks) {
        this.streamingCallbacks.onFinal(result);
      }
      
      return result;
    } catch (error) {
      if (this.streamingCallbacks && error instanceof Error) {
        this.streamingCallbacks.onError(error);
      }
      return null;
    } finally {
      this.streamingCallbacks = null;
      this.streamingOptions = null;
    }
  }
}

// Register the provider
registerAsrProvider('whisper-api', (config) => new WhisperApiProvider(config));

/**
 * Create a Whisper API provider instance
 */
export function createWhisperApiProvider(apiKey: string, options?: {
  endpoint?: string;
  model?: string;
}): WhisperApiProvider {
  return new WhisperApiProvider({
    type: 'whisper-api',
    apiKey,
    apiEndpoint: options?.endpoint,
    model: options?.model
  });
}
