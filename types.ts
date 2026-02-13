
export enum AppMode {
  SETUP = 'SETUP',
  SIMULATION = 'SIMULATION',
  FEEDBACK = 'FEEDBACK',
}

export interface ICPConfig {
  name: string;
  role: string;
  companyType: string;
  industry: string;
  painPoints: string;
  tone: string; 
  voice: string; 
  accent?: string;
  // New fields for Distilled Knowledge
  lexicon?: string[]; // Actual words/phrases used in Zoom transcripts
  objectionLibrary?: string[]; // Real-world pushbacks encountered
  successPath?: string; // How they typically agree to a next step
}

export interface ProductConfig {
  name: string;
  description: string;
  valueProposition: string;
  gtmMessaging: string;
}

export interface SimulationConfig {
  icp: ICPConfig;
  product: ProductConfig;
  transcripts: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
  flagged?: boolean;
}

export interface MEDDPICStatus {
  status: string;
  comment: string;
  evidence?: string;
}

export interface MEDDPICAnalysis {
  metrics: MEDDPICStatus;
  economicBuyer: MEDDPICStatus;
  decisionCriteria: MEDDPICStatus;
  decisionProcess: MEDDPICStatus;
  paperProcess: MEDDPICStatus;
  implicatePain: MEDDPICStatus;
  champion: MEDDPICStatus;
  competition: MEDDPICStatus;
}

export interface FeedbackResult {
  score: number;
  meetingStatus: 'Committed' | 'Tentative' | 'No Commitment';
  scoreRationale: string;
  strengths: string[];
  weaknesses: string[];
  coachingTips: string;
  meddpicAnalysis?: MEDDPICAnalysis;
}
