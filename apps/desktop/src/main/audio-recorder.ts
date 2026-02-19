// Audio Recorder - Cross-platform audio capture

import * as child_process from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

export interface AudioRecorderOptions {
  sampleRate?: number;
  channels?: number;
  bitDepth?: number;
}

export class AudioRecorder {
  private isRecording: boolean = false;
  private process: child_process.ChildProcess | null = null;
  private audioCallback: ((chunk: Buffer) => void) | null = null;
  private options: Required<AudioRecorderOptions>;
  private platform: NodeJS.Platform;

  constructor(options: AudioRecorderOptions = {}) {
    this.platform = process.platform;
    this.options = {
      sampleRate: options.sampleRate || 16000,
      channels: options.channels || 1,
      bitDepth: options.bitDepth || 16
    };
  }

  /**
   * Start recording audio
   */
  async start(): Promise<void> {
    if (this.isRecording) {
      return;
    }

    this.isRecording = true;

    if (this.platform === 'darwin') {
      await this.startMac();
    } else if (this.platform === 'win32') {
      await this.startWindows();
    } else {
      await this.startLinux();
    }
  }

  /**
   * Stop recording
   */
  stop(): void {
    if (!this.isRecording) {
      return;
    }

    this.isRecording = false;

    if (this.process) {
      this.process.kill('SIGTERM');
      this.process = null;
    }
  }

  /**
   * Set callback for audio data
   */
  onAudioData(callback: (chunk: Buffer) => void): void {
    this.audioCallback = callback;
  }

  /**
   * Check if currently recording
   */
  getIsRecording(): boolean {
    return this.isRecording;
  }

  /**
   * Start recording on macOS using sox or rec
   */
  private async startMac(): Promise<void> {
    const { sampleRate, channels, bitDepth } = this.options;
    
    // Try using sox/rec command
    // sox is commonly available on macOS via Homebrew
    const args = [
      '-d', // default audio device
      '-t', 'raw',
      '-r', sampleRate.toString(),
      '-c', channels.toString(),
      '-b', bitDepth.toString(),
      '-e', 'signed-integer',
      '--endian', 'little',
      '-' // output to stdout
    ];

    this.process = child_process.spawn('rec', args);

    this.process.stdout?.on('data', (data: Buffer) => {
      if (this.audioCallback) {
        this.audioCallback(data);
      }
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      // console.log('rec stderr:', data.toString());
    });

    this.process.on('error', (error) => {
      console.error('Audio recording error:', error);
      this.isRecording = false;
    });

    this.process.on('close', (code) => {
      this.isRecording = false;
    });
  }

  /**
   * Start recording on Windows using PowerShell and NAudio concepts
   * We'll use a simpler approach with ffmpeg if available, or fall back to PowerShell
   */
  private async startWindows(): Promise<void> {
    const { sampleRate, channels, bitDepth } = this.options;
    
    // Try ffmpeg first (most reliable)
    const ffmpegAvailable = await this.checkCommand('ffmpeg');
    
    if (ffmpegAvailable) {
      const args = [
        '-f', 'dshow',
        '-i', 'audio=@device_cm_{33D9A762-90C8-11D0-BD43-00A0C911CE86}\\wave_{',
        '-ar', sampleRate.toString(),
        '-ac', channels.toString(),
        '-f', 's16le',
        '-'
      ];

      // Simpler approach: use default audio input
      this.process = child_process.spawn('ffmpeg', [
        '-f', 'dshow',
        '-i', 'audio=virtual-audio-capturer',
        '-ar', sampleRate.toString(),
        '-ac', channels.toString(),
        '-acodec', 'pcm_s16le',
        '-f', 's16le',
        '-'
      ], { shell: true });

      this.setupProcessListeners();
    } else {
      // Fall back to a PowerShell-based approach
      // This creates a temporary script to capture audio
      await this.startWindowsNative();
    }
  }

  /**
   * Start Windows native audio capture using PowerShell
   */
  private async startWindowsNative(): Promise<void> {
    // Create a simple PowerShell script for audio capture
    // This is a simplified version - in production, you'd use a native module
    const psScript = `
      Add-Type -AssemblyName System.Speech
      Add-Type -TypeDefinition @"
      using System;
      using System.Runtime.InteropServices;
      public class AudioCapture {
        [DllImport("winmm.dll")]
        public static extern int waveInGetNumDevs();
      }
"@
      
      # Output device count as a simple test
      [AudioCapture]::waveInGetNumDevs()
    `;

    // For the MVP, we'll use a simpler approach with mediaRecorder in the renderer
    // and send the audio data to main process via IPC
    console.log('Windows native audio capture - using renderer MediaRecorder');
    
    // Signal that renderer should handle audio
    this.isRecording = true;
  }

  /**
   * Start recording on Linux using arecord
   */
  private async startLinux(): Promise<void> {
    const { sampleRate, channels, bitDepth } = this.options;
    
    const args = [
      '-f', bitDepth === 16 ? 'S16_LE' : 'S32_LE',
      '-r', sampleRate.toString(),
      '-c', channels.toString(),
      '-t', 'raw',
      '-D', 'default',
      '-' // output to stdout
    ];

    this.process = child_process.spawn('arecord', args);
    this.setupProcessListeners();
  }

  /**
   * Set up process event listeners
   */
  private setupProcessListeners(): void {
    if (!this.process) return;

    this.process.stdout?.on('data', (data: Buffer) => {
      if (this.audioCallback) {
        this.audioCallback(data);
      }
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      // Ignore stderr (often contains progress info)
    });

    this.process.on('error', (error) => {
      console.error('Audio recording error:', error);
      this.isRecording = false;
    });

    this.process.on('close', (code) => {
      this.isRecording = false;
    });
  }

  /**
   * Check if a command is available
   */
  private checkCommand(command: string): Promise<boolean> {
    return new Promise((resolve) => {
      const checkCmd = this.platform === 'win32' 
        ? `where ${command}` 
        : `which ${command}`;
      
      child_process.exec(checkCmd, (error) => {
        resolve(!error);
      });
    });
  }
}

/**
 * In-browser audio capture using MediaRecorder
 * This is used in the renderer process as a fallback
 */
export class BrowserAudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private onDataCallback: ((data: ArrayBuffer) => void) | null = null;

  async start(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
          channelCount: 1
        }
      });

      this.mediaRecorder = new MediaRecorder(this.stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
          
          // Convert to ArrayBuffer and call callback
          if (this.onDataCallback) {
            event.data.arrayBuffer().then(buffer => {
              this.onDataCallback?.(buffer);
            });
          }
        }
      };

      // Request data every 500ms for pseudo-streaming
      this.mediaRecorder.start(500);
    } catch (error) {
      console.error('Failed to start browser audio recording:', error);
      throw error;
    }
  }

  stop(): Promise<Blob> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder) {
        resolve(new Blob());
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.audioChunks, { type: 'audio/webm' });
        this.audioChunks = [];
        
        // Clean up stream
        if (this.stream) {
          this.stream.getTracks().forEach(track => track.stop());
          this.stream = null;
        }
        
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }

  onData(callback: (data: ArrayBuffer) => void): void {
    this.onDataCallback = callback;
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}
