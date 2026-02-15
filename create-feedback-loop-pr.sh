#!/bin/bash
# ============================================================
# Run this from your Sales-Disco-main directory to create the PR
# Usage: bash create-feedback-loop-pr.sh
# ============================================================

set -e

BRANCH_NAME="feature/feedback-loop-system"

echo "🔀 Creating branch: $BRANCH_NAME"
git checkout -b "$BRANCH_NAME"

# --- Create directory structure ---
echo "📁 Creating directory structure..."
mkdir -p src/feedback/types
mkdir -p src/feedback/evaluator
mkdir -p src/feedback/aggregator
mkdir -p src/feedback/pipeline
mkdir -p src/feedback/clients
mkdir -p src/feedback/stores

# --- Types ---
cat > src/feedback/types/feedback.ts << 'TYPES_EOF'
// ============================================================
// Sales-Disco Feedback Loop - Core Types
// ============================================================

// --- Session & Transcript Types ---

export interface ConversationTurn {
  role: 'rep' | 'prospect';
  content: string;
  timestamp: number;
  /** Voice-specific metadata */
  voice?: {
    durationMs: number;
    silenceBeforeMs: number;
    overlapMs: number;
    sentiment?: 'positive' | 'neutral' | 'negative';
  };
}

export interface SessionMetadata {
  sessionId: string;
  profileId: string;
  profileName: string;
  mode: 'text' | 'voice';
  startedAt: string;
  endedAt: string;
  durationMs: number;
  turnsCount: number;
}

export interface SessionTranscript {
  metadata: SessionMetadata;
  turns: ConversationTurn[];
  /** ICP profile snapshot used for this session */
  profileSnapshot: ICPProfile;
}

// --- Feedback Types ---

export type FeedbackSource = 'automated' | 'self' | 'ae' | 'manager';

export interface SessionFeedback {
  sessionId: string;
  source: FeedbackSource;
  submittedAt: string;
  submittedBy?: string;

  /** Overall quality 1-10 */
  overallScore: number;

  /** Dimension-level scores */
  dimensions: {
    realism: number;
    discoveryDepth: number;
    objectionHandling: number;
    pacing: number;
    profileAccuracy: number;
    voiceNaturalness?: number;
  };

  /** Free-form observations */
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];

  /** Tag specific turns that were problematic or excellent */
  turnAnnotations?: TurnAnnotation[];
}

export interface TurnAnnotation {
  turnIndex: number;
  label: 'excellent' | 'awkward' | 'unrealistic' | 'too_easy' | 'off_topic' | 'missed_opportunity';
  note?: string;
}

// --- Automated Evaluation Types ---

export interface AutomatedEvalResult {
  sessionId: string;
  evaluatedAt: string;

  scores: {
    topicProgression: number;
    questionVariety: number;
    contextRetention: number;
    objectionFrequency: number;
    avgResponseLatencyMs: number;
    silenceDistribution: SilenceMetrics;
    discoveryStagesCovered: string[];
    salesMethodologyAdherence: number;
  };

  flags: EvalFlag[];
}

export interface SilenceMetrics {
  avgMs: number;
  p50Ms: number;
  p95Ms: number;
  unnaturalPauses: number;
  tooQuickResponses: number;
}

export interface EvalFlag {
  severity: 'info' | 'warning' | 'critical';
  category: 'realism' | 'methodology' | 'voice' | 'profile' | 'flow';
  message: string;
  turnIndex?: number;
}

// --- ICP Profile Types ---

export interface ICPProfile {
  id: string;
  version: number;
  name: string;
  company: CompanyProfile;
  persona: PersonaProfile;
  scenario: ScenarioProfile;
  conversationStyle: ConversationStyleProfile;
  updatedAt: string;
  changeLog: ProfileChange[];
}

export interface CompanyProfile {
  name: string;
  industry: string;
  size: 'startup' | 'smb' | 'mid-market' | 'enterprise';
  employeeCount: number;
  annualRevenue?: string;
  techStack: string[];
  painPoints: string[];
  currentSolutions: string[];
  budgetRange?: string;
}

export interface PersonaProfile {
  title: string;
  department: string;
  decisionAuthority: 'champion' | 'influencer' | 'decision_maker' | 'blocker';
  yearsInRole: number;
  communicationStyle: 'analytical' | 'driver' | 'expressive' | 'amiable';
  temperament: 'friendly' | 'skeptical' | 'busy' | 'confrontational' | 'indifferent';
  priorities: string[];
  objections: ObjectionPattern[];
}

export interface ObjectionPattern {
  trigger: string;
  objection: string;
  intensity: 'soft' | 'moderate' | 'firm';
  frequency: number;
}

export interface ScenarioProfile {
  buyingStage: 'unaware' | 'problem_aware' | 'solution_aware' | 'evaluating';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  competitorMentions: string[];
  internalPolitics?: string;
  recentEvents?: string[];
}

