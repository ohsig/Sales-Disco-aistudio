// ============================================================
// JSON File Store — Simple persistence for development
// Swap this out for a DB when you're ready to scale.
// ============================================================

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
      const content = await fs.readFile(
        path.join(this.basePath, `${id}.json`), 'utf-8'
      );
      return JSON.parse(content);
    } catch {
      return null;
    }
  }

  async saveProfile(profile: ICPProfile): Promise<void> {
    await fs.mkdir(this.basePath, { recursive: true });

    // Save current version
    await fs.writeFile(
      path.join(this.basePath, `${profile.id}.json`),
      JSON.stringify(profile, null, 2)
    );

    // Also save versioned snapshot for history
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
