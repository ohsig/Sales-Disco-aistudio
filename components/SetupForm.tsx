import React, { useState, useRef, useEffect } from 'react';
import { SimulationConfig } from '../types';

interface SetupFormProps {
  initialConfig: SimulationConfig;
  onStartSimulation: (config: SimulationConfig) => void;
}

const SetupForm: React.FC<SetupFormProps> = ({ initialConfig, onStartSimulation }) => {
  const [config, setConfig] = useState<SimulationConfig>(initialConfig);
  const [activeTab, setActiveTab] = useState<'icp' | 'product' | 'context'>('icp');
  
  // Audio Test State
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [micVolume, setMicVolume] = useState(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number>(0);

  const handleICPChange = (field: keyof typeof config.icp, value: string) => {
    setConfig(prev => ({ ...prev, icp: { ...prev.icp, [field]: value } }));
  };

  const handleProductChange = (field: keyof typeof config.product, value: string) => {
    setConfig(prev => ({ ...prev, product: { ...prev.product, [field]: value } }));
  };

  const inputClass = "w-full p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 bg-blue-50 text-gray-900";

  // Audio Test Functions
  const stopAudioTest = () => {
    if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
    }
    setIsTestingAudio(false);
    setMicVolume(0);
  };

  const startAudioTest = async () => {
      try {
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
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for(let i = 0; i < bufferLength; i++) {
                  sum += dataArray[i];
              }
              const average = sum / bufferLength;
              setMicVolume(Math.min(100, average * 2)); // Scale for visibility
              animationFrameRef.current = requestAnimationFrame(updateVolume);
          };
          updateVolume();
          setIsTestingAudio(true);

          // Play a short test beep for speakers
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.frequency.value = 440;
          gain.gain.value = 0.1;
          osc.start();
          osc.stop(ctx.currentTime + 0.2);

      } catch (err) {
          console.error("Audio test failed", err);
          alert("Could not access microphone. Please check permissions.");
      }
  };

  useEffect(() => {
      return () => stopAudioTest();
  }, []);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Configure Your Roleplay</h1>
        <p className="text-gray-500">Define your prospect and product to start practicing.</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab('icp')}
          className={`flex-1 py-3 px-4 text-center font-medium text-sm focus:outline-none transition-colors ${
            activeTab === 'icp' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          1. Ideal Customer Profile (ICP)
        </button>
        <button
          onClick={() => setActiveTab('product')}
          className={`flex-1 py-3 px-4 text-center font-medium text-sm focus:outline-none transition-colors ${
            activeTab === 'product' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          2. Product & Messaging
        </button>
        <button
          onClick={() => setActiveTab('context')}
          className={`flex-1 py-3 px-4 text-center font-medium text-sm focus:outline-none transition-colors ${
            activeTab === 'context' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          3. Transcripts & Context
        </button>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {activeTab === 'icp' && (
          <div className="space-y-4 animate-fadeIn">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Role / Job Title</label>
                <input
                  type="text"
                  className={inputClass}
                  value={config.icp.role}
                  onChange={(e) => handleICPChange('role', e.target.value)}
                  placeholder="e.g. VP of Marketing"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Type</label>
                <input
                  type="text"
                  className={inputClass}
                  value={config.icp.companyType}
                  onChange={(e) => handleICPChange('companyType', e.target.value)}
                  placeholder="e.g. Series B SaaS"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
              <input
                type="text"
                className={inputClass}
                value={config.icp.industry}
                onChange={(e) => handleICPChange('industry', e.target.value)}
                placeholder="e.g. Fintech"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pain Points</label>
              <textarea
                className={inputClass}
                rows={3}
                value={config.icp.painPoints}
                onChange={(e) => handleICPChange('painPoints', e.target.value)}
                placeholder="What keeps them up at night?"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tone/Personality</label>
              <input
                type="text"
                className={inputClass}
                value={config.icp.tone}
                onChange={(e) => handleICPChange('tone', e.target.value)}
                placeholder="e.g. Skeptical, Busy, Direct"
              />
            </div>
            <div className="flex justify-end mt-4">
              <button
                onClick={() => setActiveTab('product')}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
              >
                Next: Product
              </button>
            </div>
          </div>
        )}

        {activeTab === 'product' && (
          <div className="space-y-4 animate-fadeIn">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
              <input
                type="text"
                className={inputClass}
                value={config.product.name}
                onChange={(e) => handleProductChange('name', e.target.value)}
                placeholder="e.g. Acme Analytics"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className={inputClass}
                rows={2}
                value={config.product.description}
                onChange={(e) => handleProductChange('description', e.target.value)}
                placeholder="Briefly describe what it does."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Value Proposition</label>
              <textarea
                className={inputClass}
                rows={2}
                value={config.product.valueProposition}
                onChange={(e) => handleProductChange('valueProposition', e.target.value)}
                placeholder="Why should they care?"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Go-To-Market Messaging</label>
              <textarea
                className={inputClass}
                rows={3}
                value={config.product.gtmMessaging}
                onChange={(e) => handleProductChange('gtmMessaging', e.target.value)}
                placeholder="Key messaging pillars, differentiation, pricing model..."
              />
            </div>
            <div className="flex justify-between mt-4">
              <button
                onClick={() => setActiveTab('icp')}
                className="text-gray-600 hover:text-gray-900"
              >
                Back
              </button>
              <button
                onClick={() => setActiveTab('context')}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
              >
                Next: Context
              </button>
            </div>
          </div>
        )}

        {activeTab === 'context' && (
          <div className="space-y-4 animate-fadeIn">
             {/* Audio Check Section */}
             <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-4">
                <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold text-gray-700">Audio System Check</h3>
                    {!isTestingAudio ? (
                         <button 
                            onClick={startAudioTest}
                            className="text-xs bg-gray-200 hover:bg-gray-300 text-gray-700 px-3 py-1 rounded"
                         >
                            Test Mic & Speakers
                         </button>
                    ) : (
                        <button 
                            onClick={stopAudioTest}
                            className="text-xs bg-red-100 hover:bg-red-200 text-red-700 px-3 py-1 rounded"
                         >
                            Stop Test
                         </button>
                    )}
                </div>
                <div className="text-xs text-gray-500 mb-2">
                    Click test to verify microphone input and play a test sound.
                </div>
                {/* Volume Meter */}
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div 
                        className="h-full bg-green-500 transition-all duration-75 ease-out"
                        style={{ width: `${micVolume}%` }}
                    ></div>
                </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sample Transcripts (Optional)</label>
              <p className="text-xs text-gray-500 mb-2">Paste real transcripts here. The AI will analyze the style, objections, and flow to mimic a real prospect better.</p>
              <textarea
                className={`${inputClass} font-mono text-xs`}
                rows={12}
                value={config.transcripts}
                onChange={(e) => setConfig(prev => ({ ...prev, transcripts: e.target.value }))}
                placeholder="Paste transcript content here..."
              />
            </div>
            <div className="flex justify-between mt-4 pt-4 border-t border-gray-200">
               <button
                onClick={() => setActiveTab('product')}
                className="text-gray-600 hover:text-gray-900"
              >
                Back
              </button>
              <button
                onClick={() => {
                    stopAudioTest();
                    onStartSimulation(config);
                }}
                className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-lg shadow-md hover:shadow-lg transform transition hover:-translate-y-0.5"
              >
                Start Simulation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SetupForm;