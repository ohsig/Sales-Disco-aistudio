import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../../App';

// Mock the Gemini service to avoid actual API calls
vi.mock('../../services/geminiService', () => ({
  createSimulationChat: vi.fn(),
  connectToLiveSession: vi.fn(),
  sendMessageToAgent: vi.fn(),
  generateFeedback: vi.fn(),
  decode: vi.fn(),
  encode: vi.fn(),
  decodeAudioData: vi.fn(),
  createBlob: vi.fn(),
}));

describe('App Component', () => {
  it('renders without crashing', () => {
    render(<App />);
    expect(document.body).toBeDefined();
  });

  it('displays the Immuta DiscoLab branding', () => {
    render(<App />);
    expect(screen.getByText('IMMUTA')).toBeInTheDocument();
    expect(screen.getByText('DiscoLab')).toBeInTheDocument();
  });

  it('starts in SETUP phase', () => {
    render(<App />);
    expect(screen.getByText('1. SETUP PHASE')).toBeInTheDocument();
  });

  it('renders the Configure Simulation header', () => {
    render(<App />);
    expect(screen.getByText('Configure Simulation')).toBeInTheDocument();
  });

  it('displays the setup form with ICP selection', () => {
    render(<App />);
    expect(screen.getByText(/Select ICP Profile/i)).toBeInTheDocument();
  });
});