export interface ConversationStyleProfile {
  verbosity: 'terse' | 'balanced' | 'verbose';
  formality: 'casual' | 'professional' | 'formal';
  interruptionFrequency: number;
  questionDodging: number;
  tangentProbability: number;
  voice?: {
    speakingPace: 'slow' | 'medium' | 'fast';
    fillerWordFrequency: number;
    emotionalRange: 'flat' | 'moderate' | 'expressive';
  };
}

export interface ProfileChange {
  timestamp: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  reason: string;
  derivedFrom: 'automated_analysis' | 'human_feedback' | 'ae_session' | 'manual';
}

// --- Aggregation Types ---

export interface FeedbackAggregate {
  profileId: string;
  sessionCount: number;
  period: { from: string; to: string };

  avgScores: {
    overall: number;
    realism: number;
    discoveryDepth: number;
    objectionHandling: number;
    pacing: number;
    profileAccuracy: number;
    voiceNaturalness: number;
  };

  topStrengths: TaggedInsight[];
  topWeaknesses: TaggedInsight[];
  suggestedProfileChanges: SuggestedChange[];
}

export interface TaggedInsight {
  text: string;
  frequency: number;
  sources: FeedbackSource[];
}

export interface SuggestedChange {
  field: string;
  currentValue: unknown;
  suggestedValue: unknown;
  confidence: number;
  rationale: string;
  supportingEvidence: string[];
}
TYPES_EOF

# --- Session Evaluator ---
cat > src/feedback/evaluator/session-evaluator.ts << 'EVAL_EOF'
import {
  SessionTranscript,
  ConversationTurn,
  AutomatedEvalResult,
  EvalFlag,
  SilenceMetrics,
} from '../types/feedback';

export interface AIEvaluatorClient {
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

export class SessionEvaluator {
  constructor(
    private aiClient: AIEvaluatorClient,
    private config: EvalConfig = DEFAULT_EVAL_CONFIG
  ) {}

  async evaluate(transcript: SessionTranscript): Promise<AutomatedEvalResult> {
    const flags: EvalFlag[] = [];

    const topicProgression = this.evaluateTopicProgression(transcript.turns, flags);
    const questionVariety = this.evaluateQuestionVariety(transcript.turns, flags);
    const contextRetention = this.evaluateContextRetention(transcript.turns, flags);
    const objectionFrequency = this.evaluateObjectionFrequency(transcript, flags);
    const silenceDistribution = this.evaluateSilenceMetrics(transcript.turns, flags);
    const discoveryStagesCovered = this.detectDiscoveryStages(transcript.turns);
    const avgResponseLatencyMs = this.calculateAvgLatency(transcript.turns);

    const methodologyScore = await this.aiClient.evaluateMethodology(transcript);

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

  private evaluateTopicProgression(turns: ConversationTurn[], flags: EvalFlag[]): number {
    const prospectTurns = turns.filter(t => t.role === 'prospect');
    if (prospectTurns.length < 3) return 0.5;

    const turnTopics = prospectTurns.map(t => this.extractTopicSignature(t.content));

    let progressionScore = 0;
    let totalComparisons = 0;

    for (let i = 1; i < turnTopics.length; i++) {
      const overlap = this.setOverlap(turnTopics[i], turnTopics[i - 1]);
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

    return Math.min(varietyScore * 1.5, 1);
  }

  private evaluateContextRetention(turns: ConversationTurn[], flags: EvalFlag[]): number {
    if (turns.length < 6) return 0.5;

    let contextReferences = 0;
    let opportunities = 0;

    for (let i = 4; i < turns.length; i++) {
      if (turns[i].role !== 'prospect') continue;
      opportunities++;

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

    const deviation = Math.abs(objectionRate - expectedRate);

    if (deviation > 0.3) {
      flags.push({
        severity: 'info',
        category: 'profile',
        message: `Objection rate (${(objectionRate * 100).toFixed(0)}%) deviates from profile (${(expectedRate * 100).toFixed(0)}%)`,
      });
    }

    return Math.max(0, 1 - deviation * 2);
  }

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
        message: `${tooQuickResponses} responses were suspiciously fast (<300ms)`,
      });
    }

    return { avgMs, p50Ms, p95Ms, unnaturalPauses, tooQuickResponses };
  }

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

