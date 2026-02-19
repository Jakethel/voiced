// Audio Utilities - Helper functions for audio processing

import { AudioFormat, DEFAULT_AUDIO_FORMAT } from './types';

/**
 * Create a WAV file buffer from raw PCM audio data
 */
export function createWavBuffer(pcmData: Buffer, format: AudioFormat = DEFAULT_AUDIO_FORMAT): Buffer {
  const { sampleRate, channels, bitDepth } = format;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = channels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmData.length;
  const headerSize = 44;
  const fileSize = headerSize + dataSize;

  const buffer = Buffer.alloc(fileSize);
  let offset = 0;

  // RIFF chunk descriptor
  buffer.write('RIFF', offset); offset += 4;
  buffer.writeUInt32LE(fileSize - 8, offset); offset += 4;
  buffer.write('WAVE', offset); offset += 4;

  // fmt sub-chunk
  buffer.write('fmt ', offset); offset += 4;
  buffer.writeUInt32LE(16, offset); offset += 4; // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, offset); offset += 2; // AudioFormat (1 for PCM)
  buffer.writeUInt16LE(channels, offset); offset += 2;
  buffer.writeUInt32LE(sampleRate, offset); offset += 4;
  buffer.writeUInt32LE(byteRate, offset); offset += 4;
  buffer.writeUInt16LE(blockAlign, offset); offset += 2;
  buffer.writeUInt16LE(bitDepth, offset); offset += 2;

  // data sub-chunk
  buffer.write('data', offset); offset += 4;
  buffer.writeUInt32LE(dataSize, offset); offset += 4;

  // Copy PCM data
  pcmData.copy(buffer, offset);

  return buffer;
}

/**
 * Convert Float32Array to Int16 PCM buffer
 */
export function float32ToInt16(float32Array: Float32Array): Buffer {
  const int16Buffer = Buffer.alloc(float32Array.length * 2);
  
  for (let i = 0; i < float32Array.length; i++) {
    // Clamp to [-1, 1] range
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    // Convert to Int16 range
    const int16 = s < 0 ? s * 0x8000 : s * 0x7FFF;
    int16Buffer.writeInt16LE(Math.round(int16), i * 2);
  }
  
  return int16Buffer;
}

/**
 * Convert Int16 PCM buffer to Float32Array
 */
export function int16ToFloat32(int16Buffer: Buffer): Float32Array {
  const float32Array = new Float32Array(int16Buffer.length / 2);
  
  for (let i = 0; i < float32Array.length; i++) {
    const int16 = int16Buffer.readInt16LE(i * 2);
    float32Array[i] = int16 / 0x8000;
  }
  
  return float32Array;
}

/**
 * Resample audio to a different sample rate
 * Simple linear interpolation - for better quality, use a proper resampling library
 */
export function resample(
  data: Float32Array,
  inputSampleRate: number,
  outputSampleRate: number
): Float32Array {
  if (inputSampleRate === outputSampleRate) {
    return data;
  }

  const ratio = inputSampleRate / outputSampleRate;
  const outputLength = Math.round(data.length / ratio);
  const output = new Float32Array(outputLength);

  for (let i = 0; i < outputLength; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const fraction = position - index;

    if (index + 1 < data.length) {
      // Linear interpolation
      output[i] = data[index] * (1 - fraction) + data[index + 1] * fraction;
    } else {
      output[i] = data[index] || 0;
    }
  }

  return output;
}

/**
 * Convert stereo to mono by averaging channels
 */
export function stereoToMono(stereoData: Float32Array): Float32Array {
  const monoData = new Float32Array(stereoData.length / 2);
  
  for (let i = 0; i < monoData.length; i++) {
    monoData[i] = (stereoData[i * 2] + stereoData[i * 2 + 1]) / 2;
  }
  
  return monoData;
}

/**
 * Calculate RMS (Root Mean Square) audio level
 * Returns a value between 0 and 1
 */
export function calculateRmsLevel(data: Float32Array | Buffer): number {
  let sum = 0;
  let samples: Float32Array;
  
  if (Buffer.isBuffer(data)) {
    samples = int16ToFloat32(data);
  } else {
    samples = data;
  }
  
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  
  return Math.sqrt(sum / samples.length);
}

/**
 * Calculate peak audio level
 * Returns a value between 0 and 1
 */
export function calculatePeakLevel(data: Float32Array | Buffer): number {
  let peak = 0;
  let samples: Float32Array;
  
  if (Buffer.isBuffer(data)) {
    samples = int16ToFloat32(data);
  } else {
    samples = data;
  }
  
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) {
      peak = abs;
    }
  }
  
  return peak;
}

/**
 * Detect if audio contains speech (simple energy-based detection)
 * Returns true if audio energy is above threshold
 */
export function detectsSpeech(
  data: Float32Array | Buffer,
  threshold: number = 0.01
): boolean {
  const rms = calculateRmsLevel(data);
  return rms > threshold;
}

/**
 * Trim silence from the beginning and end of audio
 */
export function trimSilence(
  data: Float32Array,
  threshold: number = 0.01,
  sampleRate: number = 16000
): Float32Array {
  const windowSize = Math.floor(sampleRate * 0.02); // 20ms windows
  
  // Find start (first window above threshold)
  let start = 0;
  for (let i = 0; i < data.length - windowSize; i += windowSize) {
    const window = data.slice(i, i + windowSize);
    if (calculateRmsLevel(window) > threshold) {
      start = Math.max(0, i - windowSize); // Include one window of padding
      break;
    }
  }
  
  // Find end (last window above threshold)
  let end = data.length;
  for (let i = data.length - windowSize; i >= 0; i -= windowSize) {
    const window = data.slice(i, i + windowSize);
    if (calculateRmsLevel(window) > threshold) {
      end = Math.min(data.length, i + windowSize * 2); // Include one window of padding
      break;
    }
  }
  
  if (start >= end) {
    return new Float32Array(0);
  }
  
  return data.slice(start, end);
}

/**
 * Apply simple noise gate
 */
export function applyNoiseGate(
  data: Float32Array,
  threshold: number = 0.01
): Float32Array {
  const output = new Float32Array(data.length);
  
  for (let i = 0; i < data.length; i++) {
    if (Math.abs(data[i]) < threshold) {
      output[i] = 0;
    } else {
      output[i] = data[i];
    }
  }
  
  return output;
}

/**
 * Normalize audio to a target peak level
 */
export function normalize(
  data: Float32Array,
  targetPeak: number = 0.95
): Float32Array {
  const currentPeak = calculatePeakLevel(data);
  
  if (currentPeak === 0) {
    return data;
  }
  
  const gain = targetPeak / currentPeak;
  const output = new Float32Array(data.length);
  
  for (let i = 0; i < data.length; i++) {
    output[i] = data[i] * gain;
  }
  
  return output;
}

/**
 * Calculate audio duration in seconds
 */
export function calculateDuration(
  dataLength: number,
  format: AudioFormat = DEFAULT_AUDIO_FORMAT
): number {
  const bytesPerSample = format.bitDepth / 8;
  const samplesPerChannel = dataLength / (bytesPerSample * format.channels);
  return samplesPerChannel / format.sampleRate;
}

/**
 * Get audio buffer size for a given duration
 */
export function getBufferSizeForDuration(
  durationSeconds: number,
  format: AudioFormat = DEFAULT_AUDIO_FORMAT
): number {
  const bytesPerSample = format.bitDepth / 8;
  const samplesPerChannel = Math.ceil(durationSeconds * format.sampleRate);
  return samplesPerChannel * format.channels * bytesPerSample;
}
