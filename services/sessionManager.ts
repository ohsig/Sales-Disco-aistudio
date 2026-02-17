
export const SESSION_LIMIT = 180; // 3 minutes total
export const WARNING_TIME = 150; // 2:30 mark
export const RECONNECT_TIME = 170; // 2:50 mark

export type SessionPhase = 'active' | 'warning' | 'reconnecting' | 'failed' | 'refreshed';

/**
 * Determines the current phase of the session based on elapsed seconds.
 */
export const getSessionPhase = (seconds: number): SessionPhase => {
  if (seconds >= RECONNECT_TIME) return 'reconnecting';
  if (seconds >= WARNING_TIME) return 'warning';
  return 'active';
};

/**
 * Formats the remaining time until the next auto-refresh.
 */
export const formatRemainingTime = (seconds: number): string => {
  const remaining = Math.max(0, RECONNECT_TIME - seconds);
  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

/**
 * Generates a prompt-ready history summary from message objects.
 * This is used for context preservation during reconnection.
 */
export const generateHistorySummary = (messages: any[]): string => {
  return messages
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'AE' : 'Prospect'}: ${m.text}`)
    .join('\n');
};