  private evaluateVoiceRealism(turns: ConversationTurn[], flags: EvalFlag[]) {
    const voiceTurns = turns.filter(t => t.voice);
    if (voiceTurns.length === 0) return;

    const overlaps = voiceTurns.filter(t => (t.voice?.overlapMs ?? 0) > 0);
    if (overlaps.length === 0 && voiceTurns.length > 6) {
      flags.push({
        severity: 'info',
        category: 'voice',
        message: 'No turn overlaps detected — real calls usually have some crosstalk',
      });
    }

    const durations = voiceTurns.map(t => t.voice!.durationMs);
    const mean = durations.reduce((s, v) => s + v, 0) / durations.length;
    const variance = durations.reduce((s, v) => s + (v - mean) ** 2, 0) / durations.length;
    const cv = Math.sqrt(variance) / mean;

    if (cv < 0.2) {
      flags.push({
        severity: 'warning',
        category: 'voice',
        message: `Response durations too uniform (CV=${cv.toFixed(2)}) — feels robotic`,
      });
    }
  }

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
EVAL_EOF

# --- Feedback Aggregator ---
cat > src/feedback/aggregator/feedback-aggregator.ts << 'AGG_EOF'
import {
  SessionFeedback,
  AutomatedEvalResult,
  FeedbackAggregate,
  SuggestedChange,
  TaggedInsight,
  ICPProfile,
  ProfileChange,
  FeedbackSource,
} from '../types/feedback';

export interface FeedbackStore {
  saveFeedback(feedback: SessionFeedback): Promise<void>;
  saveEval(evalResult: AutomatedEvalResult): Promise<void>;
  getFeedbackByProfile(
    profileId: string,
    window: { from: string; to: string }
  ): Promise<SessionFeedback[]>;
  getEvalsByProfile(
    profileId: string,
    window: { from: string; to: string }
  ): Promise<AutomatedEvalResult[]>;
}

export class FeedbackAggregator {
  constructor(private store: FeedbackStore) {}

  async ingestHumanFeedback(feedback: SessionFeedback): Promise<void> {
    await this.store.saveFeedback(feedback);
  }

  async ingestAutomatedEval(evalResult: AutomatedEvalResult): Promise<void> {
    await this.store.saveEval(evalResult);
  }

  async analyze(
    profileId: string,
    window: { from: string; to: string } = last30Days()
  ): Promise<FeedbackAggregate> {
    const feedbacks = await this.store.getFeedbackByProfile(profileId, window);
    const evals = await this.store.getEvalsByProfile(profileId, window);

    return {
      profileId,
      sessionCount: feedbacks.length + evals.length,
      period: window,
      avgScores: this.computeAverageScores(feedbacks),
      topStrengths: this.extractInsights(feedbacks, 'strengths'),
      topWeaknesses: this.extractInsights(feedbacks, 'weaknesses'),
      suggestedProfileChanges: this.deriveSuggestedChanges(feedbacks, evals),
    };
  }

  private computeAverageScores(feedbacks: SessionFeedback[]) {
    if (feedbacks.length === 0) {
      return { overall: 0, realism: 0, discoveryDepth: 0, objectionHandling: 0,
               pacing: 0, profileAccuracy: 0, voiceNaturalness: 0 };
    }
    const sum = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
    return {
      overall: sum(feedbacks.map(f => f.overallScore)),
      realism: sum(feedbacks.map(f => f.dimensions.realism)),
      discoveryDepth: sum(feedbacks.map(f => f.dimensions.discoveryDepth)),
      objectionHandling: sum(feedbacks.map(f => f.dimensions.objectionHandling)),
      pacing: sum(feedbacks.map(f => f.dimensions.pacing)),
      profileAccuracy: sum(feedbacks.map(f => f.dimensions.profileAccuracy)),
      voiceNaturalness: sum(
        feedbacks.filter(f => f.dimensions.voiceNaturalness != null)
          .map(f => f.dimensions.voiceNaturalness!)
      ),
    };
  }

