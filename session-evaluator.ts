// ============================================================
// Automated Session Evaluator
// Analyzes transcripts and produces structured eval results
// ============================================================

import {
  SessionTranscript,
  ConversationTurn,
  AutomatedEvalResult,
  EvalFlag,
  SilenceMetrics,
} from '../types/feedback';

/**
 * Runs rule-based + AI-assisted evaluation on a completed session.
 * 
 * This is the "automated test" side of your feedback loop.
 * Run it after every session (both your manual runs and AE sessions).
 */
export class SessionEvaluator {
  constructor(
    private aiClient: AIEvaluatorClient,
    private config: EvalConfig = DEFAULT_EVAL_CONFIG
  ) {}

  async evaluate(transcript: SessionTranscript): Promise<AutomatedEvalResult> {
    const flags: EvalFlag[] = [];

    // --- Rule-based evaluations (fast, deterministic) ---
    const topicProgression = this.evaluateTopicProgression(transcript.turns, flags);
    const questionVariety = this.evaluateQuestionVariety(transcript.turns, flags);
    const contextRetention = this.evaluateContextRetention(transcript.turns, flags);
    const objectionFrequency = this.evaluateObjectionFrequency(transcript, flags);
    const silenceDistribution = this.evaluateSilenceMetrics(transcript.turns, flags);
    const discoveryStagesCovered = this.detectDiscoveryStages(transcript.turns);
    const avgResponseLatencyMs = this.calculateAvgLatency(transcript.turns);

    // --- AI-assisted evaluation (richer, more nuanced) ---
    const methodologyScore = await this.aiClient.evaluateMethodology(transcript);

    // --- Flag latency issues for voice mode ---
    if (transcript.metadata.mode === 'voice') {
      this.evaluateVoiceRealism(transcript.turns, flags);
    }

    return {
      sessionId: transcript.metadata.sessionId,
      evaluatedAt: new Date().toISOString(),
      scores: {
        topicProgression,
        questionVariety,
        contextRetention,
        objectionFrequency,
        avgResponseLatencyMs,
        silenceDistribution,
        discoveryStagesCovered,
        salesMethodologyAdherence: methodologyScore,
      },
      flags,
    };
  }

  // ------------------------------------------------------------------
  // Rule-Based Evaluators
  // ------------------------------------------------------------------

  /**
   * Checks that the conversation moves through topics rather than
   * circling back to the same ground repeatedly.
   */
  private evaluateTopicProgression(turns: ConversationTurn[], flags: EvalFlag[]): number {
    const prospectTurns = turns.filter(t => t.role === 'prospect');
    if (prospectTurns.length < 3) return 0.5;

    // Extract simple topic signatures (bigrams) per turn
    const turnTopics = prospectTurns.map(t => this.extractTopicSignature(t.content));

    let progressionScore = 0;
    let totalComparisons = 0;

    for (let i = 1; i < turnTopics.length; i++) {
      const overlap = this.setOverlap(turnTopics[i], turnTopics[i - 1]);
      // Some overlap is natural (context), but >80% means repetition
      if (overlap > 0.8) {
        flags.push({
          severity: 'warning',
          category: 'flow',
          message: `Turns ${i - 1} and ${i} are highly repetitive (${(overlap * 100).toFixed(0)}% topic overlap)`,
          turnIndex: i,
        });
      }
      progressionScore += 1 - overlap;
      totalComparisons++;
    }

    return totalComparisons > 0 ? progressionScore / totalComparisons : 0.5;
  }

  /**
   * Measures variety in the types of questions the prospect asks
   * or the rep asks — avoids the "same 3 questions" problem.
   */
  private evaluateQuestionVariety(turns: ConversationTurn[], flags: EvalFlag[]): number {
    const questions = turns
      .filter(t => t.content.includes('?'))
      .map(t => this.classifyQuestion(t.content));

    if (questions.length === 0) {
      flags.push({
        severity: 'warning',
        category: 'methodology',
        message: 'No questions detected in conversation',
      });
      return 0;
    }

    const uniqueTypes = new Set(questions);
    const varietyScore = uniqueTypes.size / Math.max(questions.length, 1);

    if (varietyScore < 0.3) {
      flags.push({
        severity: 'warning',
        category: 'methodology',
        message: `Low question variety: only ${uniqueTypes.size} types across ${questions.length} questions`,
      });
    }

    return Math.min(varietyScore * 1.5, 1); // Scale up slightly, cap at 1
  }

