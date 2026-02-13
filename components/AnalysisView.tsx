import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { FeedbackResult, Message, SimulationConfig, MEDDPICStatus } from '../types';
import { generateFeedback } from '../services/geminiService';

interface AnalysisViewProps {
  messages: Message[];
  config: SimulationConfig;
  onRestart: () => void;
}

const SALES_QUOTES = [
  { text: "Don't find customers for your products, find products for your customers.", author: "Seth Godin" },
  { text: "Your most unhappy customers are your greatest source of learning.", author: "Bill Gates" },
  { text: "Sales is not about selling anymore, but about building trust and educating.", author: "Siva Devaki" },
  { text: "Practice is just as valuable as a sale. The sale will make you a living; the practice will make you a fortune.", author: "Jim Rohn" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "Success is the ability to go from failure to failure without losing your enthusiasm.", author: "Winston Churchill" },
  { text: "You don't close a sale; you open a relationship if you want to build a long-term, successful enterprise.", author: "Patricia Fripp" },
  { text: "Expect the best. Prepare for the worst. Capitalize on what comes.", author: "Zig Ziglar" },
  { text: "High-level of sales success is only possible when you believe in your product.", author: "Brian Tracy" },
  { text: "Every sale has five basic obstacles: no need, no money, no hurry, no desire, no trust.", author: "Zig Ziglar" },
  { text: "Customer service shouldn't just be a department, it should be the entire company.", author: "Tony Hsieh" },
  { text: "The customer doesn't care how much you know until they know how much you care.", author: "Damon Richards" },
  { text: "We don't want to push our ideas on to customers, we simply want to make what they want.", author: "Laura Ashley" },
  { text: "If you work just for money, you'll never make it, but if you love what you're doing and you always put the customer first, success will be yours.", author: "Ray Kroc" }
];

