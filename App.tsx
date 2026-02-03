
import React, { useState, useMemo } from 'react';
import SetupForm from './components/SetupForm';
import ChatInterface from './components/ChatInterface';
import AnalysisView from './components/AnalysisView';
import { AppMode, SimulationConfig, Message } from './types';
import { PRESET_ICPS } from './services/presets';

// Immuta Product Details
const PRODUCT_INFO = {
  name: "Immuta Provision and Governance platform",
  description: "Enterprise data security and access control platform for cloud data ecosystems.",
  valueProposition: "Immuta provides enterprise data security and access control that sits as a policy enforcement layer across your data platforms—Snowflake, Databricks, Starburst, and others.",
  gtmMessaging: "We enable the right users to gain access to the right data and once they have access, they only see what they are authorized to see, down to the row, column, or cell level."
};

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.SETUP);
  
  // Pick a random initial ICP from presets
  const initialConfig = useMemo(() => {
    const randomIndex = Math.floor(Math.random() * PRESET_ICPS.length);
    const selectedPreset = PRESET_ICPS[randomIndex];
    
    return {
      icp: {
        ...selectedPreset.config,
        accent: selectedPreset.config.accent || "Standard / Neutral"
      },
      product: PRODUCT_INFO,
      transcripts: ''
    } as SimulationConfig;
  }, []);

  const [config, setConfig] = useState<SimulationConfig>(initialConfig);
  const [sessionMessages, setSessionMessages] = useState<Message[]>([]);

  const startSimulation = (newConfig: SimulationConfig) => {
    // Ensure accent is never empty
    const sanitizedConfig = {
      ...newConfig,
      icp: {
        ...newConfig.icp,
        accent: newConfig.icp.accent || "Standard / Neutral"
      }
    };
    setConfig(sanitizedConfig);
    setMode(AppMode.SIMULATION);
  };

  const endSession = (messages: Message[]) => {
    setSessionMessages(messages);
    setMode(AppMode.FEEDBACK);
  };

  const restart = () => {
    setMode(AppMode.SETUP);
    setSessionMessages([]);
  };

  return (
    <div className="h-screen w-full flex flex-col">
      {/* Navigation Bar */}
      <nav className="bg-white/5 backdrop-blur-md border-b border-white/10 px-6 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
           {/* Immuta Logo */}
           <div className="relative">
             <div className="absolute inset-0 bg-white/20 blur-md rounded-sm"></div>
             <svg className="w-9 h-9 relative z-10" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="100" rx="4" fill="white"/>
                <rect x="38" y="22" width="24" height="56" fill="#0e101c"/>
             </svg>
           </div>
           <div>
            <span className="font-bold text-xl text-white tracking-tight block leading-none">IMMUTA</span>
            <span className="text-[10px] text-blue-400 font-bold tracking-[0.2em] uppercase mt-1">DiscoLab</span>
           </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-xs font-medium px-3 py-1 rounded-full bg-white/5 border border-white/10 text-blue-200">
            {mode === AppMode.SETUP && '1. SETUP PHASE'}
            {mode === AppMode.SIMULATION && '2. LIVE SIMULATION'}
            {mode === AppMode.FEEDBACK && '3. FEEDBACK & ANALYSIS'}
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {mode === AppMode.SETUP && (
          <div className="h-full overflow-y-auto py-10 px-4">
            <SetupForm initialConfig={config} onStartSimulation={startSimulation} />
          </div>
        )}

        {mode === AppMode.SIMULATION && (
          <ChatInterface config={config} onEndSession={endSession} />
        )}

        {mode === AppMode.FEEDBACK && (
          <AnalysisView messages={sessionMessages} config={config} onRestart={restart} />
        )}
      </main>
    </div>
  );
};

export default App;
