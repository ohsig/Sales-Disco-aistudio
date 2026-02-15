// ============================================================
// Feedback Loop Pipeline Orchestrator
// Ties together: Capture → Evaluate → Adapt
// ============================================================

import { SessionTranscript, SessionFeedback, ICPProfile } from '../types/feedback';
import { SessionEvaluator, AIEvaluatorClient } from '../evaluator/session-evaluator';
import { FeedbackAggregator, ProfileUpdater, FeedbackStore } from '../aggregator/feedback-aggregator';

export interface PipelineConfig {
  /** Run automated eval immediately after each session */
  autoEvalOnSessionEnd: boolean;
  /** Run profile analysis after this many new feedbacks */
  analysisThreshold: number;
  /** Auto-apply profile changes above this confidence */
  autoApplyConfidence: number;
  /** Webhook/callback when profile is updated */
  onProfileUpdated?: (profile: ICPProfile, changes: string[]) => void;
  /** Webhook/callback when changes need human review */
  onPendingReview?: (profileId: string, pending: unknown[]) => void;
}

const DEFAULT_CONFIG: PipelineConfig = {
  autoEvalOnSessionEnd: true,
  analysisThreshold: 5,
  autoApplyConfidence: 0.7,
};

/**
 * Main orchestrator for the feedback loop.
 *
 * Typical flow:
 *
 * 1. Session completes → pipeline.onSessionEnd(transcript)
 *    - Automatically runs eval
 *    - Stores transcript + eval
 *
 * 2. Human provides feedback → pipeline.submitFeedback(feedback)
 *    - Stores feedback
 *    - If threshold reached, triggers analysis
 *
 * 3. Analysis runs → pipeline.runAnalysis(profileId)
 *    - Aggregates all feedback + evals
 *    - Derives suggested profile changes
 *    - Auto-applies high-confidence changes
 *    - Queues low-confidence changes for your review
 *
 * 4. You review pending changes → pipeline.approveChange(...)
 *    - Applies approved changes, bumps profile version
 */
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

  // ----------------------------------------------------------------
  // Stage 1: CAPTURE — Session ends, run eval
  // ----------------------------------------------------------------

  async onSessionEnd(transcript: SessionTranscript): Promise<{
    evalResult: Awaited<ReturnType<SessionEvaluator['evaluate']>>;
    summary: string;
  }> {
    // Run automated evaluation
    const evalResult = await this.evaluator.evaluate(transcript);
    await this.aggregator.ingestAutomatedEval(evalResult);

    // Build a quick summary for the console/UI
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

  // ----------------------------------------------------------------
  // Stage 2: CAPTURE — Human feedback submitted
  // ----------------------------------------------------------------

  async submitFeedback(feedback: SessionFeedback): Promise<{
    stored: boolean;
    analysisTriggered: boolean;
  }> {
    await this.aggregator.ingestHumanFeedback(feedback);

    // Track feedback count per profile to know when to trigger analysis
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

  // ----------------------------------------------------------------
  // Stage 3: ANALYZE & ADAPT — Aggregate and update profiles
  // ----------------------------------------------------------------

  async runAnalysis(profileId: string): Promise<{
    report: Awaited<ReturnType<FeedbackAggregator['analyze']>>;
    profileUpdated: boolean;
    pendingReviewCount: number;
  }> {
    const report = await this.aggregator.analyze(profileId);
    const profile = await this.profileStore.getProfile(profileId);

    if (!profile) {
      throw new Error(`Profile ${profileId} not found`);
    }

    console.log(`\n📊 Analysis for "${profile.name}" (${report.sessionCount} sessions):`);
    console.log(`  Avg overall: ${report.avgScores.overall.toFixed(1)}/10`);
    console.log(`  Avg realism: ${report.avgScores.realism.toFixed(1)}/10`);
    console.log(`  Top strengths: ${report.topStrengths.slice(0, 3).map(s => s.text).join('; ')}`);
    console.log(`  Top weaknesses: ${report.topWeaknesses.slice(0, 3).map(w => w.text).join('; ')}`);
    console.log(`  Suggested changes: ${report.suggestedProfileChanges.length}`);

    // Apply changes based on confidence threshold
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

  // ----------------------------------------------------------------
  // Stage 4: Manual review — Approve/reject pending changes
  // ----------------------------------------------------------------

  async approveChange(
    profileId: string,
    changeIndex: number,
    approved: boolean
  ): Promise<void> {
    // In production, fetch pending changes from your store
    // For now this shows the pattern
    if (approved) {
      const profile = await this.profileStore.getProfile(profileId);
      if (!profile) return;
      // Re-apply the specific change with threshold = 0 (force apply)
      // ... implementation depends on your pending change storage
      console.log(`Change ${changeIndex} approved and applied to ${profileId}`);
    } else {
      console.log(`Change ${changeIndex} rejected for ${profileId}`);
    }
  }

  // ----------------------------------------------------------------
  // Helpers
  // ----------------------------------------------------------------

  private async resolveProfileId(sessionId: string): Promise<string> {
    // In production, look up which profile was used for this session
    // For now, return a placeholder
    return sessionId.split('-')[0] ?? 'unknown';
  }
}

// ============================================================
// Profile Store Interface
// ============================================================

export interface ProfileStore {
  getProfile(id: string): Promise<ICPProfile | null>;
  saveProfile(profile: ICPProfile): Promise<void>;
  listProfiles(): Promise<ICPProfile[]>;
  getProfileHistory(id: string): Promise<ICPProfile[]>;
}

// ============================================================
// Example: Wiring it all together
// ============================================================

/**
 * Example initialization for your Sales-Disco app.
 * Drop this into your app's startup code.
 */
export function createFeedbackPipeline(
  feedbackStore: FeedbackStore,
  profileStore: ProfileStore,
  aiClient: AIEvaluatorClient
): FeedbackPipeline {
  return new FeedbackPipeline(feedbackStore, profileStore, aiClient, {
    autoEvalOnSessionEnd: true,
    analysisThreshold: 5,       // Analyze after every 5 feedbacks
    autoApplyConfidence: 0.7,   // Auto-apply changes with 70%+ confidence
    onProfileUpdated: (profile, changes) => {
      console.log(`\n🔄 Profile "${profile.name}" auto-updated to v${profile.version}`);
      changes.forEach(c => console.log(`   ${c}`));
    },
    onPendingReview: (profileId, pending) => {
      console.log(`\n👀 ${pending.length} changes for profile ${profileId} need your review`);
      // Could send a Slack notification, email, etc.
    },
  });
}
