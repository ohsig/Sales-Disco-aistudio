# AGENTS.md - Sales-Disco (Immuta DiscoLab)

## Project Overview

**Immuta DiscoLab** is an AI-powered sales discovery call simulator designed to help Account Executives (AEs) practice early-stage technical sales conversations. The app simulates realistic prospect interactions using Google's Gemini AI, providing both text and voice-based roleplay with detailed MEDDPICC feedback analysis.

### Core Purpose
- Practice discovery calls with AI-generated prospects
- Develop qualification and objection handling skills
- Receive AI coaching feedback on sales methodology (MEDDPICC)
- Train on realistic enterprise personas across multiple industries

### Target Users
- Technical Sales Representatives / Account Executives at Immuta
- Sales Enablement Teams

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 6 |
| **AI Integration** | Google Gemini AI (`@google/genai`) |
| **Styling** | Tailwind CSS (via CDN in index.html) |
| **Testing** | Vitest + React Testing Library |
| **Package Manager** | npm |

---

## Project Structure

```
Sales-Disco/
├── App.tsx                    # Main application component, state management, routing
├── index.tsx                  # React entry point
├── index.html                 # HTML template with Tailwind CDN
├── types.ts                   # TypeScript interfaces and enums
├── components/
│   ├── SetupForm.tsx          # ICP/Product configuration UI (Phase 1)
│   ├── ChatInterface.tsx      # Live simulation UI with text/voice modes (Phase 2)
│   └── AnalysisView.tsx       # AI feedback and MEDDPICC scorecard (Phase 3)
├── services/
│   ├── geminiService.ts       # All Gemini AI integration (chat, live voice, feedback)
│   └── presets.ts             # Pre-configured ICP personas (16+ profiles)
├── src/__tests__/             # Unit tests
│   ├── setup.ts               # Test setup and mocks
│   ├── App.test.tsx           # App component smoke tests
│   ├── geminiService.test.ts  # Service module export tests
│   └── presets.test.ts        # ICP configuration validation tests
├── icp_profiles/              # Detailed markdown profiles for each persona (reference docs)
│   └── *.md                   # Individual ICP documentation files
├── package.json               # Dependencies and scripts
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite build configuration
├── vitest.config.ts           # Vitest test configuration
└── .env.local                 # Environment variables (GEMINI_API_KEY)
```

---

## Key Files and Their Roles

### `App.tsx`
- **Role**: Root component managing application state and phase transitions
- **State**: `AppMode` enum controls three phases: SETUP → SIMULATION → FEEDBACK
- **Key Logic**: 
  - Randomly selects initial ICP from presets
  - Manages `SimulationConfig` (ICP + Product + Transcripts)
  - Passes session messages to feedback analysis

### `services/geminiService.ts`
- **Role**: Central AI integration layer
- **Models Used**:
  - `gemini-3-flash-preview` - Text-based chat simulation
  - `gemini-3-pro-preview` - Feedback analysis (with thinking budget)
  - `gemini-2.5-flash-native-audio-preview-12-2025` - Live voice sessions
- **Key Functions**:
  - `createSimulationChat()` - Initialize text chat session
  - `connectToLiveSession()` - WebSocket voice connection with audio streaming
  - `sendMessageToAgent()` - Send text messages
  - `generateFeedback()` - Analyze conversation with structured JSON output
  - `generateSystemInstruction()` - Build roleplay prompt from ICP config
- **Audio Utilities**: `encode()`, `decode()`, `decodeAudioData()`, `createBlob()` for PCM audio handling

### `services/presets.ts`
- **Role**: Pre-configured ICP personas for quick setup
- **Contains**: 16+ detailed persona configurations across industries (Pharma, FinServ, Automotive, Defense, Retail, etc.)
- **Each Preset Includes**: name, role, company type, voice, accent, pain points, lexicon, objections, success path

### `types.ts`
- **Role**: Central type definitions
- **Key Types**:
  - `AppMode` - Enum for app phases
  - `ICPConfig` - Prospect persona configuration
  - `SimulationConfig` - Full session configuration
  - `Message` - Chat message structure
  - `FeedbackResult` - AI analysis output
  - `MEDDPICAnalysis` - Sales methodology scorecard

### `components/ChatInterface.tsx`
- **Role**: Live simulation interface
- **Features**:
  - Dual mode: Text chat OR Voice call
  - Real-time audio level monitoring
  - Live transcription display
  - Session timer
  - Message flagging for review

### `components/AnalysisView.tsx`
- **Role**: Post-session AI feedback
- **Features**:
  - Overall score and meeting status
  - Strengths/weaknesses breakdown
  - MEDDPICC scorecard with evidence
  - Motivational quotes during loading

---

## Build & Development

### Prerequisites
- Node.js (v18+ recommended)
- npm
- Google Gemini API key

### Commands

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Run tests once
npm run test

