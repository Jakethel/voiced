// Core types for Voiced

export interface DictionaryEntry {
  id: string;
  term: string;
  correction: string;
  caseSensitive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Snippet {
  id: string;
  cuePhrase: string;
  expandedText: string;
  createdAt: number;
  updatedAt: number;
}

export interface StyleRule {
  id: string;
  appName: string;
  style: 'formal' | 'casual' | 'technical' | 'neutral';
  customPrompt?: string;
  createdAt: number;
  updatedAt: number;
}

export interface UsageMetric {
  id: string;
  timestamp: number;
  appName: string;
  windowTitle: string;
  wordCount: number;
  characterCount: number;
  duration: number; // in milliseconds
}

export interface DailyStats {
  date: string;
  totalWords: number;
  totalSessions: number;
  topApps: { appName: string; wordCount: number }[];
}

export interface RefinementOptions {
  removeFillers: boolean;
  autoPunctuation: boolean;
  formatLists: boolean;
  processBacktracking: boolean;
  processCommands: boolean;
  codingMode: boolean;
  style: 'formal' | 'casual' | 'technical' | 'neutral';
  customDictionary: DictionaryEntry[];
  snippets: Snippet[];
}

export interface RefinementResult {
  originalText: string;
  refinedText: string;
  appliedCorrections: string[];
  expandedSnippets: string[];
  detectedCommands: string[];
}

export interface AppContext {
  appName: string;
  windowTitle: string;
  isCodingApp: boolean;
}

export interface Settings {
  hotkey: string;
  hotkeyMode: 'push-to-talk' | 'toggle';
  asrProvider: 'whisper-api' | 'whisper-local';
  privacyMode: boolean;
  enableLlmPolish: boolean;
  defaultCodingMode: boolean;
  autoCodingModeApps: string[];
  defaultStyle: 'formal' | 'casual' | 'technical' | 'neutral';
  overlayPosition: { x: number; y: number };
  overlayOpacity: number;
}

export const DEFAULT_SETTINGS: Settings = {
  hotkey: 'CommandOrControl+Shift+V',
  hotkeyMode: 'toggle',
  asrProvider: 'whisper-api',
  privacyMode: false,
  enableLlmPolish: false,
  defaultCodingMode: false,
  autoCodingModeApps: ['Code', 'Visual Studio Code', 'Cursor', 'Terminal', 'iTerm', 'cmd', 'powershell', 'Windows Terminal'],
  defaultStyle: 'neutral',
  overlayPosition: { x: 100, y: 100 },
  overlayOpacity: 0.95
};

// Filler words to remove
export const FILLER_WORDS = [
  'um', 'uh', 'uhm', 'er', 'ah', 'like', 'you know', 'i mean', 
  'basically', 'literally', 'actually', 'so yeah', 'kind of', 
  'sort of', 'well', 'right', 'okay so'
];

// Backtracking phrases
export const BACKTRACK_PHRASES = [
  'actually', 'i mean', 'no wait', 'scratch that', 'let me rephrase',
  'correction', 'rather', 'instead'
];

// Voice commands for command mode
export const VOICE_COMMANDS = {
  'new line': '\n',
  'newline': '\n',
  'new paragraph': '\n\n',
  'period': '.',
  'comma': ',',
  'question mark': '?',
  'exclamation mark': '!',
  'exclamation point': '!',
  'colon': ':',
  'semicolon': ';',
  'open parenthesis': '(',
  'close parenthesis': ')',
  'open bracket': '[',
  'close bracket': ']',
  'open brace': '{',
  'close brace': '}',
  'dash': '-',
  'hyphen': '-',
  'underscore': '_',
  'at sign': '@',
  'hash': '#',
  'hashtag': '#',
  'dollar sign': '$',
  'percent': '%',
  'ampersand': '&',
  'asterisk': '*',
  'plus': '+',
  'equals': '=',
  'forward slash': '/',
  'backslash': '\\',
  'pipe': '|',
  'less than': '<',
  'greater than': '>',
  'tab': '\t'
};

// Coding-related terms that should be preserved
export const CODING_TERMS = [
  // Case styles
  'camelCase', 'PascalCase', 'snake_case', 'kebab-case', 'SCREAMING_SNAKE_CASE',
  // Common programming terms
  'API', 'REST', 'GraphQL', 'JSON', 'XML', 'HTML', 'CSS', 'SQL',
  'HTTP', 'HTTPS', 'URL', 'URI', 'UUID', 'GUID',
  'async', 'await', 'const', 'let', 'var', 'function', 'class',
  'interface', 'type', 'enum', 'struct', 'impl',
  'npm', 'yarn', 'pnpm', 'pip', 'cargo', 'maven', 'gradle',
  'git', 'GitHub', 'GitLab', 'Bitbucket',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
  'React', 'Vue', 'Angular', 'Svelte', 'Next.js', 'Nuxt',
  'Node.js', 'Deno', 'Bun', 'Express', 'Fastify',
  'TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Java',
  'localhost', 'stderr', 'stdout', 'stdin',
  'boolean', 'string', 'number', 'integer', 'float', 'double',
  'null', 'undefined', 'nil', 'None', 'void',
  'true', 'false', 'True', 'False'
];
