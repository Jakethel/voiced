// Electron Main Process - Entry point for Voiced desktop app

import { app, BrowserWindow, ipcMain, globalShortcut, clipboard, nativeImage, Tray, Menu, screen } from 'electron';
import * as path from 'path';
import { createStorage, Storage, Dictionary, Snippets, Styles, Metrics, RefinementPipeline, Settings, DEFAULT_SETTINGS } from '@voiced/core';
import { createAsrProvider, AsrProvider, TranscriptionResult } from '@voiced/asr';
import { TextInjector } from './text-injector';
import { AudioRecorder } from './audio-recorder';
import { getActiveWindow, ActiveWindowInfo } from './active-window';

// Windows and state
let mainWindow: BrowserWindow | null = null;
let overlayWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

// Core services
let storage: Storage | null = null;
let dictionary: Dictionary | null = null;
let snippets: Snippets | null = null;
let styles: Styles | null = null;
let metrics: Metrics | null = null;
let refinementPipeline: RefinementPipeline | null = null;
let asrProvider: AsrProvider | null = null;
let audioRecorder: AudioRecorder | null = null;
let textInjector: TextInjector | null = null;

// Recording state
let isRecording = false;
let recordingStartTime: number = 0;
let currentSettings: Settings = { ...DEFAULT_SETTINGS };
let savedClipboard: { text?: string; image?: Buffer } | null = null;

/**
 * Initialize core services
 */
async function initializeServices(): Promise<void> {
  const userDataPath = app.getPath('userData');
  
  // Initialize storage
  storage = createStorage(userDataPath);
  
  // Load settings
  currentSettings = storage.getSettings();
  
  // Initialize dictionary, snippets, styles, metrics
  dictionary = new Dictionary(storage);
  snippets = new Snippets(storage);
  styles = new Styles(storage);
  metrics = new Metrics(storage);
  metrics.setPrivacyMode(currentSettings.privacyMode);
  
  // Initialize refinement pipeline
  refinementPipeline = new RefinementPipeline({
    removeFillers: true,
    autoPunctuation: true,
    formatLists: true,
    processBacktracking: true,
    processCommands: true,
    codingMode: currentSettings.defaultCodingMode,
    style: currentSettings.defaultStyle,
    customDictionary: dictionary.getAll(),
    snippets: snippets.getAll()
  });
  
  // Initialize audio recorder
  audioRecorder = new AudioRecorder();
  
  // Initialize text injector
  textInjector = new TextInjector();
  
  // Initialize ASR provider if API key is available
  await initializeAsrProvider();
}

/**
 * Initialize ASR provider with stored API key
 */
async function initializeAsrProvider(): Promise<void> {
  try {
    // Try to get API key from keytar (secure storage)
    const keytar = require('keytar');
    const apiKey = await keytar.getPassword('voiced', 'whisper-api-key');
    
    console.log('initializeAsrProvider: API key found:', !!apiKey);
    
    if (apiKey) {
      asrProvider = createAsrProvider({
        type: currentSettings.asrProvider,
        apiKey
      });
      console.log('ASR provider created successfully');
    } else {
      console.log('No API key found, ASR provider not initialized');
    }
  } catch (error) {
    console.warn('Failed to initialize ASR provider:', error);
  }
}

/**
 * Create the main application window
 */
function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 600,
    minHeight: 500,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/preload.js')
    },
    titleBarStyle: 'hiddenInset',
    show: false
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    // DevTools can be opened manually with Ctrl+Shift+I
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

/**
 * Create the floating overlay window
 */
function createOverlayWindow(): void {
  const { x, y } = currentSettings.overlayPosition;
  
  overlayWindow = new BrowserWindow({
    width: 320,
    height: 120,
    x,
    y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    focusable: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/preload.js')
    }
  });

  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.setAlwaysOnTop(true, 'floating');

  // Load overlay page
  if (process.env.NODE_ENV === 'development') {
    overlayWindow.loadURL('http://localhost:5173/#/overlay');
  } else {
    overlayWindow.loadFile(path.join(__dirname, '../renderer/index.html'), { hash: '/overlay' });
  }

  overlayWindow.hide();

  // Save position when moved
  overlayWindow.on('moved', () => {
    if (overlayWindow) {
      const [newX, newY] = overlayWindow.getPosition();
      currentSettings.overlayPosition = { x: newX, y: newY };
      storage?.setSetting('overlayPosition', { x: newX, y: newY });
    }
  });
}

