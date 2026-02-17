
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { FeedbackResult, Message, SimulationConfig, MEDDPICCStatus } from '../types';
import { generateFeedback } from '../services/geminiService';

interface AnalysisViewProps {
  messages: Message[];
  config: SimulationConfig;
  onRestart: () => void;
}

const SALES_QUOTES = [
  { text: "Practice is just as valuable as a sale. The sale will make you a living; the practice will make you a fortune.", author: "Jim Rohn" },
  { text: "Sales is not about selling anymore, but about building trust and educating.", author: "Siva Devaki" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "Success is the ability to go from failure to failure without losing your enthusiasm.", author: "Winston Churchill" }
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
      }, 5000);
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
      setError(e.message || "Evaluation error occurred.");
    } finally {
      setLoading(false);
    }
  }, [config, messages]);

  useEffect(() => { fetchFeedback(); }, [fetchFeedback, retryAttempt]);

  const currentQuote = useMemo(() => SALES_QUOTES[quoteIndex], [quoteIndex]);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 bg-[#0e101c]">
        <div className="max-w-2xl w-full text-center space-y-12 animate-fadeIn">
            <div className="relative flex justify-center">
                <div className="w-24 h-24 border-8 border-white/5 border-t-blue-500 rounded-full animate-spin shadow-[0_0_30px_rgba(59,130,246,0.3)]"></div>
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight uppercase">AI Coach Reviewing Session</h2>
            <div className="glass p-8 rounded-3xl border border-white/5 min-h-[160px] flex flex-col justify-center">
                <p className="text-xl font-medium text-gray-200 leading-relaxed italic mb-4">"{currentQuote.text}"</p>
                <p className="text-blue-400 font-bold uppercase tracking-widest text-xs">— {currentQuote.author}</p>
            </div>
        </div>
      </div>
    );
  }

  if (error || !feedback) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Analysis Failed</h2>
        <button onClick={() => setRetryAttempt(prev => prev + 1)} className="px-8 py-3 bg-blue-600 text-white font-black rounded-xl">RE-RUN ANALYSIS</button>
      </div>
    );
  }

  const getStatusStyle = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('committed') || s.includes('covered') || s.includes('high')) return 'text-green-400 border-green-400/20 bg-green-400/5';
    if (s.includes('tentative') || s.includes('partial') || s.includes('medium')) return 'text-yellow-400 border-yellow-400/20 bg-yellow-400/5';
    return 'text-red-400 border-red-400/20 bg-red-400/5';
  };

  return (
    <div className="h-full overflow-y-auto p-8 scrollbar-hide">
      <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
        
        {/* Summary Card */}
        <div className="glass p-10 rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-600"></div>
          <div className="flex flex-col md:flex-row gap-8 items-center">
            <div className="text-center md:text-left">
                <h1 className="text-4xl font-black text-white tracking-tighter uppercase mb-2">Session Result</h1>
                <div className={`inline-block px-4 py-1.5 rounded-full border text-xs font-black uppercase tracking-widest ${getStatusStyle(feedback.meetingStatus)}`}>
                    Outcome: {feedback.meetingStatus}
                </div>
            </div>
            <div className="flex-1 glass-dark p-6 rounded-2xl border border-white/5">
                <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2">AE Rationale</h4>
                <p className="text-gray-300 text-sm leading-relaxed italic">"{feedback.scoreRationale}"</p>
            </div>
          </div>
        </div>

        {/* Strengths / Weaknesses */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="glass p-8 rounded-3xl border border-green-500/10">
            <h3 className="text-xs font-black text-green-400 mb-6 uppercase tracking-widest">Wins & Positives</h3>
            <ul className="space-y-4">
              {feedback.strengths.map((s, i) => <li key={i} className="flex gap-4 text-gray-300 text-sm"><span className="text-green-500">✔</span>{s}</li>)}
            </ul>
          </div>
          <div className="glass p-8 rounded-3xl border border-red-500/10">
            <h3 className="text-xs font-black text-red-400 mb-6 uppercase tracking-widest">Gaps & Misses</h3>
            <ul className="space-y-4">
              {feedback.weaknesses.map((w, i) => <li key={i} className="flex gap-4 text-gray-300 text-sm"><span className="text-red-500">✘</span>{w}</li>)}
            </ul>
          </div>
        </div>

        {/* MEDDPICC Scorecard */}
        {feedback.meddpicAnalysis && (
          <div className="glass rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
             <button onClick={() => setShowMeddpic(!showMeddpic)} className="w-full flex items-center justify-between p-8 hover:bg-white/5 transition-all text-left">
                 <h3 className="text-lg font-black text-white uppercase tracking-tighter">MEDDPICC Qualification Scorecard</h3>
                 <svg className={`w-6 h-6 text-gray-500 transition-transform ${showMeddpic ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
             </button>
             
             {showMeddpic && (
                 <div className="px-8 pb-10 border-t border-white/5 bg-black/20 space-y-6 pt-8">
                    {Object.entries(feedback.meddpicAnalysis).map(([key, value]: [string, MEDDPICCStatus]) => {
                        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                        return (
                            <div key={key} className="p-6 glass border border-white/5 rounded-2xl flex flex-col md:flex-row gap-6">
                                <div className="md:w-48 shrink-0">
                                    <div className="text-blue-400 font-black text-sm mb-1 uppercase">{label}</div>
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${getStatusStyle(value.status)}`}>{value.status}</span>
                                </div>
                                <div className="flex-1 space-y-3">
                                    <p className="text-sm text-gray-300 leading-relaxed">{value.comment}</p>
                                    {value.evidence && (
                                        <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                            <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest block mb-1">Transcript Evidence</span>
                                            <p className="text-xs text-blue-300 italic">"{value.evidence}"</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                 </div>
             )}
          </div>
        )}

        <div className="flex justify-center pt-6 pb-12 gap-4">
            <button onClick={() => setRetryAttempt(p => p+1)} className="px-8 py-3 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all">REFRESH ANALYSIS</button>
            <button onClick={onRestart} className="px-8 py-3 bg-white text-gray-900 font-bold rounded-xl hover:bg-gray-100 transition-all shadow-xl">RESTART TRAINING</button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
