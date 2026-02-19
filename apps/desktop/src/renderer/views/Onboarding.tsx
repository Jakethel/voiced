import React, { useState } from 'react';
import { useApp } from '../context/AppContext';

type OnboardingStep = 'welcome' | 'hotkey' | 'asr' | 'privacy' | 'ready';

interface OnboardingProps {
  onComplete?: () => void;
}

const HOTKEY_OPTIONS = [
  { label: 'Ctrl+Shift+V', value: 'CommandOrControl+Shift+V', description: 'Recommended default' },
  { label: 'Ctrl+Shift+Space', value: 'CommandOrControl+Shift+Space', description: 'Alternative option' },
  { label: 'F9', value: 'F9', description: 'Simple single key' },
];

export function Onboarding({ onComplete }: OnboardingProps) {
  const { updateSettings, platform } = useApp();
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [selectedHotkey, setSelectedHotkey] = useState(HOTKEY_OPTIONS[0].value);
  const [hotkeyMode, setHotkeyMode] = useState<'toggle' | 'push-to-talk'>('toggle');
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyError, setApiKeyError] = useState('');
  const [saving, setSaving] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);

  const handleNext = async () => {
    if (step === 'welcome') {
      setStep('hotkey');
    } else if (step === 'hotkey') {
      setStep('asr');
    } else if (step === 'asr') {
      if (!apiKey.trim()) {
        setApiKeyError('API key is required');
        return;
      }
      
      setSaving(true);
      try {
        await window.voiced.saveApiKey('whisper-api', apiKey.trim());
        setStep('privacy');
      } catch (error) {
        setApiKeyError('Failed to save API key');
      } finally {
        setSaving(false);
      }
    } else if (step === 'privacy') {
      setStep('ready');
    } else if (step === 'ready') {
      // Save all settings and complete onboarding
      updateSettings({
        hotkey: selectedHotkey,
        hotkeyMode,
        privacyMode,
        onboardingComplete: true,
      });
      onComplete?.();
    }
  };

  const handleSkipApiKey = () => {
    setStep('privacy');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        {/* Progress indicator */}
        <div className="flex justify-center gap-2 mb-8">
          {['welcome', 'hotkey', 'asr', 'privacy', 'ready'].map((s, i) => (
            <div
              key={s}
              className={`w-2 h-2 rounded-full transition-colors ${
                ['welcome', 'hotkey', 'asr', 'privacy', 'ready'].indexOf(step) >= i
                  ? 'bg-primary-600'
                  : 'bg-gray-300 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          {/* Welcome Step */}
          {step === 'welcome' && (
            <div className="text-center">
              <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <MicIcon className="w-10 h-10 text-primary-600" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                Welcome to Voiced
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto">
                Your universal voice dictation assistant. Speak naturally and let AI refine your words 
                before typing them into any app.
              </p>
              <ul className="text-left space-y-3 mb-8 max-w-sm mx-auto">
                <FeatureItem>Global hotkey to dictate from anywhere</FeatureItem>
                <FeatureItem>AI-powered speech recognition</FeatureItem>
                <FeatureItem>Smart text refinement with filler removal</FeatureItem>
                <FeatureItem>Coding mode for developers</FeatureItem>
                <FeatureItem>Personal dictionary and snippets</FeatureItem>
              </ul>
              <button onClick={handleNext} className="btn btn-primary btn-lg w-full">
                Get Started
              </button>
            </div>
          )}

          {/* Hotkey Step */}
          {step === 'hotkey' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Choose Your Hotkey
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                This key combination will start and stop voice recording from anywhere.
              </p>

              <div className="space-y-3 mb-6">
                {HOTKEY_OPTIONS.map(option => (
                  <label
                    key={option.value}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      selectedHotkey === option.value
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hotkey"
                      checked={selectedHotkey === option.value}
                      onChange={() => setSelectedHotkey(option.value)}
                      className="w-5 h-5"
                    />
                    <div>
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {option.label}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {option.description}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Recording mode:
                </p>
                <div className="flex gap-4">
                  <label className={`flex-1 p-4 rounded-xl border-2 cursor-pointer text-center transition-colors ${
                    hotkeyMode === 'toggle'
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}>
                    <input
                      type="radio"
                      name="mode"
                      checked={hotkeyMode === 'toggle'}
                      onChange={() => setHotkeyMode('toggle')}
                      className="sr-only"
                    />
                    <span className="font-medium text-gray-900 dark:text-white block">Toggle</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Press to start/stop</span>
                  </label>
                  <label className={`flex-1 p-4 rounded-xl border-2 cursor-pointer text-center transition-colors ${
                    hotkeyMode === 'push-to-talk'
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}>
                    <input
                      type="radio"
                      name="mode"
                      checked={hotkeyMode === 'push-to-talk'}
                      onChange={() => setHotkeyMode('push-to-talk')}
                      className="sr-only"
                    />
                    <span className="font-medium text-gray-900 dark:text-white block">Push-to-talk</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">Hold to record</span>
                  </label>
                </div>
              </div>

              <button onClick={handleNext} className="btn btn-primary btn-lg w-full">
                Continue
              </button>
            </div>
          )}

          {/* ASR Setup Step */}
          {step === 'asr' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Speech Recognition Setup
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Voiced uses OpenAI's Whisper API for accurate speech recognition.
              </p>

              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-6">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">How to get an API key:</h3>
                <ol className="text-sm text-gray-600 dark:text-gray-400 space-y-1 list-decimal list-inside">
                  <li>Go to <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener" className="text-primary-600 hover:underline">platform.openai.com/api-keys</a></li>
                  <li>Create an account or log in</li>
                  <li>Create a new API key</li>
                  <li>Copy and paste it below</li>
                </ol>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  OpenAI API Key
                </label>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => {
                      setApiKey(e.target.value);
                      setApiKeyError('');
                    }}
                    placeholder="sk-..."
                    className={`input pr-10 ${apiKeyError ? 'border-red-500' : ''}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showApiKey ? <EyeOffIcon /> : <EyeIcon />}
                  </button>
                </div>
                {apiKeyError && (
                  <p className="mt-2 text-sm text-red-600 dark:text-red-400">{apiKeyError}</p>
                )}
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">
                Your API key is stored securely in your system's keychain and never sent anywhere except OpenAI.
              </p>

              <div className="flex gap-3">
                <button onClick={handleSkipApiKey} className="btn btn-secondary flex-1">
                  Skip for Now
                </button>
                <button onClick={handleNext} disabled={saving} className="btn btn-primary flex-1">
                  {saving ? 'Saving...' : 'Continue'}
                </button>
              </div>
            </div>
          )}

          {/* Privacy Step */}
          {step === 'privacy' && (
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                Privacy Settings
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Choose how your data is handled. You can change this anytime in settings.
              </p>

              <div className="space-y-4 mb-8">
                <label
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                    !privacyMode
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="privacy"
                    checked={!privacyMode}
                    onChange={() => setPrivacyMode(false)}
                    className="w-5 h-5 mt-0.5"
                  />
                  <div>
                    <span className="font-semibold text-gray-900 dark:text-white block">
                      Standard Mode
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      Store transcripts locally to improve suggestions and track your usage metrics.
                      All data stays on your device.
                    </span>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                    privacyMode
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="privacy"
                    checked={privacyMode}
                    onChange={() => setPrivacyMode(true)}
                    className="w-5 h-5 mt-0.5"
                  />
                  <div>
                    <span className="font-semibold text-gray-900 dark:text-white block">
                      Privacy Mode
                    </span>
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      Zero data retention. No audio, transcripts, or metrics are stored.
                      Perfect for sensitive content.
                    </span>
                  </div>
                </label>
              </div>

              {platform === 'darwin' && (
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 mb-6">
                  <h3 className="font-medium text-amber-800 dark:text-amber-400 mb-1">
                    Permissions Required
                  </h3>
                  <p className="text-sm text-amber-700 dark:text-amber-500">
                    After setup, you'll need to grant Microphone and Accessibility permissions in 
                    System Settings → Privacy & Security.
                  </p>
                </div>
              )}

              <button onClick={handleNext} className="btn btn-primary btn-lg w-full">
                Continue
              </button>
            </div>
          )}

          {/* Ready Step */}
          {step === 'ready' && (
            <div className="text-center">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckIcon className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                You're All Set!
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-8">
                Press <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm font-mono">
                  {selectedHotkey.replace('CommandOrControl', platform === 'darwin' ? '⌘' : 'Ctrl')}
                </kbd> 
                {' '}from anywhere to start dictating.
              </p>

              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 mb-8 text-left">
                <h3 className="font-medium text-gray-900 dark:text-white mb-2">Quick tips:</h3>
                <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
                  <li className="flex gap-2">
                    <span className="text-primary-600">•</span>
                    Say "new line" or "new paragraph" for formatting
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary-600">•</span>
                    Say "scratch that" to undo the last sentence
                  </li>
                  <li className="flex gap-2">
                    <span className="text-primary-600">•</span>
                    Add snippets for frequently used phrases
                  </li>
                </ul>
              </div>

              <button onClick={handleNext} className="btn btn-primary btn-lg w-full">
                Start Using Voiced
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-gray-600 dark:text-gray-400">
      <div className="w-5 h-5 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0">
        <CheckIcon className="w-3 h-3 text-primary-600" />
      </div>
      {children}
    </li>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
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
