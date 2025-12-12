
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

  // Filter for flagged messages
  const flaggedMessages = messages.filter(m => m.flagged);

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        const result = await generateFeedback(config, messages);
        setFeedback(result);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-gray-50">
        <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-6"></div>
        <h2 className="text-xl font-semibold text-gray-700">Analyzing your pitch...</h2>
        <p className="text-gray-500 mt-2">Our AI coach is reviewing the transcript against your ICP.</p>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-500">Failed to load feedback.</p>
        <button onClick={onRestart} className="mt-4 text-indigo-600 underline">Try Again</button>
      </div>
    );
  }

  return (
    <div className="h-full bg-gray-50 overflow-y-auto p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header Card */}
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Feedback</h1>
            <p className="text-gray-500 mt-1">Session with {config.icp.role} at {config.icp.companyType}</p>
          </div>
          <div className="flex flex-col items-center relative group cursor-help">
             <div className={`text-5xl font-bold ${
                 feedback.score >= 80 ? 'text-green-600' : 
                 feedback.score >= 60 ? 'text-yellow-500' : 'text-red-500'
             }`}>
               {feedback.score}
             </div>
             <div className="text-sm font-medium text-gray-400 uppercase tracking-wide mt-1">Score</div>
             
             {/* Score Tooltip */}
             <div className="absolute top-full mt-3 right-1/2 translate-x-1/2 w-64 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none z-10 text-center leading-relaxed">
                 <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-gray-900 rotate-45"></div>
                 {feedback.scoreRationale || "Score calculation based on objection handling, discovery depth, and closing strength."}
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Strengths */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-green-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
              Strengths
            </h3>
            <ul className="space-y-3">
              {feedback.strengths.map((s, i) => (
                <li key={i} className="flex gap-3 text-gray-600 text-sm">
                  <span className="text-green-500 font-bold">•</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-red-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              Areas for Improvement
            </h3>
            <ul className="space-y-3">
              {feedback.weaknesses.map((w, i) => (
                <li key={i} className="flex gap-3 text-gray-600 text-sm">
                  <span className="text-red-500 font-bold">•</span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Coaching Tips */}
        <div className="bg-indigo-50 rounded-2xl p-8 border border-indigo-100">
          <h3 className="text-lg font-bold text-indigo-900 mb-3">Coach's Corner</h3>
          <p className="text-indigo-800 leading-relaxed">
            {feedback.coachingTips}
          </p>
        </div>

        {/* MEDDPIC Scorecard (Collapsible) */}
        {feedback.meddpicAnalysis && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden transition-all duration-200">
             <button 
                onClick={() => setShowMeddpic(!showMeddpic)}
                className="w-full flex items-center justify-between p-6 hover:bg-gray-50 transition-colors text-left focus:outline-none"
             >
                 <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    MEDDPIC Qualification Scorecard
                 </h3>
                 <svg 
                    className={`w-5 h-5 text-gray-500 transform transition-transform duration-200 ${showMeddpic ? 'rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                 >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                 </svg>
             </button>
             
             {showMeddpic && (
                 <div className="px-6 pb-6 pt-0 animate-fadeIn border-t border-gray-100">
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-6">
                         {Object.entries(feedback.meddpicAnalysis).map(([key, rawValue]) => {
                             const value = rawValue as MEDDPICStatus;
                             const s = value.status.toLowerCase();
                             
                             let badgeColor = 'bg-gray-100 text-gray-800 border-gray-200'; // Default: Grey

                             // Check for negative statuses first to prevent matching 'covered' in 'not covered'
                             if (s.includes('not covered') || s.includes('missing') || s.includes('n/a') || s === 'no') {
                                badgeColor = 'bg-gray-100 text-gray-800 border-gray-200';
                             } else if (s.includes('medium') || s.includes('partial')) {
                                 badgeColor = 'bg-blue-100 text-blue-800 border-blue-200'; // Blue (Partial)
                             } else if (s.includes('high') || s.includes('strong') || s.includes('covered') || s.includes('yes') || s.includes('good') || s.includes('identified')) {
                                 badgeColor = 'bg-green-100 text-green-800 border-green-200'; // Green (Covered)
                             }
                             
                             const letterColor = 'bg-blue-100 text-black border-blue-200'; // Letters: Black on Light Blue
                             
                             // Format key (e.g., economicBuyer -> Economic Buyer)
                             const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
                             const letter = label.charAt(0); // M, E, D, etc.

                             return (
                                 <div key={key} className="flex gap-3 p-3 border border-gray-100 rounded-lg">
                                     <div className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-xl shrink-0 ${letterColor}`}>
                                         {letter}
                                     </div>
                                     <div>
                                         <div className="flex items-center gap-2 mb-1">
                                             <span className="font-semibold text-gray-900">{label}</span>
                                             <span className={`text-xs px-2 py-0.5 rounded-full border ${badgeColor}`}>
                                                 {value.status}
                                             </span>
                                         </div>
                                         <p className="text-sm text-gray-600 leading-tight">{value.comment}</p>
                                     </div>
                                 </div>
                             );
                         })}
                     </div>
                 </div>
             )}
          </div>
        )}

        {/* Flagged Moments Section */}
        {flaggedMessages.length > 0 && (
            <div className="bg-orange-50 rounded-2xl p-8 border border-orange-100 shadow-sm">
                <h3 className="text-lg font-bold text-orange-900 mb-4 flex items-center gap-2">
                    <svg className="w-5 h-5 text-orange-600" fill="currentColor" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 22v-7"></path>
                    </svg>
                    Flagged Moments for Review
                </h3>
                <p className="text-sm text-orange-800 mb-4">You flagged these responses during the session to review later.</p>
                <div className="space-y-4">
                    {flaggedMessages.map((m, i) => (
                        <div key={m.id} className="bg-white p-4 rounded-xl border border-orange-200 shadow-sm">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-xs font-bold uppercase text-orange-600 tracking-wider">{config.icp.role} said:</span>
                                <span className="text-xs text-gray-400">Time: {new Date(m.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-gray-800 leading-relaxed italic">"{m.text}"</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* Transcript Review Accordion (Simplified) */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
           <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
             <h3 className="font-semibold text-gray-700">Transcript History</h3>
           </div>
           <div className="max-h-60 overflow-y-auto p-4 bg-gray-50 text-sm text-gray-600 space-y-2">
             {messages.filter(m => m.role !== 'system').map(m => (
               <div key={m.id}>
                 <span className={`font-bold ${m.role === 'user' ? 'text-indigo-600' : 'text-gray-800'}`}>
                   {m.role === 'user' ? 'You' : config.icp.role}:
                 </span> {m.text}
               </div>
             ))}
           </div>
        </div>

        <div className="flex justify-center pt-6 pb-12">
          <button 
            onClick={onRestart}
            className="px-8 py-3 bg-gray-900 text-white font-semibold rounded-lg hover:bg-black transition-colors shadow-lg"
          >
            Start New Session
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalysisView;
