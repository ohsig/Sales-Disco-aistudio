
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
  detailedContext?: string; // High-fidelity profile content from MD files
  lexicon?: string[]; 
  objectionLibrary?: string[]; 
  successPath?: string; 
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

export interface MEDDPICCStatus {
  status: string;
  comment: string;
  evidence?: string;
}

export interface MEDDPICCAnalysis {
  metrics: MEDDPICCStatus;
  economicBuyer: MEDDPICCStatus;
  decisionCriteria: MEDDPICCStatus;
  decisionProcess: MEDDPICCStatus;
  paperProcess: MEDDPICCStatus;
  implicatePain: MEDDPICCStatus;
  champion: MEDDPICCStatus;
  competition: MEDDPICCStatus;
}

export interface FeedbackResult {
  score: number;
  meetingStatus: 'Committed' | 'Tentative' | 'No Commitment';
  scoreRationale: string;
  strengths: string[];
  weaknesses: string[];
  coachingTips: string;
  meddpicAnalysis?: MEDDPICCAnalysis;
}
