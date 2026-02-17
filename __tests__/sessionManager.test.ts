
import { describe, it, expect } from 'vitest';
import { getSessionPhase, formatRemainingTime, generateHistorySummary } from '../services/sessionManager';

describe('sessionManager', () => {
  describe('getSessionPhase', () => {
    it('returns active for early session', () => {
      expect(getSessionPhase(30)).toBe('active');
    });

    it('returns warning at 2:30 mark', () => {
      expect(getSessionPhase(150)).toBe('warning');
    });

    it('returns reconnecting at 2:50 mark', () => {
      expect(getSessionPhase(170)).toBe('reconnecting');
    });
  });

  describe('formatRemainingTime', () => {
    it('formats time correctly', () => {
      expect(formatRemainingTime(150)).toBe('0:20'); // 170 - 150 = 20s
      expect(formatRemainingTime(110)).toBe('1:00'); // 170 - 110 = 60s
    });

    it('handles zero or over time', () => {
      expect(formatRemainingTime(170)).toBe('0:00');
      expect(formatRemainingTime(180)).toBe('0:00');
    });
  });

  describe('generateHistorySummary', () => {
    it('creates correct text block', () => {
      const msgs = [
        { role: 'user', text: 'Hello' },
        { role: 'model', text: 'Hi there' },
        { role: 'system', text: 'System msg' }
      ];
      const summary = generateHistorySummary(msgs);
      expect(summary).toContain('AE: Hello');
      expect(summary).toContain('Prospect: Hi there');
      expect(summary).not.toContain('System msg');
    });
  });
});