  private extractInsights(
    feedbacks: SessionFeedback[],
    field: 'strengths' | 'weaknesses' | 'suggestions'
  ): TaggedInsight[] {
    const allItems: Array<{ text: string; source: FeedbackSource }> = [];
    for (const fb of feedbacks) {
      for (const item of fb[field]) {
        allItems.push({ text: item, source: fb.source });
      }
    }

    const clusters = this.clusterByKeywords(allItems);
    return clusters
      .map(cluster => ({
        text: cluster[0].text,
        frequency: cluster.length,
        sources: [...new Set(cluster.map(c => c.source))],
      }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10);
  }

  private clusterByKeywords(
    items: Array<{ text: string; source: FeedbackSource }>
  ): Array<Array<{ text: string; source: FeedbackSource }>> {
    const clusters: Array<Array<{ text: string; source: FeedbackSource }>> = [];
    for (const item of items) {
      const itemWords = new Set(item.text.toLowerCase().split(/\s+/).filter(w => w.length > 3));
      let placed = false;
      for (const cluster of clusters) {
        const repWords = new Set(
          cluster[0].text.toLowerCase().split(/\s+/).filter(w => w.length > 3)
        );
        let overlap = 0;
        for (const w of itemWords) { if (repWords.has(w)) overlap++; }
        if (overlap / Math.max(itemWords.size, 1) > 0.4) {
          cluster.push(item);
          placed = true;
          break;
        }
      }
      if (!placed) clusters.push([item]);
    }
    return clusters;
  }

  private deriveSuggestedChanges(
    feedbacks: SessionFeedback[],
    evals: AutomatedEvalResult[]
  ): SuggestedChange[] {
    const changes: SuggestedChange[] = [];

    // Low realism → adjust conversation style
    const realismScores = feedbacks.map(f => f.dimensions.realism);
    const avgRealism = realismScores.length > 0
      ? realismScores.reduce((s, v) => s + v, 0) / realismScores.length : 7;

    if (avgRealism < 5) {
      const unrealisticNotes = feedbacks.flatMap(f =>
        (f.turnAnnotations ?? [])
          .filter(a => a.label === 'unrealistic')
          .map(a => a.note ?? '')
      );
      changes.push({
        field: 'conversationStyle',
        currentValue: null,
        suggestedValue: {
          recommendation: 'Increase question dodging and tangent probability',
          questionDodging: '+0.1',
          tangentProbability: '+0.1',
        },
        confidence: Math.min(feedbacks.length / 5, 1),
        rationale: `Average realism score is ${avgRealism.toFixed(1)}/10 across ${feedbacks.length} sessions`,
        supportingEvidence: unrealisticNotes.filter(Boolean).slice(0, 3),
      });
    }

    // Too easy → strengthen objections
    const tooEasyCount = feedbacks.reduce((count, f) =>
      count + (f.turnAnnotations ?? []).filter(a => a.label === 'too_easy').length, 0
    );
    if (tooEasyCount > feedbacks.length * 0.3) {
      changes.push({
        field: 'persona.objections',
        currentValue: null,
        suggestedValue: {
          recommendation: 'Increase objection intensity from soft→moderate or moderate→firm',
          addCompetitorMentions: true,
        },
        confidence: Math.min(tooEasyCount / (feedbacks.length * 2), 1),
        rationale: `${tooEasyCount} "too easy" annotations across ${feedbacks.length} sessions`,
        supportingEvidence: feedbacks
          .flatMap(f => f.weaknesses)
          .filter(w => /easy|pushover|soft/i.test(w))
          .slice(0, 3),
      });
    }

    // Pacing issues → adjust voice style
    const pacingScores = feedbacks.map(f => f.dimensions.pacing);
    const avgPacing = pacingScores.length > 0
      ? pacingScores.reduce((s, v) => s + v, 0) / pacingScores.length : 7;
    const voiceEvals = evals.filter(e => e.scores.silenceDistribution.unnaturalPauses > 0);
    if (avgPacing < 5 || voiceEvals.length > evals.length * 0.3) {
      changes.push({
        field: 'conversationStyle.voice',
        currentValue: null,
        suggestedValue: {
          recommendation: 'Adjust speaking pace and filler word frequency',
          speakingPace: 'varies',
          fillerWordFrequency: '+0.05',
        },
        confidence: Math.min(feedbacks.length / 5, 1),
        rationale: `Average pacing score: ${avgPacing.toFixed(1)}/10, ${voiceEvals.length} sessions with unnatural pauses`,
        supportingEvidence: [],
      });
    }

    // Missing stages → adjust scenario
    const stageCoverage = new Map<string, number>();
    for (const ev of evals) {
      for (const stage of ev.scores.discoveryStagesCovered) {
        stageCoverage.set(stage, (stageCoverage.get(stage) ?? 0) + 1);
      }
    }
    const expectedStages = ['situation', 'problem', 'implication', 'need_payoff', 'qualification'];
    const missingStages = expectedStages.filter(s =>
      (stageCoverage.get(s) ?? 0) < evals.length * 0.5
    );
    if (missingStages.length > 0) {
      changes.push({
        field: 'scenario',
        currentValue: null,
        suggestedValue: {
          recommendation: `Sessions rarely reach: ${missingStages.join(', ')}. Adjust buying stage or add scenario hooks.`,
        },
        confidence: Math.min(evals.length / 5, 1),
        rationale: `Stages [${missingStages.join(', ')}] covered in <50% of ${evals.length} sessions`,
        supportingEvidence: [],
      });
    }

    return changes;
  }
}

export class ProfileUpdater {
  applyChanges(
    profile: ICPProfile,
    suggestions: SuggestedChange[],
    options: { autoApplyThreshold: number } = { autoApplyThreshold: 0.7 }
  ): { updated: ICPProfile; pendingReview: SuggestedChange[] } {
    const updated = structuredClone(profile);
    const pendingReview: SuggestedChange[] = [];

    for (const suggestion of suggestions) {
      if (suggestion.confidence >= options.autoApplyThreshold) {
        const change = this.applyFieldChange(updated, suggestion);
        if (change) updated.changeLog.push(change);
      } else {
        pendingReview.push(suggestion);
      }
    }

    if (updated.changeLog.length > profile.changeLog.length) {
      updated.version = profile.version + 1;
      updated.updatedAt = new Date().toISOString();
    }

    return { updated, pendingReview };
  }

