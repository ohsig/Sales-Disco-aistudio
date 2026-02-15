import { Message, SimulationConfig } from '../types';

// Session timing constants (in seconds)
export const SESSION_LIMIT = 180; // 3 minutes
export const WARNING_TIME = 150; // 2:30 - show warning
export const RECONNECT_TIME = 170; // 2:50 - initiate reconnect

export type SessionPhase = 'active' | 'warning' | 'reconnecting' | 'refreshed' | 'failed';

export interface SessionState {
  phase: SessionPhase;
  elapsedTime: number;
  remainingTime: number;
  reconnectAttempts: number;
}

export interface SessionCallbacks {
  onWarning: () => void;
  onReconnectStart: () => void;
  onReconnectSuccess: () => void;
  onReconnectFailed: () => void;
  onTick: (state: SessionState) => void;
}

const MAX_RECONNECT_ATTEMPTS = 3;

export function getSessionPhase(elapsedTime: number): SessionPhase {
  if (elapsedTime >= RECONNECT_TIME) return 'reconnecting';
  if (elapsedTime >= WARNING_TIME) return 'warning';
  return 'active';
}

export function getSessionState(elapsedTime: number, reconnectAttempts: number = 0): SessionState {
  return {
    phase: getSessionPhase(elapsedTime),
    elapsedTime,
    remainingTime: Math.max(0, SESSION_LIMIT - elapsedTime),
    reconnectAttempts,
  };
}

export function shouldShowWarning(elapsedTime: number): boolean {
  return elapsedTime === WARNING_TIME;
}

export function shouldInitiateReconnect(elapsedTime: number): boolean {
  return elapsedTime === RECONNECT_TIME;
}

export function canRetryReconnect(attempts: number): boolean {
  return attempts < MAX_RECONNECT_ATTEMPTS;
}

export function formatRemainingTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function generateHistorySummary(messages: Message[], config: SimulationConfig): string {
  const validMessages = messages.filter(m => m.role !== 'system' && m.text.trim().length > 0);
  
  if (validMessages.length === 0) {
    return '';
  }

  const transcript = validMessages
    .map(m => `${m.role === 'user' ? 'AE' : config.icp.name}: ${m.text}`)
    .join('\n');

  return transcript;
}

export class SessionTimer {
  private intervalId: number | null = null;
  private elapsedTime: number = 0;
  private reconnectAttempts: number = 0;
  private callbacks: SessionCallbacks;
  private warningShown: boolean = false;
  private reconnectInitiated: boolean = false;

  constructor(callbacks: SessionCallbacks) {
    this.callbacks = callbacks;
  }

  start(): void {
    this.stop();
    this.elapsedTime = 0;
    this.warningShown = false;
    this.reconnectInitiated = false;

    this.intervalId = window.setInterval(() => {
      this.elapsedTime += 1;
      const state = getSessionState(this.elapsedTime, this.reconnectAttempts);
      
      this.callbacks.onTick(state);

      if (shouldShowWarning(this.elapsedTime) && !this.warningShown) {
        this.warningShown = true;
        this.callbacks.onWarning();
      }

      if (shouldInitiateReconnect(this.elapsedTime) && !this.reconnectInitiated) {
        this.reconnectInitiated = true;
        this.callbacks.onReconnectStart();
      }
    }, 1000);
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  reset(): void {
    this.elapsedTime = 0;
    this.warningShown = false;
    this.reconnectInitiated = false;
  }

  getElapsedTime(): number {
    return this.elapsedTime;
  }

  incrementReconnectAttempts(): void {
    this.reconnectAttempts += 1;
  }

  resetReconnectAttempts(): void {
    this.reconnectAttempts = 0;
  }

  getReconnectAttempts(): number {
    return this.reconnectAttempts;
  }

  canRetry(): boolean {
    return canRetryReconnect(this.reconnectAttempts);
  }
}
