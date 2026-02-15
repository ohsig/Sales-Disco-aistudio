# Sales-Disco Feedback Loop System

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        CAPTURE                                   │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │ Your Manual   │  │ AE Sessions  │  │ Automated Test Suite  │  │
│  │ Testing       │  │ (detailed    │  │ (Jest/Vitest runs)    │  │
│  │ (quick mode)  │  │  feedback)   │  │                       │  │
│  └──────┬───────┘  └──────┬───────┘  └───────────┬───────────┘  │
│         │                  │                      │              │
│         ▼                  ▼                      ▼              │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Session Transcript + Metadata               │    │
│  │         (turns, voice metrics, timing, profile)          │    │
│  └─────────────────────────┬───────────────────────────────┘    │
└────────────────────────────┼────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       EVALUATE                                   │
│                                                                  │
│  ┌────────────────────────┐  ┌──────────────────────────────┐   │
│  │   Rule-Based Eval      │  │  AI-Assisted Eval             │   │
│  │   (deterministic)      │  │  (Gemini via Google AI Studio)│   │
│  │                        │  │                                │   │
│  │  • Topic progression   │  │  • Methodology adherence      │   │
│  │  • Question variety    │  │  • Realism assessment         │   │
│  │  • Context retention   │  │  • Profile recommendations    │   │
│  │  • Silence metrics     │  │  • Turn-level quality notes   │   │
│  │  • Objection frequency │  │                                │   │
│  │  • Stage detection     │  │                                │   │
│  └────────────┬───────────┘  └──────────────┬───────────────┘   │
│               │                              │                   │
│               ▼                              ▼                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Human Feedback          Automated Eval Results          │    │
│  │  (scores, annotations,   (scores, flags, stage coverage) │    │
│  │   strengths, weaknesses)                                 │    │
│  └─────────────────────────┬───────────────────────────────┘    │
└────────────────────────────┼────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                        ADAPT                                     │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Feedback Aggregator                         │    │
│  │  • Clusters similar feedback across sources              │    │
│  │  • Computes rolling averages per dimension               │    │
│  │  • Derives suggested profile changes                     │    │
│  └─────────────────────────┬───────────────────────────────┘    │
│                            │                                     │
│              ┌─────────────┴─────────────┐                      │
│              ▼                           ▼                       │
│  ┌──────────────────┐      ┌──────────────────────┐             │
│  │  Auto-Applied     │      │  Pending Review       │             │
│  │  (confidence >70%)│      │  (you/AEs approve)    │             │
│  │                   │      │                       │             │
│  │  Versioned ICP    │      │  Dashboard / CLI      │             │
│  │  profile update   │      │  review interface     │             │
│  └────────┬─────────┘      └───────────┬───────────┘             │
│           │                            │                         │
│           ▼                            ▼                         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Updated ICP Profile (v2, v3, ...)           │    │
│  │  • Stronger objections                                   │    │
│  │  • Adjusted conversation style (dodging, tangents)       │    │
│  │  • New scenario hooks                                    │    │
│  │  • Tuned voice parameters                                │    │
│  │  • Full change log for auditability                      │    │
│  └─────────────────────────────────────────────────────────┘    │
│                            │                                     │
│                            ▼                                     │
│                    Next session uses                              │
│                    updated profile                                │
└─────────────────────────────────────────────────────────────────┘
```

## Quick Start

### 1. Wire into your Sales-Disco app

```typescript
import { FeedbackPipeline, createFeedbackPipeline } from './pipeline/feedback-pipeline';
import { GeminiEvaluatorClient } from './clients/gemini-evaluator';
import { JsonFeedbackStore, JsonProfileStore } from './stores/json-store';

// Initialize stores
const feedbackStore = new JsonFeedbackStore('./data/feedback');
const profileStore = new JsonProfileStore('./data/profiles');
const aiClient = new GeminiEvaluatorClient(process.env.GOOGLE_AI_KEY!);

// Create the pipeline
const pipeline = createFeedbackPipeline(feedbackStore, profileStore, aiClient);
```

### 2. Hook into session lifecycle

```typescript
// When a discovery call session ends:
yourApp.on('sessionEnd', async (transcript) => {
  const { evalResult, summary } = await pipeline.onSessionEnd(transcript);
  console.log(summary);
  // evalResult is now stored and available for aggregation
});
```

### 3. Submit human feedback

```typescript
import { FeedbackCollector } from './clients/gemini-evaluator';

// Quick feedback (your personal testing)
const quickFb = FeedbackCollector.quick({
  sessionId: 'sess-123',
  source: 'self',
  overall: 7,
  realism: 6,
  notes: 'Prospect gave up objections too easily on pricing',
});
await pipeline.submitFeedback(quickFb);

