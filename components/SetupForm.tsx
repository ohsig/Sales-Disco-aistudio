
import React, { useState, useRef, useEffect } from 'react';
import { SimulationConfig } from '../types';
import { PRESET_ICPS } from '../services/presets';

interface SetupFormProps {
  initialConfig: SimulationConfig;
  onStartSimulation: (config: SimulationConfig) => void;
}

interface SavedProfile {
  name: string;
  date: string;
  config: SimulationConfig;
}

const STORAGE_KEY = 'IMMUTA_DISCOLAB_PROFILES';

const ACCENT_OPTIONS = [
  "Standard / Neutral",
  "Indian",
  "British (RP)",
  "American (New York)",
  "American (Southern)",
  "American (Texas)",
  "Australian",
  "French Canadian",
  "German",
  "Spanish"
];

const SetupForm: React.FC<SetupFormProps> = ({ initialConfig, onStartSimulation }) => {
  const [config, setConfig] = useState<SimulationConfig>(initialConfig);
  const [activeTab, setActiveTab] = useState<'icp' | 'product' | 'context'>('icp');
  
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number>(0);

  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [isSaveMode, setIsSaveMode] = useState(false);
  const [profileName, setProfileName] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setSavedProfiles(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved profiles", e);
      }
    }
  }, []);

  const handleSaveProfile = () => {
    if (!profileName.trim()) return;
    const newProfile: SavedProfile = {
      name: profileName,
      date: new Date().toLocaleDateString(),
      config: config
    };
    
    const existingIndex = savedProfiles.findIndex(p => p.name === profileName);
    let updatedProfiles;
    
    if (existingIndex >= 0) {
        if (!window.confirm(`Profile "${profileName}" already exists. Overwrite?`)) return;
        updatedProfiles = [...savedProfiles];
        updatedProfiles[existingIndex] = newProfile;
    } else {
        updatedProfiles = [...savedProfiles, newProfile];
    }

    setSavedProfiles(updatedProfiles);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedProfiles));
    setProfileName('');
    setIsSaveMode(false);
  };

  const handleLoadProfile = (index: number) => {
    if (index >= 0 && index < savedProfiles.length) {
       setConfig(savedProfiles[index].config);
       setActiveTab('icp');
    }
  };

  const handlePresetLoad = (index: number) => {
      if (index >= 0 && index < PRESET_ICPS.length) {
          setConfig(prev => ({
              ...prev,
              icp: { ...prev.icp, ...PRESET_ICPS[index].config }
          }));
      }
  };

  const handleICPChange = (field: keyof typeof config.icp, value: string) => {
    setConfig(prev => ({ ...prev, icp: { ...prev.icp, [field]: value } }));
  };

  const handleProductChange = (field: keyof typeof config.product, value: string) => {
    setConfig(prev => ({ ...prev, product: { ...prev.product, [field]: value } }));
  };

  const inputClass = "w-full p-2.5 bg-white/5 border border-white/10 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-white placeholder-white/20 transition-all hover:bg-white/10";

  const stopAudioTest = () => {
    if (audioContextRef.current) {
        if (audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close().catch(() => {});
        }
        audioContextRef.current = null;
    }
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = 0;
    }
    setIsTestingAudio(false);
    setMicVolume(0);
  };

  const startAudioTest = async () => {
      try {
          stopAudioTest(); // Ensure previous context is cleared
          const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
          audioContextRef.current = ctx;
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          const updateVolume = () => {
              if (!audioContextRef.current || audioContextRef.current.state === 'closed') return;
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for(let i = 0; i < bufferLength; i++) sum += dataArray[i];
              setMicVolume(Math.min(100, (sum / bufferLength) * 2));
              animationFrameRef.current = requestAnimationFrame(updateVolume);
          };
          updateVolume();
          setIsTestingAudio(true);
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 440;
          gain.gain.value = 0.05;
          osc.start();
          osc.stop(ctx.currentTime + 0.1);
      } catch (err) {
          console.error("Audio test failed", err);
          alert("Microphone access denied or audio system unavailable.");
      }
  };

  useEffect(() => { return () => stopAudioTest(); }, []);

  return (
    <div className="max-w-4xl mx-auto p-8 glass rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
      {/* Decorative background element */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none"></div>

      <div className="mb-8 text-center relative z-10 max-w-2xl mx-auto">
        <h1 className="text-3xl font-black text-white mb-4 uppercase tracking-tight">Configure Simulation</h1>
        <p className="text-gray-400 text-lg leading-relaxed">
          Immuta DiscoLab is an AI-powered discovery environment designed to help you with your talk track and qualification of opportunities.
          <span className="block mt-3 text-blue-400">
            <span className="font-bold underline">Your goal:</span> Uncover their specific business pain, validate platforms and secure a commitment for a follow-up meeting, ideally bringing additional stakeholders.
          </span>
        </p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 p-1 bg-white/5 rounded-xl mb-8 relative z-10">
        {['icp', 'product', 'context'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`flex-1 py-2.5 px-4 text-center font-semibold text-sm rounded-lg transition-all focus:outline-none ${
              activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab === 'icp' ? '1. PROSPECT' : tab === 'product' ? '2. PRODUCT' : '3. CONTEXT'}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="min-h-[440px] relative z-10">
        {activeTab === 'icp' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-blue-900/20 p-4 rounded-xl border border-blue-500/20">
                <div className="flex items-center gap-3">
                    <label className="text-sm font-bold text-blue-300 whitespace-nowrap uppercase tracking-wider">ICP Profile:</label>
                    <select 
                        className="flex-1 bg-gray-900 border border-white/10 rounded-lg text-white p-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                        onChange={(e) => handlePresetLoad(Number(e.target.value))}
                        value=""
                    >
                        <option value="" disabled className="bg-gray-900">Select an ICP profile...</option>
                        {PRESET_ICPS.map((preset, index) => (
                            <option key={index} value={index} className="bg-gray-900">
                                {preset.config.name} - {preset.config.role} - {preset.config.companyType}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Name</label>
                <input type="text" className={inputClass} value={config.icp.name} onChange={(e) => handleICPChange('name', e.target.value)} placeholder="David Martinez" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Voice</label>
                <select className={inputClass} value={config.icp.voice} onChange={(e) => handleICPChange('voice', e.target.value)}>
                    <option value="Puck" className="bg-gray-900 text-white">Puck (Male)</option>
                    <option value="Charon" className="bg-gray-900 text-white">Charon (Deep)</option>
                    <option value="Kore" className="bg-gray-900 text-white">Kore (Female)</option>
                    <option value="Zephyr" className="bg-gray-900 text-white">Zephyr (Bright)</option>
                    <option value="Fenrir" className="bg-gray-900 text-white">Fenrir (Strong)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Role / Title</label>
                <input type="text" className={inputClass} value={config.icp.role} onChange={(e) => handleICPChange('role', e.target.value)} placeholder="VP of Engineering" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Accent / Dialect</label>
                <select 
                    className={inputClass} 
                    value={config.icp.accent || 'Standard / Neutral'} 
                    onChange={(e) => handleICPChange('accent', e.target.value)}
                >
                    {ACCENT_OPTIONS.map(opt => (
                        <option key={opt} value={opt} className="bg-gray-900 text-white">{opt}</option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Company Type</label>
              <input type="text" className={inputClass} value={config.icp.companyType} onChange={(e) => handleICPChange('companyType', e.target.value)} placeholder="Fortune 500 Bank" />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Pain Points</label>
              <textarea className={inputClass} rows={4} value={config.icp.painPoints} onChange={(e) => handleICPChange('painPoints', e.target.value)} placeholder="Access delays, group sprawl..." />
            </div>

            <div className="flex justify-end pt-4">
              <button onClick={() => setActiveTab('product')} className="px-8 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                Continue
              </button>
            </div>
          </div>
        )}

        {activeTab === 'product' && (
          <div className="space-y-5 animate-fadeIn">
            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Product Name</label>
              <input type="text" className={inputClass} value={config.product.name} onChange={(e) => handleProductChange('name', e.target.value)} placeholder="Immuta Platform" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Value Proposition</label>
              <textarea className={inputClass} rows={3} value={config.product.valueProposition} onChange={(e) => handleProductChange('valueProposition', e.target.value)} placeholder="Briefly summarize why this matters..." />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">GTM Messaging & Context</label>
              <textarea className={inputClass} rows={4} value={config.product.gtmMessaging} onChange={(e) => handleProductChange('gtmMessaging', e.target.value)} placeholder="Detailed messaging pillars..." />
            </div>
            <div className="flex justify-between pt-6">
              <button onClick={() => setActiveTab('icp')} className="text-gray-400 font-bold hover:text-white transition-colors px-4">Back</button>
              <button onClick={() => setActiveTab('context')} className="px-8 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-all">Next</button>
            </div>
          </div>
        )}

        {activeTab === 'context' && (
          <div className="space-y-6 animate-fadeIn">
             <div className="bg-white/5 p-5 rounded-xl border border-white/5">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-white flex items-center gap-2">
                        <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 20 20"><path d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z"></path></svg>
                        Audio System Check
                    </h3>
                    <button onClick={isTestingAudio ? stopAudioTest : startAudioTest} className={`text-xs px-4 py-1.5 rounded-lg font-bold transition-all ${isTestingAudio ? 'bg-red-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                        {isTestingAudio ? 'STOP TEST' : 'START TEST'}
                    </button>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5 mb-2">
                    <div className="h-full bg-blue-500 transition-all duration-75 shadow-[0_0_10px_rgba(59,130,246,0.5)]" style={{ width: `${micVolume}%` }}></div>
                </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-widest">Sample Transcripts (Persona style guide)</label>
              <textarea className={`${inputClass} font-mono text-sm h-64`} value={config.transcripts} onChange={(e) => setConfig(prev => ({ ...prev, transcripts: e.target.value }))} placeholder="Paste real conversation logs here..." />
            </div>
            
            <div className="flex justify-between items-center pt-8 border-t border-white/10">
               <button onClick={() => setActiveTab('product')} className="text-gray-400 font-bold hover:text-white transition-colors px-4">Back</button>
              <button onClick={() => { stopAudioTest(); onStartSimulation(config); }} className="px-12 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black uppercase tracking-widest rounded-xl shadow-2xl hover:scale-[1.02] active:scale-[0.98] transition-all">
                Launch Simulation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SetupForm;