/**
 * Create system tray
 */
function createTray(): void {
  // Create tray icon (using a simple colored square for now)
  const icon = nativeImage.createEmpty();
  // In production, use a proper icon file
  
  tray = new Tray(icon);
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Voiced', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Start Recording', click: () => startRecording() },
    { label: 'Stop Recording', click: () => stopRecording() },
    { type: 'separator' },
    { label: 'Settings', click: () => {
      mainWindow?.show();
      mainWindow?.webContents.send('navigate', '/settings');
    }},
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]);
  
  tray.setToolTip('Voiced');
  tray.setContextMenu(contextMenu);
  
  tray.on('click', () => {
    mainWindow?.show();
  });
}

/**
 * Register global hotkey
 */
function registerHotkey(): void {
  // Unregister previous hotkey if any
  globalShortcut.unregisterAll();
  
  const hotkey = currentSettings.hotkey;
  
  const success = globalShortcut.register(hotkey, () => {
    if (currentSettings.hotkeyMode === 'toggle') {
      if (isRecording) {
        stopRecording();
      } else {
        startRecording();
      }
    } else {
      // Push-to-talk: start on press, handled separately for release
      if (!isRecording) {
        startRecording();
      }
    }
  });
  
  if (!success) {
    console.error('Failed to register global hotkey:', hotkey);
  }
}

/**
 * Start recording
 */
async function startRecording(): Promise<void> {
  console.log('startRecording called, state:', { isRecording, hasAudioRecorder: !!audioRecorder, hasAsrProvider: !!asrProvider });
  
  if (isRecording || !audioRecorder || !asrProvider) {
    console.log('startRecording aborted - missing dependencies');
    return;
  }
  
  // Get the currently active window info
  const activeWindow = await getActiveWindow();
  
  // Determine if we should use coding mode
  let codingMode = currentSettings.defaultCodingMode;
  if (activeWindow && currentSettings.autoCodingModeApps.some(app => 
    activeWindow.appName.toLowerCase().includes(app.toLowerCase())
  )) {
    codingMode = true;
  }
  
  // Determine style based on active app
  let style = currentSettings.defaultStyle;
  if (activeWindow && styles) {
    const appStyle = styles.findForApp(activeWindow.appName);
    if (appStyle) {
      style = appStyle.style;
    }
  }
  
  // Update refinement pipeline settings
  if (refinementPipeline && dictionary && snippets) {
    refinementPipeline.setOptions({
      codingMode,
      style,
      customDictionary: dictionary.getAll(),
      snippets: snippets.getAll()
    });
  }
  
  isRecording = true;
  recordingStartTime = Date.now();
  
  // Save current clipboard contents
  savedClipboard = {
    text: clipboard.readText(),
    image: clipboard.readImage().isEmpty() ? undefined : clipboard.readImage().toPNG()
  };
  
  // Show overlay
  overlayWindow?.show();
  overlayWindow?.webContents.send('recording-state', {
    isRecording: true,
    codingMode,
    appName: activeWindow?.appName
  });
  
  // Notify main window
  mainWindow?.webContents.send('recording-state', {
    isRecording: true,
    codingMode,
    appName: activeWindow?.appName
  });
  
  // Start audio recording
  try {
    await audioRecorder.start();
    
    // Start ASR streaming
    await asrProvider.startStreaming(
      (partial) => {
        // Send partial transcript to overlay
        overlayWindow?.webContents.send('partial-transcript', partial);
        mainWindow?.webContents.send('partial-transcript', partial);
      },
      (result) => {
        // Final result handled in stopRecording
      },
      (error) => {
        console.error('ASR error:', error);
        overlayWindow?.webContents.send('asr-error', error.message);
      }
    );
    
    // Send audio chunks to ASR
    audioRecorder.onAudioData((chunk) => {
      asrProvider?.sendAudioChunk(chunk);
      
      // Update recording timer
      const duration = Date.now() - recordingStartTime;
      overlayWindow?.webContents.send('recording-timer', duration);
      mainWindow?.webContents.send('recording-timer', duration);
    });
    
  } catch (error) {
    console.error('Failed to start recording:', error);
    isRecording = false;
    // Reset UI state on error
    mainWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    overlayWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    mainWindow?.webContents.send('asr-error', (error as Error).message);
    overlayWindow?.hide();
  }
}

