// ============================================================
// Google AI Studio Evaluator Client
// Uses your existing Gemini integration for AI-powered eval
// ============================================================

import { SessionTranscript } from '../types/feedback';
import { AIEvaluatorClient } from '../evaluator/session-evaluator';

/**
 * Calls Google AI Studio to evaluate conversation quality.
 * This leverages the same Gemini model you use for the simulator,
 * but with an evaluator system prompt.
 */
export class GeminiEvaluatorClient implements AIEvaluatorClient {
  constructor(
    private apiKey: string,
    private model: string = 'gemini-2.0-flash'
  ) {}

  async evaluateMethodology(transcript: SessionTranscript): Promise<number> {
    const prompt = this.buildMethodologyPrompt(transcript);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1, // Low temperature for consistent scoring
            maxOutputTokens: 1024,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';

    try {
      const result = JSON.parse(text);
      return Math.max(0, Math.min(1, (result.score ?? 5) / 10));
    } catch {
      console.warn('Failed to parse methodology eval response:', text);
      return 0.5;
    }
  }

  /**
   * Richer evaluation: ask the model to score multiple dimensions
   * and provide specific improvement suggestions.
   */
  async evaluateFullSession(transcript: SessionTranscript): Promise<{
    methodology: number;
    realism: number;
    suggestions: string[];
    profileRecommendations: string[];
  }> {
    const prompt = this.buildFullEvalPrompt(transcript);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';

    try {
      const result = JSON.parse(text);
      return {
        methodology: (result.methodology_score ?? 5) / 10,
        realism: (result.realism_score ?? 5) / 10,
        suggestions: result.suggestions ?? [],
        profileRecommendations: result.profile_recommendations ?? [],
      };
    } catch {
      return { methodology: 0.5, realism: 0.5, suggestions: [], profileRecommendations: [] };
    }
  }

  private buildMethodologyPrompt(transcript: SessionTranscript): string {
    const turns = transcript.turns
      .map(t => `${t.role.toUpperCase()}: ${t.content}`)
      .join('\n');

    return `You are an expert sales methodology evaluator. Analyze this discovery call 
transcript and score the methodology adherence.

CUSTOMER PROFILE:
- Company: ${transcript.profileSnapshot.company.name} (${transcript.profileSnapshot.company.industry})
- Size: ${transcript.profileSnapshot.company.size}, ${transcript.profileSnapshot.company.employeeCount} employees
- Persona: ${transcript.profileSnapshot.persona.title}, ${transcript.profileSnapshot.persona.communicationStyle} style
- Buying Stage: ${transcript.profileSnapshot.scenario.buyingStage}

TRANSCRIPT:
${turns}

Score the following on a scale of 1-10 and return JSON only:
{
  "score": <overall methodology score 1-10>,
  "stages_detected": [<list of SPIN stages present>],
  "strengths": [<what went well>],
  "gaps": [<what was missing>]
}`;
  }

  private buildFullEvalPrompt(transcript: SessionTranscript): string {
    const turns = transcript.turns
      .map(t => `${t.role.toUpperCase()}: ${t.content}`)
      .join('\n');

    return `You are evaluating an AI-simulated sales discovery call for training purposes.
The PROSPECT is AI-generated. Evaluate how realistic and useful this simulation was.

INTENDED CUSTOMER PROFILE:
- Company: ${transcript.profileSnapshot.company.name}
- Industry: ${transcript.profileSnapshot.company.industry}
- Size: ${transcript.profileSnapshot.company.size}
- Persona: ${transcript.profileSnapshot.persona.title} (${transcript.profileSnapshot.persona.temperament})
- Communication Style: ${transcript.profileSnapshot.persona.communicationStyle}
- Buying Stage: ${transcript.profileSnapshot.scenario.buyingStage}
- Key Pain Points: ${transcript.profileSnapshot.company.painPoints.join(', ')}
- Expected Objections: ${transcript.profileSnapshot.persona.objections.map(o => o.objection).join('; ')}

TRANSCRIPT:
${turns}

Evaluate and return JSON only:
{
  "methodology_score": <1-10, how well it follows SPIN/discovery methodology>,
  "realism_score": <1-10, how realistic the prospect behavior is>,
  "suggestions": [
    <specific suggestions to improve the conversation simulation>
  ],
  "profile_recommendations": [
    <specific changes to the customer profile that would make it more realistic>,
    <e.g. "Add a budget objection around $50k threshold">,
    <e.g. "Increase question dodging - real VPs of Eng don't answer pricing questions directly">,
    <e.g. "Add internal politics: mention needing CFO approval">
  ],
  "notable_turns": [
    {"turn": <index>, "quality": "good|bad", "note": "<why>"}
  ]
}`;
  }
}