# Run tests in watch mode
npm run test:watch
```

### Environment Setup

Create `.env.local` in the project root:

```env
GEMINI_API_KEY=your_api_key_here
```

The API key is injected via Vite's `define` config as `process.env.API_KEY`.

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
- No strict mode in tsconfig (common for AI Studio exports)

### Component Patterns
- Functional components only (no class components)
- `useState` for local state
- `useEffect` for side effects and subscriptions
- `useRef` for audio contexts and mutable refs
- `useMemo`/`useCallback` for expensive computations

### Styling
- Tailwind CSS utility classes (loaded via CDN)
- Custom classes: `glass`, `glass-dark`, `animate-fadeIn`
- Consistent dark theme with glassmorphism effects
- Color palette: Blue/Indigo primary, White/Gray text

### Naming Conventions
- PascalCase: Components, Types, Interfaces
- camelCase: Functions, variables, props
- SCREAMING_SNAKE_CASE: Constants (e.g., `PRESET_ICPS`, `SALES_MODEL`)
- Descriptive names for AI model constants

### File Organization
- One component per file
- Services in `/services` directory
- Types centralized in `types.ts`
- ICP documentation in `/icp_profiles` (markdown)

---

## AI Integration Details

### System Instruction Pattern
The `generateSystemInstruction()` function builds a detailed roleplay prompt:
1. **Identity Block**: Name, role, company, tone
2. **Conversation Flow Protocol**: Behavioral rules for realistic interactions
3. **Linguistic Style Guide**: Vocabulary, forbidden terms, accent/dialect
4. **Objection Strategy**: Pre-loaded real-world pushbacks
5. **Private Context**: Pain points revealed only through good discovery
6. **Goal**: Success criteria and personality bias

### Structured Output
Feedback uses Gemini's JSON schema feature:
```typescript
responseMimeType: "application/json",
responseSchema: { /* FeedbackResult schema */ }
```

### Voice Mode Architecture
- Uses Gemini Live API with WebSocket connection
- Input: 16kHz PCM audio from microphone
- Output: 24kHz PCM audio to speakers
- Real-time transcription for both parties

---

## Testing

### Framework
- **Vitest** - Fast unit test runner compatible with Vite
- **React Testing Library** - Component testing utilities
- **jsdom** - Browser environment simulation

### Test Structure
Tests are located in `src/__tests__/` with `.test.ts` or `.test.tsx` extensions.

| File | Tests | Purpose |
|------|-------|---------|
| `App.test.tsx` | 5 | Smoke tests, branding, initial phase |
| `geminiService.test.ts` | 12 | Module exports, audio utility functions |
| `presets.test.ts` | 160 | ICP configuration validation |

### Running Tests
```bash
npm run test        # Run all tests once
npm run test:watch  # Watch mode for development
```

### Writing New Tests
1. Create test files in `src/__tests__/` with `.test.ts` or `.test.tsx` extension
2. Import from `vitest` for test utilities: `describe`, `it`, `expect`, `vi`
3. Import from `@testing-library/react` for component testing: `render`, `screen`
4. Mock external services (Gemini API) to avoid network calls

### Test Setup
The `src/__tests__/setup.ts` file provides:
- `@testing-library/jest-dom` matchers
- Mock `process.env.API_KEY` and `GEMINI_API_KEY`
- Mock `AudioContext` for voice-related code
- Mock `navigator.mediaDevices.getUserMedia`

---

## Known Limitations & Improvement Areas

1. **No Persistent Storage**: Sessions are not saved; history is lost on refresh
2. **No Export Feature**: Cannot export transcripts or feedback
3. **Single Product Focus**: Currently hardcoded to Immuta product info
4. **Voice Mode Stability**: WebSocket connections may need reconnection handling
5. **Mobile Responsiveness**: Desktop-optimized, limited mobile testing
6. **ICP Profile Loading**: Markdown files in `icp_profiles/` are reference only, not dynamically loaded

---

## Development Tips

### Adding New ICP Presets
1. Add entry to `PRESET_ICPS` array in `services/presets.ts`
2. Include all `ICPConfig` fields: name, role, companyType, industry, painPoints, tone, voice, accent, lexicon, objectionLibrary, successPath
3. Optionally create detailed markdown doc in `icp_profiles/`

### Modifying AI Behavior
- Adjust `generateSystemInstruction()` in `geminiService.ts`
- Change temperature in `createSimulationChat()` (currently 0.85)
- Modify `thinkingBudget` in `generateFeedback()` for analysis depth

### Styling Changes
- Tailwind classes in component files
- Custom animations defined inline or in `index.html`
- Glass effect: `bg-white/5 backdrop-blur-md border border-white/10`

---

## Quick Reference

| Task | Location |
|------|----------|
| Change AI models | `services/geminiService.ts` lines 5-7 |
| Add ICP preset | `services/presets.ts` |
| Modify feedback schema | `services/geminiService.ts` `generateFeedback()` |
| Update product info | `App.tsx` `PRODUCT_INFO` constant |
| Adjust voice selection | `components/SetupForm.tsx` voice select options |
| Change app phases | `types.ts` `AppMode` enum |
| Add new tests | `src/__tests__/*.test.ts(x)` |
| Configure test mocks | `src/__tests__/setup.ts` |

---

## Contact & Resources

- **AI Studio Link**: https://ai.studio/apps/drive/1UPrdRwzF5B1XozoD9_2B7B--OkMRfA5N
- **Gemini API Docs**: https://ai.google.dev/docs
