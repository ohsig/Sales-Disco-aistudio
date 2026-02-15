// ============================================================
// Feedback Aggregator & Profile Updater
// Closes the loop: Feedback → Analysis → Profile Changes
// ============================================================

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

/**
 * Aggregates feedback from all sources (automated evals, your personal
 * testing, and AE sessions) and produces actionable profile updates.
 *
 * Usage:
 *   const aggregator = new FeedbackAggregator(store);
 *   aggregator.ingestHumanFeedback(feedback);
 *   aggregator.ingestAutomatedEval(evalResult);
 *   const report = await aggregator.analyze('profile-123');
 *   const updated = await updater.applyChanges(profile, report.suggestedProfileChanges);
 */
export class FeedbackAggregator {
  constructor(private store: FeedbackStore) {}

  async ingestHumanFeedback(feedback: SessionFeedback): Promise<void> {
    await this.store.saveFeedback(feedback);
  }

  async ingestAutomatedEval(evalResult: AutomatedEvalResult): Promise<void> {
    await this.store.saveEval(evalResult);
  }

  /**
   * Analyze all feedback for a given profile over a time window.
   * This is what you run periodically (or on-demand) to see what to change.
   */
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

  // ------------------------------------------------------------------
  // Score Aggregation
  // ------------------------------------------------------------------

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

  // ------------------------------------------------------------------
  // Insight Extraction
  // ------------------------------------------------------------------

  /**
   * Groups free-text feedback into themed clusters and ranks by frequency.
   * Uses simple keyword overlap — upgrade to embedding similarity for production.
   */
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

    // Simple deduplication by keyword similarity
    const clusters = this.clusterByKeywords(allItems);

    return clusters
      .map(cluster => ({
        text: cluster[0].text, // Use the first occurrence as representative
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
        // If > 40% keyword overlap, same cluster
        let overlap = 0;
        for (const w of itemWords) { if (repWords.has(w)) overlap++; }
        if (overlap / Math.max(itemWords.size, 1) > 0.4) {
          cluster.push(item);
          placed = true;
          break;
        }
      }

      if (!placed) {
        clusters.push([item]);
      }
    }

    return clusters;
  }

  // ------------------------------------------------------------------
  // Profile Change Derivation
  // ------------------------------------------------------------------

  /**
   * The core intelligence: looks at patterns across feedback & evals
   * and recommends specific profile field changes.
   */
  private deriveSuggestedChanges(
    feedbacks: SessionFeedback[],
    evals: AutomatedEvalResult[]
  ): SuggestedChange[] {
    const changes: SuggestedChange[] = [];

    // --- 1. Realism too low → adjust conversationStyle ---
    const realismScores = feedbacks.map(f => f.dimensions.realism);
    const avgRealism = realismScores.length > 0
      ? realismScores.reduce((s, v) => s + v, 0) / realismScores.length : 7;

    if (avgRealism < 5) {
      // Look at what people said was unrealistic
      const unrealisticNotes = feedbacks.flatMap(f =>
        (f.turnAnnotations ?? [])
          .filter(a => a.label === 'unrealistic')
          .map(a => a.note ?? '')
      );

      changes.push({
        field: 'conversationStyle',
        currentValue: null, // Will be filled from actual profile
        suggestedValue: {
          recommendation: 'Increase question dodging and tangent probability',
          questionDodging: '+0.1',
          tangentProbability: '+0.1',
        },
        confidence: Math.min(feedbacks.length / 5, 1), // More data = more confidence
        rationale: `Average realism score is ${avgRealism.toFixed(1)}/10 across ${feedbacks.length} sessions`,
        supportingEvidence: unrealisticNotes.filter(Boolean).slice(0, 3),
      });
    }

    // --- 2. Objections too easy → strengthen objection patterns ---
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

    // --- 3. Pacing issues → adjust voice style ---
    const pacingScores = feedbacks.map(f => f.dimensions.pacing);
    const avgPacing = pacingScores.length > 0
      ? pacingScores.reduce((s, v) => s + v, 0) / pacingScores.length : 7;

    const voiceEvals = evals.filter(e => e.scores.silenceDistribution.unnaturalPauses > 0);
    if (avgPacing < 5 || voiceEvals.length > evals.length * 0.3) {
      changes.push({
        field: 'conversationStyle.voice',
        currentValue: null,
        suggestedValue: {
          recommendation: 'Adjust speaking pace and filler word frequency for more natural rhythm',
          speakingPace: 'varies', // suggest mixed pacing
          fillerWordFrequency: '+0.05',
        },
        confidence: Math.min(feedbacks.length / 5, 1),
        rationale: `Average pacing score: ${avgPacing.toFixed(1)}/10, ${voiceEvals.length} sessions with unnatural pauses`,
        supportingEvidence: [],
      });
    }

    // --- 4. Missing discovery stages → adjust scenario/urgency ---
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
          recommendation: `Sessions rarely reach: ${missingStages.join(', ')}. Consider adjusting buying stage or adding scenario hooks that draw out these stages.`,
        },
        confidence: Math.min(evals.length / 5, 1),
        rationale: `Stages [${missingStages.join(', ')}] covered in <50% of ${evals.length} sessions`,
        supportingEvidence: [],
      });
    }

    return changes;
  }
}