// ============================================================
// Human Feedback Collector
// Lightweight helper for you and AEs to submit structured feedback
// ============================================================

import { SessionFeedback, TurnAnnotation, FeedbackSource } from '../types/feedback';

/**
 * Builds structured feedback from simpler inputs.
 * Use this in your CLI tool or feedback UI.
 */
export class FeedbackCollector {
  /**
   * Quick feedback: just the essentials.
   * Good for your personal testing when you want to move fast.
   */
  static quick(params: {
    sessionId: string;
    source: FeedbackSource;
    overall: number;
    realism: number;
    notes?: string;
  }): SessionFeedback {
    return {
      sessionId: params.sessionId,
      source: params.source,
      submittedAt: new Date().toISOString(),
      overallScore: params.overall,
      dimensions: {
        realism: params.realism,
        discoveryDepth: params.overall, // Default to overall for quick mode
        objectionHandling: params.overall,
        pacing: params.overall,
        profileAccuracy: params.realism,
      },
      strengths: [],
      weaknesses: params.notes ? [params.notes] : [],
      suggestions: [],
    };
  }

  /**
   * Detailed feedback: full scoring across all dimensions.
   * Best for AE sessions where you want rich signal.
   */
  static detailed(params: {
    sessionId: string;
    source: FeedbackSource;
    submittedBy: string;
    scores: {
      overall: number;
      realism: number;
      discoveryDepth: number;
      objectionHandling: number;
      pacing: number;
      profileAccuracy: number;
      voiceNaturalness?: number;
    };
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    annotations?: TurnAnnotation[];
  }): SessionFeedback {
    return {
      sessionId: params.sessionId,
      source: params.source,
      submittedAt: new Date().toISOString(),
      submittedBy: params.submittedBy,
      overallScore: params.scores.overall,
      dimensions: {
        realism: params.scores.realism,
        discoveryDepth: params.scores.discoveryDepth,
        objectionHandling: params.scores.objectionHandling,
        pacing: params.scores.pacing,
        profileAccuracy: params.scores.profileAccuracy,
        voiceNaturalness: params.scores.voiceNaturalness,
      },
      strengths: params.strengths,
      weaknesses: params.weaknesses,
      suggestions: params.suggestions,
      turnAnnotations: params.annotations,
    };
  }
}

// ============================================================
// Example: Test runner integration
// ============================================================

/**
 * Drop this into your Jest/Vitest test suite to automatically
 * evaluate every test session.
 */
export function createTestHarness(pipeline: {
  onSessionEnd: (transcript: SessionTranscript) => Promise<unknown>;
}) {
  return {
    /**
     * Wraps a test session with automatic evaluation.
     * Use in your test files:
     *
     *   const harness = createTestHarness(pipeline);
     *
     *   it('should handle enterprise objections', async () => {
     *     const result = await harness.runAndEvaluate(transcript);
     *     expect(result.evalResult.scores.salesMethodologyAdherence).toBeGreaterThan(0.6);
     *     expect(result.evalResult.flags.filter(f => f.severity === 'critical')).toHaveLength(0);
     *   });
     */
    async runAndEvaluate(transcript: SessionTranscript) {
      const result = await pipeline.onSessionEnd(transcript);
      return result;
    },
  };
}
