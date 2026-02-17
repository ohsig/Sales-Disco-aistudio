
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ChatInterface from '../components/ChatInterface';
import { SimulationConfig } from '../types';

const mockConfig: SimulationConfig = {
  icp: {
    name: 'Jane Doe',
    role: 'CTO',
    companyType: 'Tech Corp',
    industry: 'Software',
    painPoints: 'Slow deployments',
    tone: 'Professional',
    voice: 'Puck'
  },
  product: {
    name: 'Immuta',
    description: 'Data security',
    valueProposition: 'Secure data access',
    gtmMessaging: 'Governance at scale'
  },
  transcripts: ''
};

describe('ChatInterface Component', () => {
  it('renders mode selection on launch', () => {
    render(<ChatInterface config={mockConfig} onEndSession={vi.fn()} />);
    expect(screen.getByText(/Launch Session/i)).toBeInTheDocument();
    expect(screen.getByText(/Text-Based/i)).toBeInTheDocument();
    expect(screen.getByText(/Voice-Based/i)).toBeInTheDocument();
  });

  it('switches to text mode when selected', () => {
    render(<ChatInterface config={mockConfig} onEndSession={vi.fn()} />);
    const textButton = screen.getByText(/Text-Based/i);
    fireEvent.click(textButton);
    
    expect(screen.queryByText(/Launch Session/i)).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Type your response/i)).toBeInTheDocument();
  });

  it('shows audio verification when voice mode is selected', async () => {
    render(<ChatInterface config={mockConfig} onEndSession={vi.fn()} />);
    const voiceButton = screen.getByText(/Voice-Based/i);
    fireEvent.click(voiceButton);
    
    expect(await screen.findByText(/Audio Verification/i)).toBeInTheDocument();
  });
});