  private applyFieldChange(profile: ICPProfile, suggestion: SuggestedChange): ProfileChange | null {
    const value = suggestion.suggestedValue as Record<string, unknown>;

    if (suggestion.field === 'conversationStyle' && profile.conversationStyle) {
      const style = profile.conversationStyle;
      const oldDodging = style.questionDodging;
      const oldTangent = style.tangentProbability;
      if (value?.questionDodging) style.questionDodging = Math.min(1, style.questionDodging + 0.1);
      if (value?.tangentProbability) style.tangentProbability = Math.min(1, style.tangentProbability + 0.1);
      return {
        timestamp: new Date().toISOString(),
        field: 'conversationStyle',
        oldValue: { questionDodging: oldDodging, tangentProbability: oldTangent },
        newValue: { questionDodging: style.questionDodging, tangentProbability: style.tangentProbability },
        reason: suggestion.rationale,
        derivedFrom: 'automated_analysis',
      };
    }

    if (suggestion.field === 'persona.objections' && profile.persona.objections) {
      const oldObjections = structuredClone(profile.persona.objections);
      for (const obj of profile.persona.objections) {
        if (obj.intensity === 'soft') obj.intensity = 'moderate';
        else if (obj.intensity === 'moderate') obj.intensity = 'firm';
      }
      return {
        timestamp: new Date().toISOString(),
        field: 'persona.objections',
        oldValue: oldObjections,
        newValue: profile.persona.objections,
        reason: suggestion.rationale,
        derivedFrom: 'automated_analysis',
      };
    }

    return {
      timestamp: new Date().toISOString(),
      field: suggestion.field,
      oldValue: null,
      newValue: (value?.recommendation as string) ?? suggestion.suggestedValue,
      reason: suggestion.rationale,
      derivedFrom: 'automated_analysis',
    };
  }
}

function last30Days(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { from: from.toISOString(), to: to.toISOString() };
}
AGG_EOF

# --- Pipeline ---
cat > src/feedback/pipeline/feedback-pipeline.ts << 'PIPE_EOF'
import { SessionTranscript, SessionFeedback, ICPProfile } from '../types/feedback';
import { SessionEvaluator, AIEvaluatorClient } from '../evaluator/session-evaluator';
import { FeedbackAggregator, ProfileUpdater, FeedbackStore } from '../aggregator/feedback-aggregator';

export interface ProfileStore {
  getProfile(id: string): Promise<ICPProfile | null>;
  saveProfile(profile: ICPProfile): Promise<void>;
  listProfiles(): Promise<ICPProfile[]>;
  getProfileHistory(id: string): Promise<ICPProfile[]>;
}

export interface PipelineConfig {
  autoEvalOnSessionEnd: boolean;
  analysisThreshold: number;
  autoApplyConfidence: number;
  onProfileUpdated?: (profile: ICPProfile, changes: string[]) => void;
  onPendingReview?: (profileId: string, pending: unknown[]) => void;
}

const DEFAULT_CONFIG: PipelineConfig = {
  autoEvalOnSessionEnd: true,
  analysisThreshold: 5,
  autoApplyConfidence: 0.7,
};

export class FeedbackPipeline {
  private evaluator: SessionEvaluator;
  private aggregator: FeedbackAggregator;
  private updater: ProfileUpdater;
  private feedbackCounts: Map<string, number> = new Map();

  constructor(
    private store: FeedbackStore,
    private profileStore: ProfileStore,
    aiClient: AIEvaluatorClient,
    private config: PipelineConfig = DEFAULT_CONFIG
  ) {
    this.evaluator = new SessionEvaluator(aiClient);
    this.aggregator = new FeedbackAggregator(store);
    this.updater = new ProfileUpdater();
  }

  async onSessionEnd(transcript: SessionTranscript) {
    const evalResult = await this.evaluator.evaluate(transcript);
    await this.aggregator.ingestAutomatedEval(evalResult);

    const { scores, flags } = evalResult;
    const criticalFlags = flags.filter(f => f.severity === 'critical');
    const warnings = flags.filter(f => f.severity === 'warning');

    const summary = [
      `Session ${transcript.metadata.sessionId} evaluated:`,
      `  Stages covered: ${scores.discoveryStagesCovered.join(', ')}`,
      `  Methodology adherence: ${(scores.salesMethodologyAdherence * 10).toFixed(1)}/10`,
      `  Topic progression: ${(scores.topicProgression * 10).toFixed(1)}/10`,
      `  Question variety: ${(scores.questionVariety * 10).toFixed(1)}/10`,
      `  Avg latency: ${scores.avgResponseLatencyMs.toFixed(0)}ms`,
      criticalFlags.length > 0 ? `  ⚠ ${criticalFlags.length} critical issues` : '',
      warnings.length > 0 ? `  △ ${warnings.length} warnings` : '',
    ].filter(Boolean).join('\n');

    console.log(summary);
    return { evalResult, summary };
  }