const AnalysisView: React.FC<AnalysisViewProps> = ({ messages, config, onRestart }) => {
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMeddpic, setShowMeddpic] = useState(false);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setQuoteIndex((prev) => (prev + 1) % SALES_QUOTES.length);
      }, 7000); // Increased from 4000 to 7000 for better readability
      return () => clearInterval(interval);
    }
  }, [loading]);

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateFeedback(config, messages);
      setFeedback(result);
    } catch (e: any) {
      console.error("Analysis Error:", e);
      setError(e.message || "The AI model encountered an issue during evaluation.");
    } finally {
      setLoading(false);
    }
  }, [config, messages]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback, retryAttempt]);

  const handleRerun = () => {
    setRetryAttempt(prev => prev + 1);
  };

  const currentQuote = useMemo(() => SALES_QUOTES[quoteIndex], [quoteIndex]);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 bg-[#0e101c]">
        <div className="max-w-2xl w-full text-center space-y-12">
            <div className="relative flex justify-center">
                <div className="w-24 h-24 border-8 border-white/5 border-t-blue-500 rounded-full animate-spin shadow-[0_0_30px_rgba(59,130,246,0.3)]"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-8 h-8 text-blue-400 animate-pulse" fill="currentColor" viewBox="0 0 20 20"><path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM4 8a2 2 0 11-4 0 2 2 0 014 0zM10 12a4 4 0 014 4 1 1 0 11-2 0 2 2 0 00-4 0 1 1 0 11-2 0 4 4 0 014-4z"></path></svg>
                </div>
            </div>
            <div className="space-y-4">
                <h2 className="text-2xl font-black text-white tracking-tight uppercase">AI Coach Reviewing Session</h2>
                <div className="flex flex-col items-center gap-2">
                    <p className="text-blue-400 text-xs font-black uppercase tracking-[0.2em]">Evaluating Conversion & Discovery...</p>
                    <p className="text-gray-500 text-xs italic">Determining if the next meeting was secured...</p>
                </div>
            </div>
            <div className="glass p-8 rounded-3xl border border-white/5 animate-fadeIn min-h-[160px] flex flex-col justify-center">
                <p className="text-xl font-medium text-gray-200 leading-relaxed italic mb-4">
                  "{currentQuote.text}"
                </p>
                <p className="text-blue-400 font-bold uppercase tracking-widest text-xs">— {currentQuote.author}</p>
            </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 max-w-2xl mx-auto text-center">
        <div className="w-20 h-20 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
        </div>
        <h2 className="text-2xl font-bold text-white mb-4">Evaluation Interrupted</h2>
        <div className="flex gap-4">
            <button onClick={handleRerun} className="px-8 py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 transition-all shadow-xl active:scale-95">
                RE-RUN ANALYSIS
            </button>
        </div>
      </div>
    );
  }

  if (!feedback) return null;

  const flaggedMessages = messages.filter(m => m.flagged);

  const getStatusBadge = (status: string) => {
    switch(status) {
        case 'Committed': return 'bg-green-500/20 text-green-400 border-green-500/30';
        case 'Tentative': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
        default: return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
  };

  return (
    <div className="h-full overflow-y-auto p-8 scrollbar-hide">
      <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
        
        {/* Conversion Header */}
        <div className="glass p-10 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between border border-white/10 shadow-2xl relative overflow-hidden gap-6">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
          <div className="shrink-0">
            <div className="flex items-center gap-4 mb-3">
                <h1 className="text-4xl font-black text-white tracking-tighter uppercase">Session Result</h1>
                <div className={`px-4 py-1.5 rounded-full border text-xs font-black uppercase tracking-widest ${getStatusBadge(feedback.meetingStatus)}`}>
                    Next Meeting: {feedback.meetingStatus}
                </div>
            </div>
            <p className="text-gray-400 font-medium">Pitch to {config.icp.name} • {config.icp.role}</p>
          </div>
          
          <div className="flex-1 glass-dark p-6 rounded-2xl border border-white/5">
            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2">Conversion Analysis</h4>
            <p className="text-gray-300 text-sm leading-relaxed italic">
              "{feedback.scoreRationale}"
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass p-8 rounded-3xl border border-green-500/10">
            <h3 className="text-xs font-black text-green-400 mb-6 uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.8)]"></div>
              Wins & Discovery Successes
            </h3>
            <ul className="space-y-4">
              {feedback.strengths.map((s, i) => (
                <li key={i} className="flex gap-4 text-gray-300 text-sm leading-relaxed">
                  <span className="text-green-500 font-bold">✔</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div className="glass p-8 rounded-3xl border border-blue-500/10">
            <h3 className="text-xs font-black text-blue-400 mb-6 uppercase tracking-widest flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
              Meeting Conversion Gaps
            </h3>
            <ul className="space-y-4">
              {feedback.weaknesses.map((w, i) => (
                <li key={i} className="flex gap-4 text-gray-300 text-sm leading-relaxed">
                  <span className="text-blue-500 font-bold">→</span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-indigo-600/10 p-10 rounded-3xl border border-indigo-500/20 relative overflow-hidden group">
          <h3 className="text-xs font-black text-indigo-400 mb-4 uppercase tracking-[0.3em]">Audible-Ready Strategy</h3>
          <p className="text-gray-200 text-lg leading-relaxed font-medium relative z-10 italic">
            "{feedback.coachingTips}"
          </p>
        </div>

        {/* MEDDPICC Qualification */}
        {feedback.meddpicAnalysis && (
          <div className="glass rounded-3xl border border-white/10 overflow-hidden shadow-2xl transition-all">
             <button onClick={() => setShowMeddpic(!showMeddpic)} className="w-full flex items-center justify-between p-8 hover:bg-white/5 transition-all text-left">
                 <div className="flex items-center gap-4">
                    <h3 className="text-lg font-black text-white uppercase tracking-tighter">MEDDPICC Scorecard</h3>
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
                                            {isPriority && <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest mt-0.5">Focus Area</span>}
                                         </div>
                                     </div>
                                     
                                     <div className="flex-1 space-y-3">
                                         <div className="flex items-center gap-2">
                                             <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${statusStyle}`}>
                                                 {value.status}
                                             </span>
                                         </div>
                                         <p className="text-sm text-gray-400 leading-relaxed">{value.comment}</p>
                                         
                                         {value.evidence && value.evidence !== "N/A" && value.evidence !== "N/A - Opportunity for next call." && (
                                            <div className="bg-black/30 p-4 rounded-xl border border-white/5 mt-2">
                                                <h5 className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z"></path></svg>
                                                    Analysis Context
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

        <div className="flex justify-center pt-10 pb-20 gap-4">
          <button onClick={handleRerun} className="px-8 py-4 bg-white/5 text-white font-black uppercase tracking-widest rounded-2xl border border-white/10 hover:bg-white/10 transition-all">
            Refresh Analysis
          </button>
          <button onClick={onRestart} className="px-12 py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-2xl hover:bg-gray-200 transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)]">
            Restart Training
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;