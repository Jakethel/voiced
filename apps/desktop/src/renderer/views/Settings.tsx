import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

const HOTKEY_PRESETS = [
  { label: 'Ctrl+Shift+V', value: 'CommandOrControl+Shift+V' },
  { label: 'Ctrl+Shift+Space', value: 'CommandOrControl+Shift+Space' },
  { label: 'Ctrl+Alt+V', value: 'CommandOrControl+Alt+V' },
  { label: 'F9', value: 'F9' },
  { label: 'F10', value: 'F10' },
];

const CODING_APPS_PRESETS = [
  'Code', 'Visual Studio Code', 'Cursor', 'Terminal', 'iTerm',
  'cmd', 'powershell', 'Windows Terminal', 'Sublime Text',
  'WebStorm', 'PyCharm', 'IntelliJ IDEA'
];

export function Settings() {
  const { settings, updateSettings, platform } = useApp();
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiKeyStatus, setApiKeyStatus] = useState<'saved' | 'error' | null>(null);
  const [newCodingApp, setNewCodingApp] = useState('');

  if (!settings) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) return;
    
    setSaving(true);
    try {
      await window.voiced.saveApiKey('whisper-api', apiKey);
      setApiKeyStatus('saved');
      setApiKey('');
      setTimeout(() => setApiKeyStatus(null), 3000);
    } catch (error) {
      setApiKeyStatus('error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCodingApp = () => {
    if (!newCodingApp.trim()) return;
    
    const updated = [...settings.autoCodingModeApps, newCodingApp.trim()];
    updateSettings({ autoCodingModeApps: updated });
    setNewCodingApp('');
  };

  const handleRemoveCodingApp = (app: string) => {
    const updated = settings.autoCodingModeApps.filter(a => a !== app);
    updateSettings({ autoCodingModeApps: updated });
  };

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Settings</h1>

      {/* Hotkey Settings */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Hotkey</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Global Hotkey
            </label>
            <div className="flex gap-2">
              {HOTKEY_PRESETS.map(preset => (
                <button
                  key={preset.value}
                  onClick={() => updateSettings({ hotkey: preset.value })}
                  className={`px-3 py-2 rounded-lg text-sm transition-colors ${
                    settings.hotkey === preset.value
                      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 ring-2 ring-primary-500'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Mode
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="hotkeyMode"
                  checked={settings.hotkeyMode === 'toggle'}
                  onChange={() => updateSettings({ hotkeyMode: 'toggle' })}
                  className="w-4 h-4"
                />
                <span className="text-gray-700 dark:text-gray-300">Toggle (press to start/stop)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="hotkeyMode"
                  checked={settings.hotkeyMode === 'push-to-talk'}
                  onChange={() => updateSettings({ hotkeyMode: 'push-to-talk' })}
                  className="w-4 h-4"
                />
                <span className="text-gray-700 dark:text-gray-300">Push-to-talk (hold to record)</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      {/* ASR Settings */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Speech Recognition</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Provider
            </label>
            <select
              value={settings.asrProvider}
              onChange={(e) => updateSettings({ asrProvider: e.target.value as any })}
              className="input w-full max-w-xs"
            >
              <option value="whisper-api">OpenAI Whisper API</option>
              <option value="whisper-local" disabled>Local Whisper (coming soon)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              API Key
            </label>
            <div className="flex gap-2 max-w-md">
              <div className="relative flex-1">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showApiKey ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              <button
                onClick={handleSaveApiKey}
                disabled={!apiKey.trim() || saving}
                className="btn btn-primary"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
            {apiKeyStatus === 'saved' && (
              <p className="mt-2 text-sm text-green-600 dark:text-green-400">API key saved securely!</p>
            )}
            {apiKeyStatus === 'error' && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">Failed to save API key</p>
            )}
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener" className="text-primary-600 hover:underline">OpenAI Platform</a>
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Settings */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Privacy</h2>
        
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.privacyMode}
              onChange={(e) => updateSettings({ privacyMode: e.target.checked })}
              className="w-5 h-5 mt-0.5 rounded"
            />
            <div>
              <span className="font-medium text-gray-900 dark:text-white block">Privacy Mode</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                When enabled, no audio or transcripts are stored locally. Metrics are also disabled.
              </span>
            </div>
          </label>
        </div>
      </section>

      {/* Refinement Settings */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Text Refinement</h2>
        
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableLlmPolish}
              onChange={(e) => updateSettings({ enableLlmPolish: e.target.checked })}
              className="w-5 h-5 mt-0.5 rounded"
            />
            <div>
              <span className="font-medium text-gray-900 dark:text-white block">LLM Polish</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Use AI to further polish and improve transcriptions. Requires additional API calls.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Default Style
            </label>
            <select
              value={settings.defaultStyle}
              onChange={(e) => updateSettings({ defaultStyle: e.target.value as any })}
              className="input w-full max-w-xs"
            >
              <option value="neutral">Neutral</option>
              <option value="formal">Formal</option>
              <option value="casual">Casual</option>
              <option value="technical">Technical</option>
            </select>
          </div>
        </div>
      </section>

      {/* Coding Mode Settings */}
      <section className="card p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Coding Mode</h2>
        
        <div className="space-y-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.defaultCodingMode}
              onChange={(e) => updateSettings({ defaultCodingMode: e.target.checked })}
              className="w-5 h-5 mt-0.5 rounded"
            />
            <div>
              <span className="font-medium text-gray-900 dark:text-white block">Enable by Default</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                Always use coding mode. Preserves technical terms and formatting.
              </span>
            </div>
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Auto-enable for these apps
            </label>
            <div className="flex flex-wrap gap-2 mb-3">
              {settings.autoCodingModeApps.map(app => (
                <span
                  key={app}
                  className="flex items-center gap-1 px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg text-sm"
                >
                  {app}
                  <button
                    onClick={() => handleRemoveCodingApp(app)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                value={newCodingApp}
                onChange={(e) => setNewCodingApp(e.target.value)}
                placeholder="Add app name..."
                className="input flex-1"
                onKeyDown={(e) => e.key === 'Enter' && handleAddCodingApp()}
              />
              <button onClick={handleAddCodingApp} className="btn btn-secondary">Add</button>
            </div>
          </div>
        </div>
      </section>

      {/* Permissions (platform-specific) */}
      <section className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Permissions</h2>
        
        {platform === 'darwin' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Voiced needs the following permissions to work properly on macOS:
            </p>
            <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li><strong>Accessibility</strong> - To detect the active window and simulate keyboard input</li>
              <li><strong>Microphone</strong> - To record your voice for transcription</li>
            </ul>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Go to <strong>System Settings → Privacy & Security</strong> to grant these permissions.
            </p>
          </div>
        )}
        
        {platform === 'win32' && (
          <div className="space-y-3">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Voiced needs the following permissions to work properly on Windows:
            </p>
            <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <li><strong>Microphone</strong> - To record your voice for transcription</li>
            </ul>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Go to <strong>Settings → Privacy → Microphone</strong> to grant access.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
    </svg>
  );
}