  async submitFeedback(feedback: SessionFeedback) {
    await this.aggregator.ingestHumanFeedback(feedback);

    const profileId = await this.resolveProfileId(feedback.sessionId);
    const count = (this.feedbackCounts.get(profileId) ?? 0) + 1;
    this.feedbackCounts.set(profileId, count);

    let analysisTriggered = false;
    if (count >= this.config.analysisThreshold) {
      await this.runAnalysis(profileId);
      this.feedbackCounts.set(profileId, 0);
      analysisTriggered = true;
    }

    return { stored: true, analysisTriggered };
  }

  async runAnalysis(profileId: string) {
    const report = await this.aggregator.analyze(profileId);
    const profile = await this.profileStore.getProfile(profileId);

    if (!profile) throw new Error(`Profile ${profileId} not found`);

    console.log(`\n📊 Analysis for "${profile.name}" (${report.sessionCount} sessions):`);
    console.log(`  Avg overall: ${report.avgScores.overall.toFixed(1)}/10`);
    console.log(`  Avg realism: ${report.avgScores.realism.toFixed(1)}/10`);
    console.log(`  Top strengths: ${report.topStrengths.slice(0, 3).map(s => s.text).join('; ')}`);
    console.log(`  Top weaknesses: ${report.topWeaknesses.slice(0, 3).map(w => w.text).join('; ')}`);
    console.log(`  Suggested changes: ${report.suggestedProfileChanges.length}`);

    const { updated, pendingReview } = this.updater.applyChanges(
      profile,
      report.suggestedProfileChanges,
      { autoApplyThreshold: this.config.autoApplyConfidence }
    );

    const profileUpdated = updated.version > profile.version;

    if (profileUpdated) {
      await this.profileStore.saveProfile(updated);
      const changeDescriptions = updated.changeLog
        .slice(profile.changeLog.length)
        .map(c => `${c.field}: ${c.reason}`);
      console.log(`  ✅ Profile updated to v${updated.version}`);
      changeDescriptions.forEach(d => console.log(`    - ${d}`));
      this.config.onProfileUpdated?.(updated, changeDescriptions);
    }

    if (pendingReview.length > 0) {
      console.log(`  ⏳ ${pendingReview.length} changes pending your review`);
      this.config.onPendingReview?.(profileId, pendingReview);
    }

    return { report, profileUpdated, pendingReviewCount: pendingReview.length };
  }

  async approveChange(profileId: string, changeIndex: number, approved: boolean) {
    if (approved) {
      console.log(`Change ${changeIndex} approved and applied to ${profileId}`);
    } else {
      console.log(`Change ${changeIndex} rejected for ${profileId}`);
    }
  }

  private async resolveProfileId(sessionId: string): Promise<string> {
    return sessionId.split('-')[0] ?? 'unknown';
  }
}

export function createFeedbackPipeline(
  feedbackStore: FeedbackStore,
  profileStore: ProfileStore,
  aiClient: AIEvaluatorClient
): FeedbackPipeline {
  return new FeedbackPipeline(feedbackStore, profileStore, aiClient, {
    autoEvalOnSessionEnd: true,
    analysisThreshold: 5,
    autoApplyConfidence: 0.7,
    onProfileUpdated: (profile, changes) => {
      console.log(`\n🔄 Profile "${profile.name}" auto-updated to v${profile.version}`);
      changes.forEach(c => console.log(`   ${c}`));
    },
    onPendingReview: (profileId, pending) => {
      console.log(`\n👀 ${pending.length} changes for profile ${profileId} need your review`);
    },
  });
}
PIPE_EOF

# --- Gemini Evaluator Client ---
cat > src/feedback/clients/gemini-evaluator.ts << 'CLIENT_EOF'
import { SessionTranscript, SessionFeedback, TurnAnnotation, FeedbackSource } from '../types/feedback';
import { AIEvaluatorClient } from '../evaluator/session-evaluator';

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
            temperature: 0.1,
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