  /**
   * Checks whether the prospect references earlier parts of the conversation,
   * which indicates it's maintaining context properly.
   */
  private evaluateContextRetention(turns: ConversationTurn[], flags: EvalFlag[]): number {
    if (turns.length < 6) return 0.5;

    let contextReferences = 0;
    let opportunities = 0;

    for (let i = 4; i < turns.length; i++) {
      if (turns[i].role !== 'prospect') continue;
      opportunities++;

      // Check if this turn references concepts from earlier turns
      const earlierContent = turns
        .slice(0, i - 1)
        .map(t => t.content.toLowerCase())
        .join(' ');

      const currentKeywords = this.extractKeywords(turns[i].content);
      const referencesEarlier = currentKeywords.some(
        kw => earlierContent.includes(kw) && kw.length > 4
      );

      if (referencesEarlier) contextReferences++;
    }

    const score = opportunities > 0 ? contextReferences / opportunities : 0.5;

    if (score < 0.2) {
      flags.push({
        severity: 'warning',
        category: 'realism',
        message: 'Prospect rarely references earlier conversation context',
      });
    }

    return score;
  }

  /**
   * Measures how often the prospect raises objections compared to
   * what the ICP profile expects.
   */
  private evaluateObjectionFrequency(
    transcript: SessionTranscript,
    flags: EvalFlag[]
  ): number {
    const expectedObjections = transcript.profileSnapshot.persona.objections;
    const prospectTurns = transcript.turns.filter(t => t.role === 'prospect');

    const objectionPatterns = [
      /i('m| am) not sure/i, /we('re| are) (happy|satisfied) with/i,
      /budget|cost|expensive|price/i, /competitor|alternative|already using/i,
      /not (a |the )?priority/i, /don't (think|see|need)/i,
      /too (complex|complicated|difficult)/i, /what about/i,
      /why (should|would) (we|i)/i, /prove|evidence|case study/i,
    ];

    const objectionCount = prospectTurns.filter(t =>
      objectionPatterns.some(p => p.test(t.content))
    ).length;

    const objectionRate = objectionCount / Math.max(prospectTurns.length, 1);
    const expectedRate = expectedObjections.reduce((sum, o) => sum + o.frequency, 0) /
      Math.max(expectedObjections.length, 1);

    // Score is how close actual rate is to expected rate
    const deviation = Math.abs(objectionRate - expectedRate);

    if (deviation > 0.3) {
      flags.push({
        severity: 'info',
        category: 'profile',
        message: `Objection rate (${(objectionRate * 100).toFixed(0)}%) deviates significantly from profile expectation (${(expectedRate * 100).toFixed(0)}%)`,
      });
    }

    return Math.max(0, 1 - deviation * 2);
  }

  /**
   * Analyzes pause/silence patterns for voice realism.
   */
  private evaluateSilenceMetrics(turns: ConversationTurn[], flags: EvalFlag[]): SilenceMetrics {
    const silences = turns
      .filter(t => t.voice?.silenceBeforeMs != null)
      .map(t => t.voice!.silenceBeforeMs);

    if (silences.length === 0) {
      return { avgMs: 0, p50Ms: 0, p95Ms: 0, unnaturalPauses: 0, tooQuickResponses: 0 };
    }

    const sorted = [...silences].sort((a, b) => a - b);
    const avgMs = silences.reduce((s, v) => s + v, 0) / silences.length;
    const p50Ms = sorted[Math.floor(sorted.length * 0.5)];
    const p95Ms = sorted[Math.floor(sorted.length * 0.95)];
    const unnaturalPauses = silences.filter(s => s > 5000).length;
    const tooQuickResponses = silences.filter(s => s < 300).length;

    if (unnaturalPauses > 0) {
      flags.push({
        severity: 'warning',
        category: 'voice',
        message: `${unnaturalPauses} unnaturally long pauses (>5s) detected`,
      });
    }

    if (tooQuickResponses > silences.length * 0.3) {
      flags.push({
        severity: 'warning',
        category: 'voice',
        message: `${tooQuickResponses} responses were suspiciously fast (<300ms) — feels robotic`,
      });
    }

    return { avgMs, p50Ms, p95Ms, unnaturalPauses, tooQuickResponses };
  }

