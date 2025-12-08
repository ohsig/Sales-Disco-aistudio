
import React, { useState } from 'react';
import SetupForm from './components/SetupForm';
import ChatInterface from './components/ChatInterface';
import AnalysisView from './components/AnalysisView';
import { AppMode, SimulationConfig, Message } from './types';

// Default Demo Data
const DEFAULT_CONFIG: SimulationConfig = {
  icp: {
    name: "Dr. Evelyn Reed",
    role: "VP of Data Architecture",
    companyType: "Fortune 100 Pharma",
    industry: "Pharma",
    painPoints: "Data too easily accessible or overprovisioned in some cases and other cases, too strict and slow to get access to valuable, sensitive data.",
    tone: "Direct, skeptical of new tools, technically savvy, well educated in data governance and security",
    voice: "Kore" // Female voice
  },
  product: {
    name: "Immuta Provision and Governance platform",
    description: "Enterprise data security and access control platform for cloud data ecosystems.",
    valueProposition: "Immuta provides enterprise data security and access control that sits as a policy enforcement layer across your data platforms—Snowflake, Databricks, Starburst, and others.",
    gtmMessaging: "We enable the right users to gain access to the right data and once they have access, they only see what they are authorized to see, down to the row, column, or cell level."
  },
  transcripts: `Prospect: "We're pretty happy with our current setup. Why should we switch?"
Rep: "Totally get that. Most teams I talk to are using [Competitor], but they find it slows down builds. Is that something you see?"
Prospect: "Yeah, actually. Builds take 40 minutes."
Rep: "Wow, 40 minutes. If we could cut that to 5, would that impact your sprint velocity?"`
};

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.SETUP);
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [sessionMessages, setSessionMessages] = useState<Message[]>([]);

  const startSimulation = (newConfig: SimulationConfig) => {
    setConfig(newConfig);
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
    <div className="h-screen w-full flex flex-col bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
           {/* Immuta Logo */}
           <svg className="w-8 h-8 rounded-sm" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="100" height="100" fill="black"/>
              <rect x="38" y="22" width="24" height="56" fill="white"/>
           </svg>
           <span className="font-bold text-xl text-gray-800 tracking-tight">Immuta DiscoLab</span>
        </div>
        <div className="text-sm text-gray-500">
           {mode === AppMode.SETUP && 'Setup Phase'}
           {mode === AppMode.SIMULATION && 'Live Simulation'}
           {mode === AppMode.FEEDBACK && 'Feedback & Analysis'}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative">
        {mode === AppMode.SETUP && (
          <div className="h-full overflow-y-auto py-10">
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