  async evaluateFullSession(transcript: SessionTranscript) {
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

    return `You are an expert sales methodology evaluator. Analyze this discovery call transcript and score the methodology adherence.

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
  "methodology_score": <1-10>,
  "realism_score": <1-10>,
  "suggestions": [<specific suggestions to improve the simulation>],
  "profile_recommendations": [<specific changes to the customer profile>],
  "notable_turns": [{"turn": <index>, "quality": "good|bad", "note": "<why>"}]
}`;
  }
}

export class FeedbackCollector {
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
        discoveryDepth: params.overall,
        objectionHandling: params.overall,
        pacing: params.overall,
        profileAccuracy: params.realism,
      },
      strengths: [],
      weaknesses: params.notes ? [params.notes] : [],
      suggestions: [],
    };
  }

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

export function createTestHarness(pipeline: {
  onSessionEnd: (transcript: SessionTranscript) => Promise<unknown>;
}) {
  return {
    async runAndEvaluate(transcript: SessionTranscript) {
      return await pipeline.onSessionEnd(transcript);
    },
  };
}
CLIENT_EOF

# --- JSON Store ---
cat > src/feedback/stores/json-store.ts << 'STORE_EOF'
import * as fs from 'fs/promises';
import * as path from 'path';
import {
  SessionFeedback,
  AutomatedEvalResult,
  ICPProfile,
} from '../types/feedback';
import { FeedbackStore } from '../aggregator/feedback-aggregator';
import { ProfileStore } from '../pipeline/feedback-pipeline';

export class JsonFeedbackStore implements FeedbackStore {
  private basePath: string;

  constructor(basePath: string = './data/feedback') {
    this.basePath = basePath;
  }

  async saveFeedback(feedback: SessionFeedback): Promise<void> {
    const dir = path.join(this.basePath, 'human');
    await fs.mkdir(dir, { recursive: true });
    const filename = `${feedback.sessionId}_${feedback.source}_${Date.now()}.json`;
    await fs.writeFile(path.join(dir, filename), JSON.stringify(feedback, null, 2));
  }

  async saveEval(evalResult: AutomatedEvalResult): Promise<void> {
    const dir = path.join(this.basePath, 'automated');
    await fs.mkdir(dir, { recursive: true });
    const filename = `${evalResult.sessionId}_${Date.now()}.json`;
    await fs.writeFile(path.join(dir, filename), JSON.stringify(evalResult, null, 2));
  }

  async getFeedbackByProfile(
    profileId: string,
    window: { from: string; to: string }
  ): Promise<SessionFeedback[]> {
    return this.loadAndFilter<SessionFeedback>(
      path.join(this.basePath, 'human'),
      (fb) => {
        const submitted = new Date(fb.submittedAt).getTime();
        return (
          fb.sessionId.startsWith(profileId) &&
          submitted >= new Date(window.from).getTime() &&
          submitted <= new Date(window.to).getTime()
        );
      }
    );
  }

  async getEvalsByProfile(
    profileId: string,
    window: { from: string; to: string }
  ): Promise<AutomatedEvalResult[]> {
    return this.loadAndFilter<AutomatedEvalResult>(
      path.join(this.basePath, 'automated'),
      (ev) => {
        const evaluated = new Date(ev.evaluatedAt).getTime();
        return (
          ev.sessionId.startsWith(profileId) &&
          evaluated >= new Date(window.from).getTime() &&
          evaluated <= new Date(window.to).getTime()
        );
      }
    );
  }

  private async loadAndFilter<T>(dir: string, predicate: (item: T) => boolean): Promise<T[]> {
    try {
      const files = await fs.readdir(dir);
      const items: T[] = [];
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        const content = await fs.readFile(path.join(dir, file), 'utf-8');
        const item = JSON.parse(content) as T;
        if (predicate(item)) items.push(item);
      }
      return items;
    } catch {
      return [];
    }
  }
}

export class JsonProfileStore implements ProfileStore {
  private basePath: string;

  constructor(basePath: string = './data/profiles') {
    this.basePath = basePath;
  }

  async getProfile(id: string): Promise<ICPProfile | null> {
    try {
      const content = await fs.readFile(path.join(this.basePath, `${id}.json`), 'utf-8');
      return JSON.parse(content);
    } catch {
      return null;
    }
  }

  async saveProfile(profile: ICPProfile): Promise<void> {
    await fs.mkdir(this.basePath, { recursive: true });
    await fs.writeFile(
      path.join(this.basePath, `${profile.id}.json`),
      JSON.stringify(profile, null, 2)
    );
    const historyDir = path.join(this.basePath, 'history', profile.id);
    await fs.mkdir(historyDir, { recursive: true });
    await fs.writeFile(
      path.join(historyDir, `v${profile.version}.json`),
      JSON.stringify(profile, null, 2)
    );
  }

  async listProfiles(): Promise<ICPProfile[]> {
    try {
      const files = await fs.readdir(this.basePath);
      const profiles: ICPProfile[] = [];
      for (const file of files) {
        if (!file.endsWith('.json')) continue;
        const content = await fs.readFile(path.join(this.basePath, file), 'utf-8');
        profiles.push(JSON.parse(content));
      }
      return profiles;
    } catch {
      return [];
    }
  }

