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
    realism: number;           // How life-like was the prospect?
    discoveryDepth: number;    // Did we uncover real pain?
    objectionHandling: number; // Quality of pushback/objections
    pacing: number;            // Conversational rhythm & timing
    profileAccuracy: number;   // Did prospect stay in character?
    voiceNaturalness?: number; // Voice-only: tone, cadence, pauses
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
  unnaturalPauses: number; // pauses > 5s
  tooQuickResponses: number; // responses < 300ms (feels robotic)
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
  /** How often this should surface (0-1) */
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
  interruptionFrequency: number; // 0-1, how often they cut in
  questionDodging: number;       // 0-1, tendency to avoid direct answers
  tangentProbability: number;    // 0-1, likelihood of going off topic
  /** Voice-specific style attributes */
  voice?: {
    speakingPace: 'slow' | 'medium' | 'fast';
    fillerWordFrequency: number;  // um, uh, like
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
