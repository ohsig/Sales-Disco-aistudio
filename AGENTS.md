# Sales-Disco Agent Context (Immuta DiscoLab)

This document provides essential context for AI agents working with the Immuta DiscoLab codebase.

---

## Project Overview

**Immuta DiscoLab** (also referred to as "Immuta Disco Party") is an AI-powered sales discovery call simulator. It allows Account Executives to practice their talk tracks against high-fidelity, "guarded" prospect personas.

**Core Features:**
- **Real-time Voice Simulation**: Powered by Gemini Live API (2.5 Flash Native Audio).
- **Text-Based Practice**: Alternative chat-based discovery.
- **21 High-Fidelity Presets**: Personas sourced from detailed industry Markdown profiles.
- **MEDDPICC Analysis**: Automated scoring and critique using Gemini 3 Pro.
- **Session Continuity**: Handles 3-minute API timeouts with a proactive auto-reconnect logic.

---

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | React 19 + TypeScript |
| Build Tool | Vite |
| AI Backend | Google Gemini AI |
| Testing | Vitest + React Testing Library + jsdom |
| Roleplay Model | `gemini-3-flash-preview` |
| Feedback Model | `gemini-3-pro-preview` |
| Voice Model | `gemini-2.5-flash-native-audio-preview-12-2025` |
| Voice | Web Audio API (16kHz Input / 24kHz Output) |
| Styling | Tailwind CSS |

---

## Session Management (3-Minute Limit)

The Gemini Live API has a strict 3-minute session limit. This application handles it gracefully using `services/sessionManager.ts`:

1. **Phase: Active (0-150s)**: Normal operation.
2. **Phase: Warning (150-170s)**: A yellow pulsing timer appears, warning the user of an upcoming "optimization refresh".
3. **Phase: Reconnecting (170s)**: 
   - The UI enters a `refreshing` state.
   - A `summarizeConversation` call is made to `gemini-3-flash-preview`.
   - The current session is closed.
   - A new session is instantly opened with the `historySummary` passed into the system instruction.
   - The user sees a "Session refreshed" toast.

---

## Testing

The project uses **Vitest** for automated testing.

### Commands
- `npm run test`: Run the test suite once.
- `npm run test:watch`: Run tests in watch mode for development.
- `npm run coverage`: Generate a code coverage report.

### Test Structure
- `__tests__/setup.ts`: Global configuration, including mocks for the **Web Audio API** and **Gemini SDK**.
- `services/sessionManager.ts`: Unit tests for the state machine and timing logic.

---

## Key Logic

### 1. High-Fidelity Persona Handling
The application uses a "Detailed Context" system. Each preset in `services/presets.ts` includes a `detailedContext` field which is often a summarized or direct reference to the content found in `icp_profiles/*.md`. 
- **Prompt Strategy**: The agent is instructed to be a "gatekeeper" of information, forcing the AE to earn technical details through discovery rather than "pain spilling" immediately.

### 2. Audio Processing
- **Input**: Captured via `ScriptProcessorNode` at 16,000Hz.
- **Output**: Decoded into raw PCM for playback in the `AudioContext` queue.
- **Cleanup**: `cleanupAudioNodes()` is critical in `ChatInterface.tsx` to prevent resource leaks during session transitions.

### 3. MEDDPICC Feedback
- **Model**: `gemini-3-pro-preview` with a high thinking budget (12,000 tokens).
- **Output**: Structured JSON following the `FeedbackResult` interface.
- **Evidence Extraction**: The model is explicitly prompted to extract EXACT strings from the transcript for each MEDDPICC pillar.

---

## Known Behaviors
- **Guarded Prospect**: The agent will respond briefly to "How are you?" or "Hello" and wait for the AE to lead.
- **Transcript Commitment**: Transcription is committed to the message history only when a turn is complete or the session is interrupted.