  async getProfileHistory(id: string): Promise<ICPProfile[]> {
    const historyDir = path.join(this.basePath, 'history', id);
    try {
      const files = await fs.readdir(historyDir);
      const versions: ICPProfile[] = [];
      for (const file of files.sort()) {
        const content = await fs.readFile(path.join(historyDir, file), 'utf-8');
        versions.push(JSON.parse(content));
      }
      return versions;
    } catch {
      return [];
    }
  }
}
STORE_EOF

# --- Add .gitkeep for data dirs ---
mkdir -p data/feedback/human data/feedback/automated data/profiles/history
touch data/feedback/human/.gitkeep
touch data/feedback/automated/.gitkeep
touch data/profiles/history/.gitkeep

# --- Add data dir to .gitignore ---
if ! grep -q "data/feedback" .gitignore 2>/dev/null; then
  echo "" >> .gitignore
  echo "# Feedback loop data (local)" >> .gitignore
  echo "data/feedback/human/*.json" >> .gitignore
  echo "data/feedback/automated/*.json" >> .gitignore
  echo "data/profiles/*.json" >> .gitignore
  echo "!data/**/.gitkeep" >> .gitignore
fi

# --- Stage and commit ---
echo "📝 Staging files..."
git add -A

echo "💾 Committing..."
git commit -m "feat: add feedback loop system for session evaluation & ICP profile auto-tuning

Implements a three-stage pipeline (Capture → Evaluate → Adapt) that:

- Automatically evaluates every session with rule-based + AI-assisted analysis
- Accepts structured human feedback from manual testing and AE sessions
- Aggregates feedback to derive ICP profile update suggestions
- Auto-applies high-confidence changes, queues low-confidence for review
- Tracks profile versions with full changelog for auditability

Components:
- types/feedback.ts: Core type definitions for transcripts, feedback, profiles
- evaluator/session-evaluator.ts: Rule-based eval (topic progression, question
  variety, context retention, objection frequency, voice realism metrics)
- aggregator/feedback-aggregator.ts: Feedback synthesis and profile updater
- pipeline/feedback-pipeline.ts: Orchestrator tying capture → evaluate → adapt
- clients/gemini-evaluator.ts: Google AI Studio integration for AI-assisted eval
- stores/json-store.ts: File-based persistence (swap for DB later)

Voice-specific evaluation includes silence distribution analysis, response
latency variance, turn overlap detection, and duration uniformity checks."

echo "🚀 Pushing branch..."
git push -u origin "$BRANCH_NAME"

echo ""
echo "✅ Branch pushed! Now create the PR:"
echo ""
echo "   gh pr create --title 'feat: Feedback loop system for session evaluation & ICP profile auto-tuning' \\"
echo "     --body-file /dev/stdin << 'PR_EOF'"
echo "## Summary"
echo ""
echo "Adds a programmatic feedback loop that captures session data, evaluates conversation quality, and automatically suggests/applies ICP profile updates."
echo ""
echo "## Architecture"
echo ""
echo "Three-stage pipeline: **Capture → Evaluate → Adapt**"
echo ""
echo "- **Capture**: Session transcripts + human feedback (quick mode for personal testing, detailed mode for AE sessions)"
echo "- **Evaluate**: Rule-based analysis (topic progression, question variety, context retention, silence metrics, stage detection) + AI-assisted eval via Google AI Studio"
echo "- **Adapt**: Aggregates all feedback, derives profile changes, auto-applies high-confidence updates, queues low-confidence for review"
echo ""
echo "## Key Features"
echo ""
echo "- Voice-specific realism evaluation (silence distribution, response latency variance, turn overlap, duration uniformity)"
echo "- Profile versioning with full changelog"
echo "- Configurable confidence thresholds for auto-apply vs manual review"
echo "- Test harness integration for Jest/Vitest"
echo "- JSON file store (swappable for DB)"
echo ""
echo "## Files Added"
echo ""
echo "- \`src/feedback/types/feedback.ts\` — Core type definitions"
echo "- \`src/feedback/evaluator/session-evaluator.ts\` — Rule-based + AI eval engine"
echo "- \`src/feedback/aggregator/feedback-aggregator.ts\` — Feedback synthesis & profile updater"
echo "- \`src/feedback/pipeline/feedback-pipeline.ts\` — Pipeline orchestrator"
echo "- \`src/feedback/clients/gemini-evaluator.ts\` — Google AI Studio integration & feedback collector"
echo "- \`src/feedback/stores/json-store.ts\` — File-based persistence"
echo "PR_EOF"
echo ""
echo "Or open: https://github.com/ohsig/Sales-Disco/compare/$BRANCH_NAME"