  /**
   * Detects which SPIN/discovery stages were covered.
   */
  private detectDiscoveryStages(turns: ConversationTurn[]): string[] {
    const stagePatterns: Record<string, RegExp[]> = {
      opening: [/nice to meet/i, /thanks for (your time|joining)/i, /how are you/i],
      situation: [/tell me about/i, /how (do you|does your)/i, /currently using/i, /walk me through/i],
      problem: [/challenge|struggle|difficult|frustrat|pain point/i, /what('s| is) (not )?working/i],
      implication: [/impact|consequence|cost of|what happens (if|when)/i, /affect(ing)? your/i],
      need_payoff: [/would it help|what if you could|imagine/i, /how would.*improve/i],
      qualification: [/budget|timeline|decision|who else|stakeholder/i, /authority|approval/i],
      next_steps: [/next step|follow up|schedule|demo|proposal/i, /when (can|could) we/i],
    };

    const covered: string[] = [];
    const fullText = turns.map(t => t.content).join(' ');

    for (const [stage, patterns] of Object.entries(stagePatterns)) {
      if (patterns.some(p => p.test(fullText))) {
        covered.push(stage);
      }
    }

    return covered;
  }

  /**
   * Voice-specific realism checks.
   */
  private evaluateVoiceRealism(turns: ConversationTurn[], flags: EvalFlag[]) {
    const voiceTurns = turns.filter(t => t.voice);
    if (voiceTurns.length === 0) return;

    // Check for turn overlap (natural in real calls)
    const overlaps = voiceTurns.filter(t => (t.voice?.overlapMs ?? 0) > 0);
    if (overlaps.length === 0 && voiceTurns.length > 6) {
      flags.push({
        severity: 'info',
        category: 'voice',
        message: 'No turn overlaps detected — real calls usually have some crosstalk',
      });
    }

    // Check response length variance (robotic = uniform length)
    const durations = voiceTurns.map(t => t.voice!.durationMs);
    const mean = durations.reduce((s, v) => s + v, 0) / durations.length;
    const variance = durations.reduce((s, v) => s + (v - mean) ** 2, 0) / durations.length;
    const cv = Math.sqrt(variance) / mean; // coefficient of variation

    if (cv < 0.2) {
      flags.push({
        severity: 'warning',
        category: 'voice',
        message: `Response durations are too uniform (CV=${cv.toFixed(2)}) — feels robotic`,
      });
    }
  }

  // ------------------------------------------------------------------
  // Helpers
  // ------------------------------------------------------------------

  private calculateAvgLatency(turns: ConversationTurn[]): number {
    const latencies = turns
      .filter(t => t.voice?.silenceBeforeMs != null)
      .map(t => t.voice!.silenceBeforeMs);
    return latencies.length > 0
      ? latencies.reduce((s, v) => s + v, 0) / latencies.length
      : 0;
  }

  private extractTopicSignature(text: string): Set<string> {
    const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(w => w.length > 3);
    const bigrams = new Set<string>();
    for (let i = 0; i < words.length - 1; i++) {
      bigrams.add(`${words[i]}_${words[i + 1]}`);
    }
    return bigrams;
  }

  private setOverlap(a: Set<string>, b: Set<string>): number {
    if (a.size === 0 || b.size === 0) return 0;
    let intersection = 0;
    for (const item of a) { if (b.has(item)) intersection++; }
    return intersection / Math.min(a.size, b.size);
  }

  private classifyQuestion(text: string): string {
    if (/^(what|how|why|tell me|describe|explain|walk)/i.test(text)) return 'open_ended';
    if (/^(do you|is it|are you|have you|can you|would you)/i.test(text)) return 'closed';
    if (/^(which|when|where|who)/i.test(text)) return 'specific';
    if (/how (much|many|often|long)/i.test(text)) return 'quantitative';
    return 'other';
  }

  private extractKeywords(text: string): string[] {
    const stopwords = new Set([
      'the', 'and', 'that', 'this', 'with', 'for', 'are', 'but', 'not',
      'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our', 'out',
      'have', 'been', 'would', 'could', 'about', 'their', 'will',
      'just', 'also', 'some', 'what', 'when', 'your', 'from', 'they',
    ]);
    return text.toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 3 && !stopwords.has(w));
  }
}

// ------------------------------------------------------------------
// Supporting types
// ------------------------------------------------------------------

export interface AIEvaluatorClient {
  /** Uses your Google AI Studio model to evaluate methodology adherence */
  evaluateMethodology(transcript: SessionTranscript): Promise<number>;
}

export interface EvalConfig {
  maxSilenceMs: number;
  minResponseMs: number;
  targetObjectionRate: number;
  minDiscoveryStages: number;
}

const DEFAULT_EVAL_CONFIG: EvalConfig = {
  maxSilenceMs: 5000,
  minResponseMs: 300,
  targetObjectionRate: 0.25,
  minDiscoveryStages: 4,
};
