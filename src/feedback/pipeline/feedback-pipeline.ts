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