// Detailed feedback (AE sessions)
const detailedFb = FeedbackCollector.detailed({
  sessionId: 'sess-456',
  source: 'ae',
  submittedBy: 'Sarah (Enterprise AE)',
  scores: {
    overall: 8,
    realism: 7,
    discoveryDepth: 9,
    objectionHandling: 5,
    pacing: 6,
    profileAccuracy: 7,
    voiceNaturalness: 6,
  },
  strengths: [
    'Great at maintaining context about compliance needs',
    'Natural topic transitions',
  ],
  weaknesses: [
    'Objections feel scripted, not organic',
    'Too quick to reveal budget info',
    'Voice pacing is too uniform',
  ],
  suggestions: [
    'Add competitor mentions mid-conversation unprompted',
    'Have prospect check phone or get distracted occasionally',
  ],
  annotations: [
    { turnIndex: 4, label: 'too_easy', note: 'Gave up budget info without any pushback' },
    { turnIndex: 8, label: 'excellent', note: 'Great callback to earlier pain point' },
    { turnIndex: 12, label: 'unrealistic', note: 'No real VP would answer this directly' },
  ],
});
await pipeline.submitFeedback(detailedFb);
```

### 4. Integrate with your test suite

```typescript
import { createTestHarness } from './clients/gemini-evaluator';

const harness = createTestHarness(pipeline);

describe('Voice Discovery Calls', () => {
  it('should maintain methodology through enterprise objections', async () => {
    const transcript = await runSimulatedSession('enterprise-vp-eng');
    const { evalResult } = await harness.runAndEvaluate(transcript);

    expect(evalResult.scores.salesMethodologyAdherence).toBeGreaterThan(0.6);
    expect(evalResult.scores.discoveryStagesCovered).toContain('qualification');
    expect(evalResult.flags.filter(f => f.severity === 'critical')).toHaveLength(0);
  });
});
```

### 5. Run analysis on-demand

```typescript
// After accumulating feedback, analyze and update profiles
const { report, profileUpdated, pendingReviewCount } = 
  await pipeline.runAnalysis('enterprise-vp-eng');

// report.suggestedProfileChanges contains specific field-level recommendations
// High-confidence changes are auto-applied, low-confidence await your review
```

## What Gets Updated Automatically

The system tracks patterns across feedback and makes targeted profile adjustments:

| Signal Pattern | Profile Change | Field |
|---|---|---|
| Low realism scores | Increase question dodging & tangent probability | `conversationStyle` |
| "Too easy" annotations | Escalate objection intensity (soft→moderate→firm) | `persona.objections` |
| Poor pacing scores + unnatural pauses | Adjust speaking pace, add filler words | `conversationStyle.voice` |
| Missing discovery stages | Add scenario hooks, adjust buying stage | `scenario` |
| Low objection rate vs. profile expectation | Increase objection frequency values | `persona.objections[].frequency` |

## File Structure

```
src/
├── types/
│   └── feedback.ts          # All type definitions
├── evaluator/
│   └── session-evaluator.ts  # Rule-based + AI eval engine
├── aggregator/
│   └── feedback-aggregator.ts # Feedback synthesis + profile updater
├── pipeline/
│   └── feedback-pipeline.ts   # Orchestrator (capture → evaluate → adapt)
├── clients/
│   └── gemini-evaluator.ts    # Google AI Studio integration + feedback collector
└── stores/
    └── json-store.ts          # File-based persistence (swap for DB later)
```

## Data Storage Layout

```
data/
├── feedback/
│   ├── human/          # Human feedback JSON files
│   │   ├── sess-123_self_1707890000.json
│   │   └── sess-456_ae_1707891000.json
│   └── automated/      # Automated eval results
│       ├── sess-123_1707890100.json
│       └── sess-456_1707891100.json
└── profiles/
    ├── enterprise-vp-eng.json          # Current profile
    ├── smb-founder.json
    └── history/
        └── enterprise-vp-eng/
            ├── v1.json                 # Original
            ├── v2.json                 # After first feedback round
            └── v3.json                 # After AE feedback round
```

## Voice-Specific Evaluation

The evaluator captures voice-specific signals that matter for realism:

- **Silence distribution**: Are pauses natural? (P50 ~800ms, P95 ~2.5s for real calls)
- **Response latency**: Too fast (<300ms) feels robotic, too slow (>5s) breaks immersion
- **Turn overlap**: Real conversations have some crosstalk — zero overlap is a red flag
- **Duration variance**: Uniform response lengths feel scripted (coefficient of variation should be >0.3)
- **Sentiment flow**: Emotion should shift naturally, not stay flat throughout

## Extending the System

**Add embedding-based clustering**: Replace keyword clustering in `extractInsights()` with embedding similarity for better feedback grouping.

**Add a review UI**: Build a simple web interface for AEs to submit feedback with turn-level annotations (the types support it, just needs a frontend).

**Swap the store**: Replace `JsonFeedbackStore` with Postgres, SQLite, or Firebase for production. The interface is already abstracted.

**Add A/B testing**: Run the same scenario with profile v(N) and v(N+1) to measure whether changes actually improve scores.
