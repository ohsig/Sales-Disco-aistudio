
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
  tone: string; // e.g., "Skeptical", "Busy", "Curious"
  voice: string; // 'Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'
  accent?: string; // e.g., "Indian", "British", "New York"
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
  flagged?: boolean;
}

export interface MEDDPICStatus {
  status: string;
  comment: string;
  evidence?: string; // Specific quote from the transcript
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
