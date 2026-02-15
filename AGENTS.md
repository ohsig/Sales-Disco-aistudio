# Sales-Disco Agent Context

This document provides essential context for AI agents working with the Sales-Disco codebase.

---

## Project Overview

Sales-Disco is an AI-powered sales discovery call simulator that helps sales professionals practice and improve their discovery skills through realistic conversations with AI-generated prospects.

**Core Features:**
- Real-time voice-based discovery call simulation using Gemini Live API
- Text-based practice mode as an alternative
- 32+ pre-configured ICP (Ideal Customer Profile) presets
- MEDDPIC-based feedback and scoring
- Session transcript capture and analysis

---

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 6 |
| AI Backend | Google Gemini AI (gemini-3-flash-preview, gemini-3-pro-preview, gemini-2.5-flash-native-audio) |
| Voice | Web Audio API + Gemini Live API |
| Styling | Tailwind CSS |
| Testing | Vitest + Testing Library |

---

## Project Structure

```
Sales-Disco/
├── components/          # React components
│   ├── App.tsx         # Main app with mode routing
│   ├── ChatInterface.tsx   # Voice/text chat interface with session management
│   ├── FeedbackPanel.tsx   # MEDDPIC analysis display
│   └── PresetSelector.tsx  # ICP preset selection
├── services/           # Business logic
│   ├── geminiService.ts    # Gemini API integration (text, voice, feedback, summarization)
│   └── sessionManager.ts   # Voice session lifecycle and auto-reconnect logic
├── data/               # Static data
│   └── presets.ts      # 32 ICP preset configurations
├── src/__tests__/      # Test files
│   ├── setup.ts        # Test setup and mocks
│   └── sessionManager.test.ts  # Session management tests
├── types.ts            # TypeScript interfaces
├── index.html          # Entry point
├── vite.config.ts      # Vite configuration
├── vitest.config.ts    # Vitest configuration
└── package.json        # Dependencies and scripts
```

---

## Build & Development

### Environment Variables
```bash
API_KEY=your_gemini_api_key  # Required for Gemini AI
```

### Commands
```bash
npm install          # Install dependencies
npm run dev          # Start dev server (http://localhost:5173)
npm run build        # Production build
npm run preview      # Preview production build
npm run test         # Run tests once
npm run test:watch   # Run tests in watch mode
```

---

## Key Files

### `services/geminiService.ts`
Core Gemini AI integration:
- `createSimulationChat()` - Text-based chat session
- `connectToLiveSession()` - Voice-based live session with audio
- `generateFeedback()` - MEDDPIC analysis generation
- `summarizeConversation()` - Compress conversation for session continuity
- Audio encoding/decoding utilities

### `services/sessionManager.ts`
Voice session lifecycle management:
- `SessionTimer` class - Tracks elapsed time, triggers warnings and reconnects
- `getSessionPhase()` - Returns 'active', 'warning', or 'reconnecting'
- `formatRemainingTime()` - Formats countdown timer
- `generateHistorySummary()` - Creates transcript for context preservation
- Constants: `SESSION_LIMIT` (180s), `WARNING_TIME` (150s), `RECONNECT_TIME` (170s)

### `components/ChatInterface.tsx`
Main chat interface with:
- Voice mode with real-time audio streaming
- Text mode with standard chat
- Auto-reconnect at 2:50 to handle 3-minute API limit
- Session timer with warning display
- Notification toasts for session status

### `data/presets.ts`
32 ICP configurations including:
- Various industries (Tech, Finance, Healthcare, etc.)
- Different personas (CISO, VP Engineering, Head of Data, etc.)
- Custom lexicons and objection libraries per persona

---

## Session Management

### 3-Minute Live API Limitation

The Google Gemini Live API has a 3-minute session limit. Sales-Disco handles this with:

1. **Proactive Warning** (2:30): Yellow notification appears, timer shows countdown
2. **Auto-Reconnect** (2:50): 
   - Current session gracefully closed
   - Conversation summarized for context
   - New session started with history context
   - User sees "Session refreshed" notification
3. **Fallback to Text Mode**: If reconnection fails 3 times, falls back to text mode

### Session States

| State | Description |
|-------|-------------|
| `active` | Normal operation (0-150s) |
| `warning` | Approaching limit (150-170s) |
| `reconnecting` | Auto-reconnect in progress |
| `refreshed` | Successfully reconnected |
| `failed` | Reconnection failed |

---

## Coding Conventions

### Documentation Requirements
**All changes to the codebase must be documented in AGENTS.md.** This includes:
- New files or directories added to the project
- New dependencies or dev dependencies
- New npm scripts
- Changes to the tech stack
- New features or capabilities
- Configuration changes
- Updates to build/test/deploy processes

When completing any task, update the relevant sections:
- **Tech Stack** - New technologies or tools
- **Project Structure** - New files or directories
- **Build & Development** - New commands or environment variables
- **Key Files** - New important files or significant changes to existing ones
- **Quick Reference** - New common tasks

### TypeScript
- Functional components with React hooks
- Interfaces for all props and state
- Enums for fixed value sets (e.g., `AppMode`)

### Naming
- Components: PascalCase (`ChatInterface.tsx`)
- Services: camelCase (`geminiService.ts`)
- Types: PascalCase interfaces (`SimulationConfig`)

### Audio
- Input: 16kHz PCM
- Output: 24kHz PCM
- Uses Web Audio API `ScriptProcessorNode` for real-time processing

---

## Testing

### Framework
- **Vitest** - Fast, Vite-native test runner
- **Testing Library** - React component testing
- **jsdom** - Browser environment simulation

### Test Structure
```
src/__tests__/
├── setup.ts              # Global mocks (AudioContext, mediaDevices)
└── sessionManager.test.ts # Session management unit tests (26 tests)
```

### Running Tests
```bash
npm run test          # Single run
npm run test:watch    # Watch mode
```

### Writing New Tests
- Place tests in `src/__tests__/`
- Name files `*.test.ts` or `*.test.tsx`
- Use fake timers for time-dependent tests
- Mock browser APIs in `setup.ts`

---

## Known Limitations

- **Voice Mode**: Requires browser with Web Audio API support
- **API Keys**: Must be provided via environment variable
- **3-Minute Limit**: Handled via auto-reconnect (see Session Management)

---

## Quick Reference

| Task | Location |
|------|----------|
| Add new ICP preset | `data/presets.ts` |
| Modify AI behavior | `services/geminiService.ts` (system instruction) |
| Change session timing | `services/sessionManager.ts` (constants) |
| Add UI component | `components/` |
| Add new tests | `src/__tests__/*.test.ts(x)` |
| Configure test mocks | `src/__tests__/setup.ts` |
