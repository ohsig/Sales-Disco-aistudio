
import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Web Audio API
class MockAudioContext {
  state = 'suspended';
  currentTime = 0;
  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);
  createGain = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  }));
  createAnalyser = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    fftSize: 256,
    frequencyBinCount: 128,
    getByteFrequencyData: vi.fn(),
  }));
  createMediaStreamSource = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
  }));
  createScriptProcessor = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    onaudioprocess: null,
  }));
  createBufferSource = vi.fn(() => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    onended: null,
    buffer: null,
  }));
  createBuffer = vi.fn(() => ({
    getChannelData: vi.fn(() => new Float32Array(1024)),
    duration: 1,
  }));
  destination = {};
}

vi.stubGlobal('AudioContext', MockAudioContext);
vi.stubGlobal('webkitAudioContext', MockAudioContext);

// Mock MediaDevices
vi.stubGlobal('navigator', {
  ...navigator,
  mediaDevices: {
    getUserMedia: vi.fn().mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    }),
  },
});

// Mock requestAnimationFrame
vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => setTimeout(cb, 0));
vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));

// Mock Google GenAI
vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      chats: {
        create: vi.fn().mockReturnValue({
          sendMessage: vi.fn().mockResolvedValue({ text: 'Mock AI response' }),
        }),
      },
      live: {
        connect: vi.fn().mockReturnValue(Promise.resolve({
          sendRealtimeInput: vi.fn(),
          close: vi.fn(),
        })),
      },
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            score: 85,
            meetingStatus: 'Committed',
            scoreRationale: 'Strong discovery questions.',
            strengths: ['Rapport building'],
            weaknesses: ['Pricing pressure'],
            coachingTips: 'Keep doing X.',
            meddpicAnalysis: {
              metrics: { status: 'Covered', comment: 'Discussed ROI', evidence: 'transcript line' },
              economicBuyer: { status: 'Missing', comment: 'N/A', evidence: '' },
              decisionCriteria: { status: 'Missing', comment: 'N/A', evidence: '' },
              decisionProcess: { status: 'Missing', comment: 'N/A', evidence: '' },
              paperProcess: { status: 'Missing', comment: 'N/A', evidence: '' },
              implicatePain: { status: 'Covered', comment: 'N/A', evidence: '' },
              champion: { status: 'Missing', comment: 'N/A', evidence: '' },
              competition: { status: 'Missing', comment: 'N/A', evidence: '' },
            }
          }),
        }),
      },
    })),
    Modality: { AUDIO: 'AUDIO' },
    Type: {
      OBJECT: 'OBJECT',
      STRING: 'STRING',
      NUMBER: 'NUMBER',
      ARRAY: 'ARRAY'
    },
  };
});