/**
 * Stop recording and process transcription
 */
async function stopRecording(): Promise<void> {
  if (!isRecording) {
    return;
  }
  
  // Guard against missing dependencies but still reset state
  if (!audioRecorder || !asrProvider) {
    isRecording = false;
    mainWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    overlayWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    overlayWindow?.hide();
    return;
  }
  
  isRecording = false;
  const duration = Date.now() - recordingStartTime;
  
  // Stop audio recording
  audioRecorder.stop();
  
  // Get the active window before we do anything
  const activeWindow = await getActiveWindow();
  
  // Update overlay and main window state
  overlayWindow?.webContents.send('recording-state', {
    isRecording: false,
    processing: true
  });
  mainWindow?.webContents.send('recording-state', {
    isRecording: false,
    processing: true
  });
  
  try {
    // Stop ASR streaming and get result
    const result = await asrProvider.stopStreaming();
    
    if (result && result.text) {
      // Refine the text
      let refinedText = result.text;
      if (refinementPipeline) {
        const refined = refinementPipeline.refine(result.text);
        refinedText = refined.refinedText;
      }
      
      // Insert text into active app
      if (textInjector && activeWindow) {
        await textInjector.insertText(refinedText);
        
        // Show success notification
        overlayWindow?.webContents.send('insert-success', {
          appName: activeWindow.appName,
          text: refinedText
        });
        
        // Record metrics if not in privacy mode
        if (!currentSettings.privacyMode && metrics) {
          metrics.record(
            activeWindow.appName,
            activeWindow.windowTitle || '',
            refinedText,
            duration
          );
        }
        
        // Save transcript if not in privacy mode
        if (!currentSettings.privacyMode && storage) {
          storage.saveTranscript(result.text, refinedText, activeWindow.appName);
        }
      }
      
      // Notify main window
      mainWindow?.webContents.send('transcription-complete', {
        original: result.text,
        refined: refinedText,
        appName: activeWindow?.appName,
        duration
      });
    }
  } catch (error) {
    console.error('Failed to process transcription:', error);
    overlayWindow?.webContents.send('asr-error', (error as Error).message);
    mainWindow?.webContents.send('asr-error', (error as Error).message);
  } finally {
    // Reset recording state in UI
    mainWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    overlayWindow?.webContents.send('recording-state', { isRecording: false, processing: false });
    
    // Restore clipboard
    if (savedClipboard) {
      if (savedClipboard.text) {
        clipboard.writeText(savedClipboard.text);
      } else if (savedClipboard.image) {
        clipboard.writeImage(nativeImage.createFromBuffer(savedClipboard.image));
      }
      savedClipboard = null;
    }
    
    // Hide overlay after a delay
    setTimeout(() => {
      overlayWindow?.hide();
    }, 2000);
  }
}

/**
 * Set up IPC handlers
 */
