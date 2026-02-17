
import React, { useState, useEffect, useRef } from 'react';
import { Message, SimulationConfig } from '../types';
import { createSimulationChat, sendMessageToAgent, connectToLiveSession, createBlob, decodeAudioData, decode, summarizeConversation } from '../services/geminiService';
import { formatRemainingTime, WARNING_TIME, RECONNECT_TIME } from '../services/sessionManager';
import { Chat, LiveServerMessage } from '@google/genai';

interface ChatInterfaceProps {
  config: SimulationConfig;
  onEndSession: (messages: Message[]) => void;
}

type VoiceStatus = 'disconnected' | 'connecting' | 'connected' | 'error' | 'paused' | 'refreshing';

const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
};

const ChatInterface: React.FC<ChatInterfaceProps> = ({ config, onEndSession }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesRef = useRef<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showModeSelect, setShowModeSelect] = useState(true);
  const [showAudioCheck, setShowAudioCheck] = useState(false);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('disconnected');
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [userMicLevel, setUserMicLevel] = useState(0);
  const [sessionTime, setSessionTime] = useState(0);
  const [toast, setToast] = useState<{message: string, type: 'info' | 'success' | 'error'} | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micRafRef = useRef<number>(0);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const timerIntervalRef = useRef<number | null>(null);

  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const liveInputRef = useRef('');
  const liveOutputRef = useRef('');

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    if (!isVoiceMode && !chatSession && !showModeSelect && !showAudioCheck) {
        const session = createSimulationChat(config);
        setChatSession(session);
    }
  }, [isVoiceMode, chatSession, config, showModeSelect, showAudioCheck]);

  // Handle session auto-refresh at 2:50
  useEffect(() => {
    // FIX: Removed redundant check voiceStatus !== 'refreshing' as it's unreachable if voiceStatus is already 'connected'
    if (isVoiceMode && voiceStatus === 'connected' && sessionTime >= RECONNECT_TIME) {
        handleAutoRefresh();
    }
  }, [sessionTime, isVoiceMode, voiceStatus]);

  useEffect(() => {
    if (voiceStatus === 'connected' && isVoiceMode) {
        timerIntervalRef.current = window.setInterval(() => {
            setSessionTime(prev => prev + 1);
        }, 1000);
    } else {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    }
    return () => { if (timerIntervalRef.current) clearInterval(timerIntervalRef.current); };
  }, [voiceStatus, isVoiceMode]);

  useEffect(() => {
    if (voiceStatus === 'connected' && isVoiceMode) {
        const welcomeMsg: Message = {
            id: `sys-${Date.now()}`,
            role: 'system',
            text: `${config.icp.name} has joined the call. You may begin speaking.`,
            timestamp: Date.now()
        };
        setMessages(prev => {
            if (prev.some(m => m.role === 'system' && m.text.includes('joined the call'))) return prev;
            return [...prev, welcomeMsg];
        });
    }
  }, [voiceStatus, isVoiceMode, config.icp.name]);

  useEffect(() => { return () => disconnectVoice(); }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, liveInputTranscript, liveOutputTranscript, voiceStatus]);

  const cleanupAudioNodes = () => {
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.onaudioprocess = null;
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
  };

  const initAudioForCheck = async () => {
      setShowModeSelect(false);
      setShowAudioCheck(true);
      try {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          const tempCtx = new AudioContextClass({ sampleRate: 16000 });
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const source = tempCtx.createMediaStreamSource(stream);
          const analyser = tempCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          
          inputAudioContextRef.current = tempCtx;
          analyserRef.current = analyser;
          mediaStreamSourceRef.current = source;

          const bufferLength = analyser.frequencyBinCount;
          const dataArray = new Uint8Array(bufferLength);
          
          const updateMicLevel = () => {
              if (!analyserRef.current) return;
              analyserRef.current.getByteFrequencyData(dataArray);
              let sum = 0;
              for(let i = 0; i < bufferLength; i++) sum += dataArray[i];
              const level = Math.min(100, (sum / bufferLength) * 2.5);
              setUserMicLevel(level);
              micRafRef.current = requestAnimationFrame(updateMicLevel);
          };
          updateMicLevel();
      } catch (e) {
          console.error("Mic check failed", e);
          setShowAudioCheck(false);
          setShowModeSelect(true);
      }
  };

  const handleAutoRefresh = async () => {
    setVoiceStatus('refreshing');
    setToast({ message: "Optimizing voice connection...", type: 'info' });
    
    // Capture current transcript for context
    const currentMsgs = [...messagesRef.current];
    if (liveInputRef.current) currentMsgs.push({ id: 'tmp-in', role: 'user', text: liveInputRef.current, timestamp: Date.now() });
    if (liveOutputRef.current) currentMsgs.push({ id: 'tmp-out', role: 'model', text: liveOutputRef.current, timestamp: Date.now() });
    
    try {
        const summary = await summarizeConversation(currentMsgs);
        
        // Disconnect but don't reset overall state fully
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => { try { session?.close(); } catch(e) {} });
        }
        cleanupAudioNodes();
        commitTranscripts();
        
        // Restart session with summary
        await startVoiceSession(summary, true);
        setToast({ message: "Voice session refreshed", type: 'success' });
    } catch (e) {
        console.error("Auto-refresh failed", e);
        setVoiceStatus('connected'); // Try to stay connected if refresh failed
        setToast({ message: "Network refresh failed. Proceeding with caution.", type: 'error' });
    }
  };

  const startVoiceSession = async (historySummary?: string, isRefresh = false) => {
    cleanupAudioNodes();
    setIsVoiceMode(true);
    setShowAudioCheck(false);
    if (!isRefresh) setVoiceStatus('connecting');
    
    // Reset timer on fresh session (or refresh)
    setSessionTime(0);

    try {
        let inputCtx = inputAudioContextRef.current;
        if (!inputCtx || inputCtx.state === 'closed') {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            inputCtx = new AudioContextClass({ sampleRate: 16000 });
            inputAudioContextRef.current = inputCtx;
        }
        
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
        const outputCtx = outputAudioContextRef.current;

        await outputCtx.resume();
        await inputCtx.resume();
        
        sessionPromiseRef.current = connectToLiveSession(config, {
            onopen: async () => {
                setVoiceStatus('connected');
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    const source = inputCtx!.createMediaStreamSource(stream);
                    mediaStreamSourceRef.current = source;
                    
                    if (!analyserRef.current) {
                        const analyser = inputCtx!.createAnalyser();
                        analyser.fftSize = 256;
                        analyserRef.current = analyser;
                    }
                    source.connect(analyserRef.current!);

                    const scriptProcessor = inputCtx!.createScriptProcessor(4096, 1, 1);
                    scriptProcessorRef.current = scriptProcessor;
                    scriptProcessor.onaudioprocess = (e) => {
                        const inputData = e.inputBuffer.getChannelData(0);
                        const pcmBlob = createBlob(inputData);
                        
                        let sum = 0;
                        for(let i=0; i<inputData.length; i++) sum += Math.abs(inputData[i]);
                        setIsUserSpeaking(sum/inputData.length > 0.01);

                        sessionPromiseRef.current?.then((session) => {
                            if (session) session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputCtx!.destination);
                } catch (e) {
                    setVoiceStatus('error');
                    setToast({ message: "Microphone access lost.", type: 'error' });
                }
            },
            onmessage: async (msg: LiveServerMessage) => {
                const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                if (base64Audio && outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
                    const outputCtx = outputAudioContextRef.current;
                    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                    const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                    const source = outputCtx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(outputCtx.destination);
                    source.onended = () => {
                        sourcesRef.current.delete(source);
                        if (sourcesRef.current.size === 0) setIsAgentSpeaking(false);
                    };
                    source.start(nextStartTimeRef.current);
                    setIsAgentSpeaking(true);
                    nextStartTimeRef.current += audioBuffer.duration;
                    sourcesRef.current.add(source);
                }
                if (msg.serverContent?.inputTranscription) {
                    liveInputRef.current += msg.serverContent.inputTranscription.text;
                    setLiveInputTranscript(liveInputRef.current);
                }
                if (msg.serverContent?.outputTranscription) {
                    liveOutputRef.current += msg.serverContent.outputTranscription.text;
                    setLiveOutputTranscript(liveOutputRef.current);
                }
                if (msg.serverContent?.turnComplete) commitTranscripts();
                if (msg.serverContent?.interrupted) {
                    sourcesRef.current.forEach(source => { try { source.stop(); } catch(e) {} });
                    sourcesRef.current.clear();
                    setIsAgentSpeaking(false);
                    nextStartTimeRef.current = 0;
                }
            },
            onclose: () => {
                if (voiceStatus !== 'refreshing') {
                    setVoiceStatus('paused');
                    cleanupAudioNodes();
                    commitTranscripts();
                }
            },
            onerror: () => {
                if (voiceStatus !== 'refreshing') {
                    setVoiceStatus('error');
                    cleanupAudioNodes();
                }
            }
        }, historySummary);
    } catch (err) { 
        console.error("Voice start failed", err);
        disconnectVoice(); 
        setIsVoiceMode(false);
        setToast({ message: "Could not establish voice connection. Falling back to text.", type: 'error' });
    }
  };

  const commitTranscripts = () => {
      const newMsgs: Message[] = [];
      if (liveInputRef.current.trim()) newMsgs.push({ id: `v-in-${Date.now()}`, role: 'user', text: liveInputRef.current, timestamp: Date.now() });
      if (liveOutputRef.current.trim()) newMsgs.push({ id: `v-out-${Date.now()+1}`, role: 'model', text: liveOutputRef.current, timestamp: Date.now() + 1 });
      if (newMsgs.length > 0) {
          setMessages(prev => [...prev, ...newMsgs]);
          liveInputRef.current = ''; liveOutputRef.current = '';
          setLiveInputTranscript(''); setLiveOutputTranscript('');
      }
  };

  const disconnectVoice = () => {
      if (micRafRef.current) cancelAnimationFrame(micRafRef.current);
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      cleanupAudioNodes();

      if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => { try { session?.close(); } catch(e) {} });
        sessionPromiseRef.current = null;
      }

      const closeCtx = (ref: React.RefObject<AudioContext | null>) => {
        if (ref.current && ref.current.state !== 'closed') {
            ref.current.close().catch(() => {});
        }
        (ref as any).current = null;
      };
      closeCtx(inputAudioContextRef);
      closeCtx(outputAudioContextRef);

      sourcesRef.current.forEach(source => { try { source.stop(); } catch(e) {} });
      sourcesRef.current.clear();

      setIsVoiceMode(false); 
      setVoiceStatus('disconnected');
      setIsUserSpeaking(false); 
      setIsAgentSpeaking(false);
      setUserMicLevel(0);
      setSessionTime(0);
      nextStartTimeRef.current = 0;
  };

  const handleSend = async () => {
    if (!inputText.trim() || !chatSession || isLoading) return;
    const userMsg: Message = { id: Date.now().toString(), role: 'user', text: inputText, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    try {
      const aiResponseText = await sendMessageToAgent(chatSession, userMsg.text);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: aiResponseText, timestamp: Date.now() + 1 }]);
    } catch (error) { console.error(error); } finally { setIsLoading(false); }
  };

  const handleEndSession = () => {
    const finalMessages = [...messagesRef.current];
    if (liveInputRef.current.trim()) finalMessages.push({ id: 'final-in', role: 'user', text: liveInputRef.current, timestamp: Date.now() });
    if (liveOutputRef.current.trim()) finalMessages.push({ id: 'final-out', role: 'model', text: liveOutputRef.current, timestamp: Date.now() + 1 });
    if(isVoiceMode) disconnectVoice();
    onEndSession(finalMessages);
  };

  return (
    <div className="flex flex-col h-full relative">
      {/* Toast Notifications */}
      {toast && (
        <div className={`fixed top-24 left-1/2 -translate-x-1/2 z-[60] px-6 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl animate-bounce-in flex items-center gap-3 ${
            toast.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
            toast.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' :
            'bg-blue-500/10 border-blue-500/20 text-blue-400'
        }`}>
            <div className={`w-2 h-2 rounded-full animate-pulse ${
                toast.type === 'success' ? 'bg-green-400' :
                toast.type === 'error' ? 'bg-red-400' : 'bg-blue-400'
            }`}></div>
            <span className="text-xs font-black uppercase tracking-widest">{toast.message}</span>
        </div>
      )}

      {/* Simulation Overlay States */}
      {showModeSelect && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0e101c]/80 backdrop-blur-md">
            <div className="glass p-10 rounded-3xl shadow-2xl max-w-xl w-full text-center">
                <h2 className="text-3xl font-black text-white mb-3 tracking-tighter uppercase">Launch Session</h2>
                <p className="text-gray-400 mb-10">Select your preferred training modality</p>
                <div className="grid grid-cols-2 gap-6">
                    <button onClick={() => setShowModeSelect(false)} className="flex flex-col items-center justify-center p-8 rounded-2xl border border-white/10 hover:border-blue-500/50 hover:bg-white/5 transition-all group">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                        </div>
                        <h3 className="font-bold text-white text-lg mb-2">Text-Based</h3>
                        <p className="text-sm text-gray-500">Practice via chat</p>
                    </button>
                    <button onClick={initAudioForCheck} className="flex flex-col items-center justify-center p-8 rounded-2xl border border-blue-500/20 bg-blue-500/10 hover:border-blue-500/50 hover:bg-blue-500/20 transition-all group">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                            <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        </div>
                        <h3 className="font-bold text-white text-lg mb-2">Voice-Based</h3>
                        <p className="text-sm text-blue-200/50">Real-time simulation</p>
                    </button>
                </div>
            </div>
        </div>
      )}

      {showAudioCheck && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0e101c]/95 backdrop-blur-xl">
            <div className="glass p-12 rounded-3xl shadow-2xl max-md w-full text-center space-y-8">
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight">Audio Verification</h2>
                    <p className="text-gray-400 text-sm">Please ensure your microphone is picking up sound.</p>
                </div>
                
                <div className="bg-black/30 p-8 rounded-2xl border border-white/5 space-y-6">
                    <div className="flex justify-center">
                        <div className={`w-16 h-16 ${userMicLevel > 5 ? 'bg-blue-500' : 'bg-blue-500/20'} rounded-full flex items-center justify-center transition-colors duration-200`}>
                            <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
                        </div>
                    </div>
                    
                    <div className="space-y-2 text-left">
                        <div className="h-4 w-full bg-white/5 rounded-lg overflow-hidden border border-white/10 p-0.5">
                            <div className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-md transition-all duration-75" style={{ width: `${userMicLevel}%` }}></div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                    <button onClick={() => startVoiceSession()} className="w-full py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-xl shadow-xl hover:bg-gray-100 transition-all">Start Voice Simulation</button>
                    <button onClick={() => { setShowAudioCheck(false); setShowModeSelect(true); disconnectVoice(); }} className="w-full py-3 bg-white/5 text-gray-400 font-bold uppercase tracking-widest text-xs rounded-xl hover:text-white transition-all">Cancel</button>
                </div>
            </div>
        </div>
      )}

      {voiceStatus === 'paused' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
              <div className="glass p-10 rounded-3xl shadow-2xl max-w-sm w-full text-center space-y-6">
                  <div className="w-16 h-16 mx-auto bg-yellow-500/20 rounded-full flex items-center justify-center text-yellow-500">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <div className="space-y-2">
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">Call Time-Out</h3>
                      <p className="text-gray-400 text-sm">The session preview has ended. You can resume to pick up exactly where you left off.</p>
                  </div>
                  <button onClick={() => startVoiceSession()} className="w-full py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-xl shadow-xl hover:bg-gray-100 transition-all">Resume Session</button>
                  <button onClick={handleEndSession} className="w-full py-2 text-red-400 font-bold uppercase tracking-widest text-[10px] hover:text-red-300 transition-all">End and Analyze</button>
              </div>
          </div>
      )}

      {/* Header */}
      <div className="bg-white/5 backdrop-blur-lg border-b border-white/10 px-6 py-5 flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg flex items-center justify-center shrink-0 border border-white/20">
            <span className="text-white font-black text-xl">{(config.icp.name || "P")[0]}</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white leading-tight tracking-tight">{config.icp.name}</h2>
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded uppercase font-black">Prospect</span>
            </div>
            <p className="text-xs text-gray-400 font-medium">{config.icp.role} • {config.icp.companyType}</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
            {isVoiceMode && (
                <div className={`flex items-center gap-3 px-4 py-1.5 rounded-full border transition-all ${sessionTime >= WARNING_TIME ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-white/5 border-white/10'}`}>
                    <div className={`w-2 h-2 rounded-full ${voiceStatus === 'refreshing' ? 'bg-blue-400 animate-spin' : voiceStatus === 'connected' ? (isAgentSpeaking ? 'bg-indigo-500 animate-pulse' : isUserSpeaking ? 'bg-blue-400' : 'bg-green-500') : 'bg-gray-500'}`}></div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                        {voiceStatus === 'refreshing' ? 'Refreshing' : voiceStatus === 'connected' ? (isAgentSpeaking ? 'Agent Speaking' : isUserSpeaking ? 'Listening' : 'Connected') : voiceStatus}
                    </span>
                    <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                        <span className={`text-[10px] font-mono ${sessionTime >= WARNING_TIME ? 'text-yellow-400 animate-pulse' : 'text-white/40'}`}>
                            {sessionTime >= WARNING_TIME ? `Refresh in ${formatRemainingTime(sessionTime)}` : formatTime(sessionTime)}
                        </span>
                    </div>
                </div>
            )}
            <button onClick={handleEndSession} className="px-5 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full hover:bg-red-500/20 text-[11px] font-black uppercase tracking-widest transition-all">End Session</button>
        </div>
      </div>

      {/* Message Feed */}
      <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide">
        {messages.map((msg) => (
          msg.role === 'system' ? (
            <div key={msg.id} className="flex justify-center animate-fadeIn py-4">
                <div className="bg-blue-500/10 border border-blue-500/20 px-6 py-2 rounded-full flex items-center gap-3">
                    <span className="text-[10px] font-black text-blue-300 uppercase tracking-[0.2em]">{msg.text}</span>
                </div>
            </div>
          ) : (
            <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
                <div className={`flex items-start gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div className={`rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'glass-dark text-gray-200 rounded-tl-none border border-white/10'}`}>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                    </div>
                </div>
            </div>
          )
        ))}
        {liveInputTranscript && (
            <div className="flex justify-end opacity-50"><div className="max-w-[70%] rounded-2xl px-5 py-3 glass text-white text-sm italic">{liveInputTranscript}</div></div>
        )}
        {liveOutputTranscript && (
            <div className="flex justify-start opacity-50"><div className="max-w-[70%] rounded-2xl px-5 py-3 glass-dark text-gray-400 text-sm italic">{liveOutputTranscript}</div></div>
        )}
        {isLoading && (
          <div className="flex justify-start"><div className="glass-dark border border-white/10 rounded-full px-5 py-3 flex gap-1.5 items-center"><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></div><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }}></div><div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '400ms' }}></div></div></div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-6 relative z-10 shrink-0">
        <div className="max-w-5xl mx-auto glass rounded-2xl p-4 flex flex-col gap-2 border border-white/10 shadow-2xl">
            {isVoiceMode ? (
                <div className="flex flex-col gap-4 py-2">
                    <div className="flex items-center justify-center gap-12 text-gray-400">
                        <div className="flex flex-col items-center gap-2">
                           <div className={`w-4 h-4 rounded-full transition-all duration-300 ${isUserSpeaking ? 'bg-blue-500 scale-150 shadow-[0_0_20px_rgba(59,130,246,1)]' : 'bg-gray-700'}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-widest ${isUserSpeaking ? 'text-blue-400' : 'text-gray-600'}`}>You</span>
                        </div>
                        <div className="h-0.5 w-24 bg-white/5 relative overflow-hidden">
                           {(isUserSpeaking || isAgentSpeaking) && <div className="absolute inset-0 bg-blue-500/50 animate-pulse"></div>}
                        </div>
                        <div className="flex flex-col items-center gap-2">
                           <div className={`w-4 h-4 rounded-full transition-all duration-300 ${isAgentSpeaking ? 'bg-indigo-500 scale-150 shadow-[0_0_20px_rgba(99,102,241,1)]' : 'bg-gray-700'}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-widest ${isAgentSpeaking ? 'text-indigo-400' : 'text-gray-600'}`}>Agent</span>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex gap-4 p-1">
                    <textarea value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())} placeholder="Type your response..." className="flex-1 bg-transparent resize-none p-2 outline-none text-white text-sm placeholder-white/20 min-h-[44px]" rows={1} />
                    <button onClick={handleSend} disabled={isLoading || !inputText.trim()} className={`px-10 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${isLoading || !inputText.trim() ? 'bg-white/5 text-gray-600' : 'bg-white text-gray-900 hover:bg-blue-50 active:scale-95'}`}>Send</button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