// ============================================================
// Profile Updater — Applies changes with version tracking
// ============================================================

export class ProfileUpdater {
  /**
   * Applies suggested changes to a profile, bumps version,
   * and records the change log. Returns a new profile object
   * (immutable update).
   *
   * Changes above the confidence threshold are applied automatically.
   * Below-threshold changes are returned as "pending review" for you
   * or AEs to approve.
   */
  applyChanges(
    profile: ICPProfile,
    suggestions: SuggestedChange[],
    options: { autoApplyThreshold: number } = { autoApplyThreshold: 0.7 }
  ): { updated: ICPProfile; pendingReview: SuggestedChange[] } {
    const updated = structuredClone(profile);
    const pendingReview: SuggestedChange[] = [];

    for (const suggestion of suggestions) {
      if (suggestion.confidence >= options.autoApplyThreshold) {
        // Auto-apply high-confidence changes
        const change = this.applyFieldChange(updated, suggestion);
        if (change) {
          updated.changeLog.push(change);
        }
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
    const recommendation = value?.recommendation as string | undefined;

    // Example: apply numeric adjustments to conversation style
    if (suggestion.field === 'conversationStyle' && profile.conversationStyle) {
      const style = profile.conversationStyle;
      const oldDodging = style.questionDodging;
      const oldTangent = style.tangentProbability;

      if (value?.questionDodging) {
        style.questionDodging = Math.min(1, style.questionDodging + 0.1);
      }
      if (value?.tangentProbability) {
        style.tangentProbability = Math.min(1, style.tangentProbability + 0.1);
      }

      return {
        timestamp: new Date().toISOString(),
        field: 'conversationStyle',
        oldValue: { questionDodging: oldDodging, tangentProbability: oldTangent },
        newValue: { questionDodging: style.questionDodging, tangentProbability: style.tangentProbability },
        reason: suggestion.rationale,
        derivedFrom: 'automated_analysis',
      };
    }

    // For objections — increase intensity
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

    // For other fields, log the recommendation for manual action
    return {
      timestamp: new Date().toISOString(),
      field: suggestion.field,
      oldValue: null,
      newValue: recommendation ?? suggestion.suggestedValue,
      reason: suggestion.rationale,
      derivedFrom: 'automated_analysis',
    };
  }
}

// ============================================================
// Feedback Store Interface (implement with your DB of choice)
// ============================================================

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

// ============================================================
// Helpers
// ============================================================

function last30Days(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { from: from.toISOString(), to: to.toISOString() };
}
