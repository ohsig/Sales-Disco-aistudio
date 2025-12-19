
import React, { useEffect, useState } from 'react';
import { FeedbackResult, Message, SimulationConfig, MEDDPICStatus } from '../types';
import { generateFeedback } from '../services/geminiService';

interface AnalysisViewProps {
  messages: Message[];
  config: SimulationConfig;
  onRestart: () => void;
}

const AnalysisView: React.FC<AnalysisViewProps> = ({ messages, config, onRestart }) => {
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMeddpic, setShowMeddpic] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFeedback = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateFeedback(config, messages);
      setFeedback(result);
    } catch (e) {
      setError("Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-hooks
  }, []);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <div className="w-16 h-16 border-4 border-white/5 border-t-blue-500 rounded-full animate-spin mb-6 shadow-[0_0_20px_rgba(59,130,246,0.2)]"></div>
        <h2 className="text-xl font-bold text-white tracking-tight">Processing Analysis</h2>
        <p className="text-gray-500 mt-2 text-sm uppercase tracking-widest font-bold">Evaluating discovery performance...</p>
      </div>
    );
  }

  if (error || !feedback) {
    return (
      <div className="p-10 text-center flex flex-col items-center">
        <p className="text-red-400 mb-6">{error || "Could not generate feedback."}</p>
        <button onClick={fetchFeedback} className="px-8 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-200 transition-all">Retry Analysis</button>
      </div>
    );
  }

  const flaggedMessages = messages.filter(m => m.flagged);

  return (
    <div className="h-full overflow-y-auto p-8 scrollbar-hide">
      <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
        
        {/* Header Glass Card */}
        <div className="glass p-10 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between border border-white/10 shadow-2xl relative overflow-hidden gap-6">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
          <div className="shrink-0">
            <h1 className="text-4xl font-black text-white tracking-tighter mb-2">SESSION ANALYSIS</h1>
            <p className="text-gray-400 font-medium">{config.icp.role} @ {config.icp.companyType}</p>
          </div>
          
          <div className="flex-1 glass-dark p-6 rounded-2xl border border-white/5">
            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2">Executive Summary</h4>
            <p className="text-gray-300 text-sm leading-relaxed italic">
              "{feedback.scoreRationale}"
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Strengths */}
          <div className="glass p-8 rounded-3xl border border-green-500/10">
            <h3 className="text-xs font-black text-green-400 mb-6 uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]"></div>
              Key Strengths
            </h3>
            <ul className="space-y-4">
              {feedback.strengths.map((s, i) => (
                <li key={i} className="flex gap-4 text-gray-300 text-sm leading-relaxed">
                  <span className="text-green-500">✔</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="glass p-8 rounded-3xl border border-red-500/10">
            <h3 className="text-xs font-black text-red-400 mb-6 uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.8)]"></div>
              Opportunities
            </h3>
            <ul className="space-y-4">
              {feedback.weaknesses.map((w, i) => (
                <li key={i} className="flex gap-4 text-gray-300 text-sm leading-relaxed">
                  <span className="text-red-500">!</span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Coaching Corner */}
        <div className="bg-indigo-600/10 p-10 rounded-3xl border border-indigo-500/20 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <svg className="w-32 h-32 text-white" fill="currentColor" viewBox="0 0 20 20"><path d="M10.394 2.08a1 1 0 00-.788 0l-7 3a1 1 0 000 1.84L5.25 8.051a.999.999 0 01.356-.257l4-1.714a1 1 0 11.788 1.838L7.667 9.088l1.94.831a1 1 0 00.787 0l7-3a1 1 0 000-1.838l-7-3zM3.31 9.397L5 10.12v4.102a8.969 8.969 0 00-1.05-.174 1 1 0 01-.89-.89 11.115 11.115 0 01.25-3.762zM9.3 16.573A9.026 9.026 0 007 14.935v-3.957l1.818.78a3 3 0 002.364 0l5.508-2.361a11.026 11.026 0 01.25 3.762 1 1 0 01-.89.89 8.968 8.968 0 00-5.35 2.524 1 1 0 01-1.4 0zM6 18a1 1 0 001-1v-2.065a8.935 8.935 0 00-2 .712V17a1 1 0 001 1z"></path></svg>
          </div>
          <h3 className="text-xs font-black text-indigo-400 mb-4 uppercase tracking-[0.3em]">COACH'S CORNER</h3>
          <p className="text-gray-200 text-lg leading-relaxed font-medium relative z-10 italic">
            "{feedback.coachingTips}"
          </p>
        </div>

        {/* MEDDPIC Qualification */}
        {feedback.meddpicAnalysis && (
          <div className="glass rounded-3xl border border-white/10 overflow-hidden shadow-2xl transition-all">
             <button onClick={() => setShowMeddpic(!showMeddpic)} className="w-full flex items-center justify-between p-8 hover:bg-white/5 transition-all text-left">
                 <div className="flex items-center gap-4">
                    <h3 className="text-lg font-black text-white uppercase tracking-tighter">MEDDPIC QUALIFICATION</h3>
                    <span className="text-[10px] bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded uppercase font-black">Detailed Analysis</span>
                 </div>
                 <svg className={`w-6 h-6 text-gray-500 transition-transform ${showMeddpic ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
             </button>
             
             {showMeddpic && (
                 <div className="px-8 pb-10 border-t border-white/5 bg-black/20">
                     <div className="grid grid-cols-1 gap-6 pt-8">
                         {Object.entries(feedback.meddpicAnalysis).map(([key, rawValue]) => {
                             const value = rawValue as MEDDPICStatus;
                             const s = value.status.toLowerCase();
                             const isPriority = key === 'implicatePain' || key === 'decisionCriteria';
                             
                             let statusStyle = 'text-gray-500 border-gray-500/20 bg-gray-500/5';
                             if (s === 'covered' || s.includes('high') || s.includes('yes')) {
                                statusStyle = 'text-green-400 border-green-400/20 bg-green-400/5';
                             } else if (s.includes('partial') || s.includes('medium')) {
                                statusStyle = 'text-blue-400 border-blue-400/20 bg-blue-400/5';
                             } else if (s.includes('not covered') || s.includes('missing')) {
                                statusStyle = 'text-gray-500 border-white/10 bg-white/5';
                             }

                             const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                             return (
                                 <div key={key} className={`p-6 glass border rounded-2xl flex flex-col md:flex-row gap-6 ${isPriority ? 'border-blue-500/30 bg-blue-500/5' : 'border-white/5'}`}>
                                     <div className="flex items-center gap-4 shrink-0 md:w-48">
                                         <div className={`w-10 h-10 shrink-0 flex items-center justify-center rounded-xl font-black text-lg ${isPriority ? 'bg-blue-600 text-white' : 'bg-blue-600/10 text-blue-400 border border-blue-600/20'}`}>
                                             {label[0]}
                                         </div>
                                         <div className="flex flex-col">
                                            <span className="font-bold text-gray-200 text-sm leading-tight">{label}</span>
                                            {isPriority && <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest mt-0.5">Priority Area</span>}
                                         </div>
                                     </div>
                                     
                                     <div className="flex-1 space-y-3">
                                         <div className="flex items-center gap-2">
                                             <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${statusStyle}`}>
                                                 {value.status}
                                             </span>
                                         </div>
                                         <p className="text-sm text-gray-400 leading-relaxed">{value.comment}</p>
                                         
                                         {value.evidence && value.evidence !== "N/A" && (
                                            <div className="bg-black/30 p-4 rounded-xl border border-white/5 mt-2">
                                                <h5 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"></path></svg>
                                                    Transcript Evidence
                                                </h5>
                                                <p className="text-xs text-blue-300/80 italic leading-relaxed">
                                                    "{value.evidence}"
                                                </p>
                                            </div>
                                         )}
                                     </div>
                                 </div>
                             );
                         })}
                     </div>
                 </div>
             )}
          </div>
        )}

        {/* Flagged Moments */}
        {flaggedMessages.length > 0 && (
            <div className="bg-orange-600/5 p-10 rounded-3xl border border-orange-500/20">
                <h3 className="text-xs font-black text-orange-400 mb-6 uppercase tracking-widest flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 21v-8a2 2 0 0 1 .5-1.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5 1.5-.5 1.5.5 1.5 1.5 0 0 1 .5 1.5v6c0 .5-.5 1-1 .5s-1 .5-1.5.5a2 2 0 0 0-1.5-.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5V5"></path></svg>
                    Flagged For Review
                </h3>
                <div className="space-y-4">
                    {flaggedMessages.map((m, i) => (
                        <div key={m.id} className="glass-dark p-5 rounded-2xl border border-orange-500/10">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[10px] font-black text-orange-400 uppercase tracking-widest">{config.icp.role}</span>
                                <span className="text-[10px] text-gray-600 uppercase font-bold">Session Segment {i+1}</span>
                            </div>
                            <p className="text-gray-300 text-sm italic">"{m.text}"</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

        <div className="flex justify-center pt-10 pb-20">
          <button onClick={onRestart} className="px-12 py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-2xl hover:bg-gray-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)]">
            Restart Training
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
