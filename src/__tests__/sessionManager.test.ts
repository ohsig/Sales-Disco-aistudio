import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  SESSION_LIMIT,
  WARNING_TIME,
  RECONNECT_TIME,
  getSessionPhase,
  getSessionState,
  shouldShowWarning,
  shouldInitiateReconnect,
  canRetryReconnect,
  formatRemainingTime,
  generateHistorySummary,
  SessionTimer,
} from '../../services/sessionManager';
import { Message, SimulationConfig } from '../../types';

describe('Session Manager', () => {
  describe('Constants', () => {
    it('SESSION_LIMIT is 180 seconds (3 minutes)', () => {
      expect(SESSION_LIMIT).toBe(180);
    });

    it('WARNING_TIME is 150 seconds (2:30)', () => {
      expect(WARNING_TIME).toBe(150);
    });

    it('RECONNECT_TIME is 170 seconds (2:50)', () => {
      expect(RECONNECT_TIME).toBe(170);
    });
  });

  describe('getSessionPhase', () => {
    it('returns "active" for time below WARNING_TIME', () => {
      expect(getSessionPhase(0)).toBe('active');
      expect(getSessionPhase(100)).toBe('active');
      expect(getSessionPhase(149)).toBe('active');
    });

    it('returns "warning" for time at or above WARNING_TIME but below RECONNECT_TIME', () => {
      expect(getSessionPhase(150)).toBe('warning');
      expect(getSessionPhase(160)).toBe('warning');
      expect(getSessionPhase(169)).toBe('warning');
    });

    it('returns "reconnecting" for time at or above RECONNECT_TIME', () => {
      expect(getSessionPhase(170)).toBe('reconnecting');
      expect(getSessionPhase(180)).toBe('reconnecting');
      expect(getSessionPhase(200)).toBe('reconnecting');
    });
  });

  describe('getSessionState', () => {
    it('returns correct state for active phase', () => {
      const state = getSessionState(60);
      expect(state.phase).toBe('active');
      expect(state.elapsedTime).toBe(60);
      expect(state.remainingTime).toBe(120);
      expect(state.reconnectAttempts).toBe(0);
    });

    it('returns correct state for warning phase', () => {
      const state = getSessionState(155);
      expect(state.phase).toBe('warning');
      expect(state.elapsedTime).toBe(155);
      expect(state.remainingTime).toBe(25);
    });

    it('returns correct state with reconnect attempts', () => {
      const state = getSessionState(100, 2);
      expect(state.reconnectAttempts).toBe(2);
    });

    it('remaining time does not go negative', () => {
      const state = getSessionState(200);
      expect(state.remainingTime).toBe(0);
    });
  });

  describe('shouldShowWarning', () => {
    it('returns true only at exactly WARNING_TIME', () => {
      expect(shouldShowWarning(149)).toBe(false);
      expect(shouldShowWarning(150)).toBe(true);
      expect(shouldShowWarning(151)).toBe(false);
    });
  });

  describe('shouldInitiateReconnect', () => {
    it('returns true only at exactly RECONNECT_TIME', () => {
      expect(shouldInitiateReconnect(169)).toBe(false);
      expect(shouldInitiateReconnect(170)).toBe(true);
      expect(shouldInitiateReconnect(171)).toBe(false);
    });
  });

  describe('canRetryReconnect', () => {
    it('allows retries below max attempts (3)', () => {
      expect(canRetryReconnect(0)).toBe(true);
      expect(canRetryReconnect(1)).toBe(true);
      expect(canRetryReconnect(2)).toBe(true);
    });

    it('denies retries at or above max attempts', () => {
      expect(canRetryReconnect(3)).toBe(false);
      expect(canRetryReconnect(4)).toBe(false);
    });
  });

  describe('formatRemainingTime', () => {
    it('formats seconds correctly', () => {
      expect(formatRemainingTime(30)).toBe('0:30');
      expect(formatRemainingTime(90)).toBe('1:30');
      expect(formatRemainingTime(120)).toBe('2:00');
      expect(formatRemainingTime(5)).toBe('0:05');
    });
  });

  describe('generateHistorySummary', () => {
    const mockConfig: SimulationConfig = {
      icp: {
        name: 'John Doe',
        role: 'VP of Engineering',
        companyType: 'Tech Company',
        industry: 'Technology',
        painPoints: 'Access control issues',
        tone: 'Professional',
        voice: 'Puck',
      },
      product: {
        name: 'Immuta',
        description: 'Data security platform',
        valueProposition: 'Secure data access',
        gtmMessaging: 'Enterprise security',
      },
      transcripts: '',
    };

    it('returns empty string for no messages', () => {
      expect(generateHistorySummary([], mockConfig)).toBe('');
    });

    it('returns empty string for only system messages', () => {
      const messages: Message[] = [
        { id: '1', role: 'system', text: 'System message', timestamp: Date.now() },
      ];
      expect(generateHistorySummary(messages, mockConfig)).toBe('');
    });

    it('generates correct summary for user and model messages', () => {
      const messages: Message[] = [
        { id: '1', role: 'user', text: 'Hello, how are you?', timestamp: Date.now() },
        { id: '2', role: 'model', text: 'I am doing well, thanks.', timestamp: Date.now() },
      ];
      const summary = generateHistorySummary(messages, mockConfig);
      expect(summary).toContain('AE: Hello, how are you?');
      expect(summary).toContain('John Doe: I am doing well, thanks.');
    });

    it('filters out system messages', () => {
      const messages: Message[] = [
        { id: '1', role: 'system', text: 'System notification', timestamp: Date.now() },
        { id: '2', role: 'user', text: 'Hello', timestamp: Date.now() },
      ];
      const summary = generateHistorySummary(messages, mockConfig);
      expect(summary).not.toContain('System notification');
      expect(summary).toContain('AE: Hello');
    });

    it('filters out empty messages', () => {
      const messages: Message[] = [
        { id: '1', role: 'user', text: '   ', timestamp: Date.now() },
        { id: '2', role: 'user', text: 'Hello', timestamp: Date.now() },
      ];
      const summary = generateHistorySummary(messages, mockConfig);
      expect(summary).toBe('AE: Hello');
    });
  });

  describe('SessionTimer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('calls onTick every second when started', () => {
      const onTick = vi.fn();
      const timer = new SessionTimer({
        onTick,
        onWarning: vi.fn(),
        onReconnectStart: vi.fn(),
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      timer.start();
      vi.advanceTimersByTime(3000);
      timer.stop();

      expect(onTick).toHaveBeenCalledTimes(3);
    });

    it('calls onWarning at WARNING_TIME', () => {
      const onWarning = vi.fn();
      const timer = new SessionTimer({
        onTick: vi.fn(),
        onWarning,
        onReconnectStart: vi.fn(),
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      timer.start();
      vi.advanceTimersByTime(WARNING_TIME * 1000);
      timer.stop();

      expect(onWarning).toHaveBeenCalledTimes(1);
    });

    it('calls onReconnectStart at RECONNECT_TIME', () => {
      const onReconnectStart = vi.fn();
      const timer = new SessionTimer({
        onTick: vi.fn(),
        onWarning: vi.fn(),
        onReconnectStart,
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      timer.start();
      vi.advanceTimersByTime(RECONNECT_TIME * 1000);
      timer.stop();

      expect(onReconnectStart).toHaveBeenCalledTimes(1);
    });

    it('reset clears elapsed time and flags', () => {
      const timer = new SessionTimer({
        onTick: vi.fn(),
        onWarning: vi.fn(),
        onReconnectStart: vi.fn(),
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      timer.start();
      vi.advanceTimersByTime(10000);
      timer.reset();

      expect(timer.getElapsedTime()).toBe(0);
    });

    it('tracks reconnect attempts', () => {
      const timer = new SessionTimer({
        onTick: vi.fn(),
        onWarning: vi.fn(),
        onReconnectStart: vi.fn(),
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      expect(timer.getReconnectAttempts()).toBe(0);
      timer.incrementReconnectAttempts();
      expect(timer.getReconnectAttempts()).toBe(1);
      timer.incrementReconnectAttempts();
      expect(timer.getReconnectAttempts()).toBe(2);
      timer.resetReconnectAttempts();
      expect(timer.getReconnectAttempts()).toBe(0);
    });

    it('canRetry returns correct value based on attempts', () => {
      const timer = new SessionTimer({
        onTick: vi.fn(),
        onWarning: vi.fn(),
        onReconnectStart: vi.fn(),
        onReconnectSuccess: vi.fn(),
        onReconnectFailed: vi.fn(),
      });

      expect(timer.canRetry()).toBe(true);
      timer.incrementReconnectAttempts();
      timer.incrementReconnectAttempts();
      timer.incrementReconnectAttempts();
      expect(timer.canRetry()).toBe(false);
    });
  });
});
