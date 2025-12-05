import React, { useState } from 'react';
import SetupForm from './components/SetupForm';
import ChatInterface from './components/ChatInterface';
import AnalysisView from './components/AnalysisView';
import { AppMode, SimulationConfig, Message } from './types';

// Default Demo Data
const DEFAULT_CONFIG: SimulationConfig = {
  icp: {
    role: "VP of Engineering",
    companyType: "Mid-Market Fintech",
    industry: "Financial Services",
    painPoints: "Slow release cycles, security compliance issues, developer burnout",
    tone: "Direct, skeptical of new tools, technically savvy"
  },
  product: {
    name: "Immuta Provision and Fine-grained access control platform",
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
           <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
             AI
           </div>
           <span className="font-bold text-xl text-gray-800 tracking-tight">SalesSim</span>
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