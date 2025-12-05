export enum AppMode {
  SETUP = 'SETUP',
  SIMULATION = 'SIMULATION',
  FEEDBACK = 'FEEDBACK',
}

export interface ICPConfig {
  role: string;
  companyType: string;
  industry: string;
  painPoints: string;
  tone: string; // e.g., "Skeptical", "Busy", "Curious"
}

export interface ProductConfig {
  name: string;
  description: string;
  valueProposition: string;
  gtmMessaging: string; // Go-to-market messaging details
}

export interface SimulationConfig {
  icp: ICPConfig;
  product: ProductConfig;
  transcripts: string; // Sample discovery call transcripts
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
}

export interface FeedbackResult {
  score: number;
  strengths: string[];
  weaknesses: string[];
  coachingTips: string;
}