function setupIpcHandlers(): void {
  // Get settings
  ipcMain.handle('get-settings', () => currentSettings);
  
  // Update settings
  ipcMain.handle('update-settings', async (_, updates: Partial<Settings>) => {
    currentSettings = { ...currentSettings, ...updates };
    storage?.setSettings(updates);
    
    // Update metrics privacy mode
    if (updates.privacyMode !== undefined) {
      metrics?.setPrivacyMode(updates.privacyMode);
    }
    
    // Re-register hotkey if changed
    if (updates.hotkey || updates.hotkeyMode) {
      registerHotkey();
    }
    
    // Re-initialize ASR if provider changed
    if (updates.asrProvider) {
      await initializeAsrProvider();
    }
    
    return currentSettings;
  });
  
  // Save API key
  ipcMain.handle('save-api-key', async (_, { provider, apiKey }) => {
    try {
      const keytar = require('keytar');
      console.log('Saving API key for provider:', provider);
      await keytar.setPassword('voiced', `${provider}-key`, apiKey);
      console.log('API key saved successfully');
      await initializeAsrProvider();
      console.log('ASR provider initialized, available:', !!asrProvider);
      return true;
    } catch (error) {
      console.error('Failed to save API key:', error);
      return false;
    }
  });
  
  // Get API key (masked)
  ipcMain.handle('get-api-key-status', async (_, provider) => {
    try {
      const keytar = require('keytar');
      const key = await keytar.getPassword('voiced', `${provider}-key`);
      console.log('API key status for', provider, ':', !!key);
      return { hasKey: !!key };
    } catch (error) {
      console.error('Failed to get API key status:', error);
      return { hasKey: false };
    }
  });
  
  // Dictionary operations
  ipcMain.handle('dictionary-get-all', () => dictionary?.getAll() || []);
  ipcMain.handle('dictionary-add', (_, { term, correction, caseSensitive }) => 
    dictionary?.add(term, correction, caseSensitive));
  ipcMain.handle('dictionary-update', (_, { id, updates }) => 
    dictionary?.update(id, updates));
  ipcMain.handle('dictionary-remove', (_, id) => dictionary?.remove(id));
  ipcMain.handle('dictionary-import', (_, data) => dictionary?.import(data));
  ipcMain.handle('dictionary-export', () => dictionary?.export());
  
  // Snippets operations
  ipcMain.handle('snippets-get-all', () => snippets?.getAll() || []);
  ipcMain.handle('snippets-add', (_, { cuePhrase, expandedText }) => 
    snippets?.add(cuePhrase, expandedText));
  ipcMain.handle('snippets-update', (_, { id, updates }) => 
    snippets?.update(id, updates));
  ipcMain.handle('snippets-remove', (_, id) => snippets?.remove(id));
  ipcMain.handle('snippets-import', (_, data) => snippets?.import(data));
  ipcMain.handle('snippets-export', () => snippets?.export());
  
  // Styles operations
  ipcMain.handle('styles-get-all', () => styles?.getAll() || []);
  ipcMain.handle('styles-add', (_, { appName, style, customPrompt }) => 
    styles?.add(appName, style, customPrompt));
  ipcMain.handle('styles-update', (_, { id, updates }) => 
    styles?.update(id, updates));
  ipcMain.handle('styles-remove', (_, id) => styles?.remove(id));
  
  // Metrics operations
  ipcMain.handle('metrics-get-summary', () => metrics?.getSummary());
  ipcMain.handle('metrics-get-daily-stats', (_, days) => metrics?.getDailyStats(days));
  ipcMain.handle('metrics-clear', () => metrics?.clearAll());
  
  // Recording controls
  ipcMain.handle('start-recording', () => startRecording());
  ipcMain.handle('stop-recording', () => stopRecording());
  ipcMain.handle('get-recording-state', () => ({ isRecording }));
  
  // ASR status
  ipcMain.handle('get-asr-status', async () => ({
    available: asrProvider ? await asrProvider.isAvailable() : false,
    provider: currentSettings.asrProvider
  }));
  
  // App info
  ipcMain.handle('get-app-version', () => app.getVersion());
  ipcMain.handle('get-platform', () => process.platform);
}

// App lifecycle
app.whenReady().then(async () => {
  await initializeServices();
  createMainWindow();
  createOverlayWindow();
  createTray();
  registerHotkey();
  setupIpcHandlers();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  storage?.close();
});

// Handle second instance
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}
