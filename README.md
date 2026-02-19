# Voiced

A cross-platform desktop application for universal voice dictation with AI-powered refinement. Speak naturally and let Voiced transcribe, refine, and type your words into any focused application.

## Features

- **Universal Dictation**: Global hotkey triggers voice recording from anywhere on your system
- **AI Transcription**: Accurate speech-to-text using OpenAI Whisper API
- **Smart Refinement**: 
  - Automatic filler word removal (um, uh, like, you know)
  - Auto-punctuation and capitalization
  - Voice commands (new line, period, scratch that)
  - Backtracking support (delete last word/sentence)
- **Coding Mode**: Preserves technical terms, converts to camelCase/snake_case
- **Personalization**:
  - Custom dictionary for corrections (e.g., "react" → "React")
  - Snippets for frequently used phrases (e.g., "my email" → "john@example.com")
  - Per-app style rules (formal for email, casual for Slack)
- **Privacy Mode**: Zero data retention option for sensitive content
- **Usage Metrics**: Local dashboard tracking words dictated, time saved, and more

## Requirements

- **Operating System**: Windows 10+ or macOS 12+
- **Node.js**: v18 or higher
- **OpenAI API Key**: Required for Whisper API transcription

### Platform-Specific Requirements

#### macOS
- Grant Accessibility permission (for key simulation)
- Grant Microphone permission

#### Windows
- Grant Microphone permission

## Installation

### From Source

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/voiced.git
   cd voiced
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the packages:
   ```bash
   npm run build
   ```

4. Start the desktop app in development mode:
   ```bash
   npm run dev:desktop
   ```

### Pre-built Releases

Download the latest release for your platform from the [Releases](https://github.com/yourusername/voiced/releases) page.

## Configuration

### API Key Setup

1. Get an OpenAI API key from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. During onboarding, enter your API key when prompted
3. The key is stored securely in your system's keychain (Keychain on macOS, Credential Manager on Windows)

### Environment Variables

For development, you can set environment variables in a `.env` file:

```env
# OpenAI API key (optional, can be set via UI)
OPENAI_API_KEY=sk-...

# Enable debug logging
DEBUG=true
```

### Hotkey Configuration

Default: `Ctrl+Shift+V` (Windows) / `⌘+Shift+V` (macOS)

You can change the hotkey in Settings. Available presets:
- `Ctrl+Shift+V` / `⌘+Shift+V`
- `Ctrl+Shift+Space` / `⌘+Shift+Space`
- `Ctrl+Alt+V` / `⌘+Alt+V`
- `F9`
- `F10`

## Usage

### Basic Dictation

1. Focus any text field in any application
2. Press the global hotkey to start recording
3. Speak naturally
4. Press the hotkey again to stop (toggle mode) or release the key (push-to-talk mode)
5. Your refined text is automatically typed into the focused field

### Voice Commands

| Command | Action |
|---------|--------|
| "new line" | Insert line break |
| "new paragraph" | Insert double line break |
| "period" / "full stop" | Insert `.` |
| "comma" | Insert `,` |
| "question mark" | Insert `?` |
| "exclamation point" | Insert `!` |
| "scratch that" | Delete last sentence |
| "delete that" | Delete last word |

### Coding Mode

When coding mode is enabled (automatically in IDEs, or manually):

| Say | Result |
|-----|--------|
| "camel case user profile data" | `userProfileData` |
| "snake case get user data" | `get_user_data` |
| "const my variable equals..." | Preserves coding keywords |

### Snippets

Create shortcuts for frequently used text:
- "my email" → `john@example.com`
- "meeting invite" → Multi-line calendar invite template
- "signature" → Your email signature

## Project Structure

```
voiced/
├── apps/
│   └── desktop/          # Electron desktop application
│       └── src/
│           ├── main/     # Electron main process
│           └── renderer/ # React frontend
├── packages/
│   ├── core/             # Core refinement logic
│   │   └── src/
│   │       ├── refinement.ts  # Text refinement pipeline
│   │       ├── dictionary.ts  # Custom corrections
│   │       ├── snippets.ts    # Text snippets
│   │       ├── styles.ts      # Per-app style rules
│   │       ├── metrics.ts     # Usage tracking
│   │       └── storage.ts     # SQLite storage
│   └── asr/              # Speech recognition
│       └── src/
│           ├── whisper-api.ts # OpenAI Whisper provider
│           └── audio-utils.ts # Audio processing
├── package.json          # Root workspace config
└── README.md
```

## Development

### Scripts

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Start desktop app (development)
npm run dev:desktop

# Build desktop app for distribution
npm run build:desktop

# Lint code
npm run lint

# Format code
npm run format
```

### Adding a New ASR Provider

1. Create a new file in `packages/asr/src/` (e.g., `my-provider.ts`)
2. Implement the `AsrProvider` interface:

```typescript
import { AsrProvider, TranscriptionResult, TranscriptionOptions } from './types';

export class MyProvider extends AsrProvider {
  async transcribe(audio: Buffer, options?: TranscriptionOptions): Promise<TranscriptionResult> {
    // Implementation
  }

  async transcribeStream(
    audioStream: ReadableStream<Uint8Array>,
    options?: TranscriptionOptions
  ): Promise<AsyncGenerator<TranscriptionResult>> {
    // Implementation
  }
}
```

3. Register in `packages/asr/src/provider.ts`

### Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## Troubleshooting

### "Permission denied" when using hotkey (macOS)

1. Open System Settings → Privacy & Security → Accessibility
2. Add Voiced to the allowed applications

### Microphone not working

1. Check system permissions:
   - **macOS**: System Settings → Privacy & Security → Microphone
   - **Windows**: Settings → Privacy → Microphone
2. Ensure no other application is using the microphone exclusively

### Text not being inserted

1. Ensure the target application allows clipboard paste
2. Try clicking in the text field before dictating
3. Some applications may require accessibility permissions

### High API costs

- Check your OpenAI usage at [platform.openai.com/usage](https://platform.openai.com/usage)
- Consider enabling "Privacy Mode" to prevent accidental recordings
- Whisper API costs approximately $0.006 per minute of audio

## Privacy

### Data Handling

- **Standard Mode**: Transcripts are stored locally in an encrypted SQLite database
- **Privacy Mode**: No audio or transcripts are stored; only essential runtime data is kept
- **API Communication**: Audio is sent to OpenAI's Whisper API for transcription. See [OpenAI's Privacy Policy](https://openai.com/privacy/)

### Security

- API keys are stored in your system's secure keychain
- Local database is encrypted with AES-256-GCM
- No telemetry or analytics are collected

## License

MIT License - see [LICENSE](LICENSE) for details.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Acknowledgments

- [OpenAI Whisper](https://openai.com/research/whisper) for speech recognition
- [Electron](https://www.electronjs.org/) for cross-platform desktop support
- [React](https://react.dev/) for the user interface
- [Tailwind CSS](https://tailwindcss.com/) for styling
