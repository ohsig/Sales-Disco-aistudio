
import React, { useState, useEffect, useRef } from 'react';
import { Message, SimulationConfig } from '../types';
import { createSimulationChat, sendMessageToAgent, connectToLiveSession, createBlob, decodeAudioData, decode } from '../services/geminiService';
import { Chat, LiveServerMessage } from '@google/genai';

interface ChatInterfaceProps {
  config: SimulationConfig;
  onEndSession: (messages: Message[]) => void;
}

type VoiceStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

const ChatInterface: React.FC<ChatInterfaceProps> = ({ config, onEndSession }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const messagesRef = useRef<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showModeSelect, setShowModeSelect] = useState(true);
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [userMicLevel, setUserMicLevel] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micRafRef = useRef<number>(0);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const liveInputRef = useRef('');
  const liveOutputRef = useRef('');

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    if (!isVoiceMode && !chatSession) {
        const session = createSimulationChat(config);
        setChatSession(session);
    }
  }, [isVoiceMode, chatSession, config]);

  useEffect(() => { return () => disconnectVoice(); }, []);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, liveInputTranscript, liveOutputTranscript]);

  const toggleFlag = (id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, flagged: !m.flagged } : m));
  };

  const startVoiceSession = async () => {
    setIsVoiceMode(true);
    setVoiceStatus('connecting');
    setConnectionError(null);
    try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        disconnectVoice();

        inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
        outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
        
        await outputAudioContextRef.current.resume();
        await inputAudioContextRef.current.resume();
        
        const inputCtx = inputAudioContextRef.current;
        const outputCtx = outputAudioContextRef.current;
        
        sessionPromiseRef.current = connectToLiveSession(config, {
            onopen: async () => {
                setVoiceStatus('connected');
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    const source = inputCtx.createMediaStreamSource(stream);
                    
                    // Setup visualiser
                    const analyser = inputCtx.createAnalyser();
                    analyser.fftSize = 256;
                    source.connect(analyser);
                    analyserRef.current = analyser;

                    const bufferLength = analyser.frequencyBinCount;
                    const dataArray = new Uint8Array(bufferLength);
                    
                    const updateMicLevel = () => {
                        if (!analyserRef.current) return;
                        analyserRef.current.getByteFrequencyData(dataArray);
                        let sum = 0;
                        for(let i = 0; i < bufferLength; i++) sum += dataArray[i];
                        const level = Math.min(100, (sum / bufferLength) * 2.5);
                        setUserMicLevel(level);
                        setIsUserSpeaking(level > 10);
                        micRafRef.current = requestAnimationFrame(updateMicLevel);
                    };
                    updateMicLevel();

                    // Setup PCM processing
                    const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (e) => {
                        if (!inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed') return;
                        const inputData = e.inputBuffer.getChannelData(0);
                        const pcmBlob = createBlob(inputData);
                        sessionPromiseRef.current?.then((session) => {
                            if (session) session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputCtx.destination);
                } catch (e) {
                    setConnectionError("Microphone access denied.");
                    setVoiceStatus('error');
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
                    sourcesRef.current.forEach(source => {
                      try { source.stop(); } catch(e) {}
                    });
                    sourcesRef.current.clear();
                    setIsAgentSpeaking(false);
                    nextStartTimeRef.current = 0;
                }
            },
            onclose: () => setVoiceStatus('disconnected'),
            onerror: () => setVoiceStatus('error')
        });
    } catch (err) { 
        console.error("Voice start failed", err);
        disconnectVoice(); 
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
      analyserRef.current = null;

      if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => {
          try { session?.close(); } catch(e) {}
        }).catch(() => {});
        sessionPromiseRef.current = null;
      }

      if (inputAudioContextRef.current) {
        if (inputAudioContextRef.current.state !== 'closed') {
          inputAudioContextRef.current.close().catch(() => {});
        }
        inputAudioContextRef.current = null;
      }

      if (outputAudioContextRef.current) {
        if (outputAudioContextRef.current.state !== 'closed') {
          outputAudioContextRef.current.close().catch(() => {});
        }
        outputAudioContextRef.current = null;
      }

      sourcesRef.current.forEach(source => {
        try { source.stop(); } catch(e) {}
      });
      sourcesRef.current.clear();

      setIsVoiceMode(false); 
      setVoiceStatus('disconnected');
      setIsUserSpeaking(false); 
      setIsAgentSpeaking(false);
      setUserMicLevel(0);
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
      {showModeSelect && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0e101c]/80 backdrop-blur-md animate-fadeIn">
            <div className="glass p-10 rounded-3xl shadow-2xl max-w-xl w-full text-center">
                <h2 className="text-3xl font-black text-white mb-3 tracking-tighter uppercase">Launch Session</h2>
                <p className="text-gray-400 mb-10">Select your preferred training modality</p>
                <div className="grid grid-cols-2 gap-6">
                    <button onClick={() => { setShowModeSelect(false); }} className="flex flex-col items-center justify-center p-8 rounded-2xl border border-white/10 hover:border-blue-500/50 hover:bg-white/5 transition-all group">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                        </div>
                        <h3 className="font-bold text-white text-lg mb-2">Text-Based</h3>
                        <p className="text-sm text-gray-500">Practice via chat</p>
                    </button>
                    <button onClick={() => { setShowModeSelect(false); startVoiceSession(); }} className="flex flex-col items-center justify-center p-8 rounded-2xl border border-blue-500/20 bg-blue-500/10 hover:border-blue-500/50 hover:bg-blue-500/20 transition-all group">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                            <svg className="w-8 h-8 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        </div>
                        <h3 className="font-bold text-white text-lg mb-2">Voice-First</h3>
                        <p className="text-sm text-blue-200/50">Real-time simulation</p>
                    </button>
                </div>
            </div>
        </div>
      )}

      <div className="bg-white/5 backdrop-blur-lg border-b border-white/10 px-6 py-5 flex justify-between items-center z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg flex items-center justify-center shrink-0 border border-white/20">
            <span className="text-white font-black text-xl">{(config.icp.name || "P")[0]}</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white leading-tight tracking-tight">{config.icp.name}</h2>
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded uppercase font-black">Prospect</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-xs text-gray-300 font-bold">{config.icp.role}</p>
              <span className="text-gray-600">•</span>
              <p className="text-xs text-gray-400 font-medium">{config.icp.companyType}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
            {isVoiceMode && (
                <div className="flex items-center gap-3 px-4 py-1.5 rounded-full border border-white/10 bg-white/5">
                    <div className={`w-2 h-2 rounded-full ${voiceStatus === 'connected' ? (isUserSpeaking ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,1)]' : 'bg-green-500 animate-pulse') : 'bg-yellow-500'}`}></div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                        {isUserSpeaking ? 'Listening' : isAgentSpeaking ? 'Speaking' : 'Active'}
                    </span>
                </div>
            )}
            <button onClick={handleEndSession} className="px-5 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full hover:bg-red-500/20 text-[11px] font-black uppercase tracking-widest transition-all">
                End Session
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
             <div className={`flex items-start gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'glass-dark text-gray-200 rounded-tl-none border border-white/10'}`}>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                </div>
                {msg.role === 'model' && (
                    <button onClick={() => toggleFlag(msg.id)} className={`p-2 rounded-full hover:bg-white/5 transition-all ${msg.flagged ? 'text-orange-400 bg-orange-400/10 border border-orange-400/20' : 'text-gray-600'}`}>
                        <svg className="w-4 h-4" fill={msg.flagged ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 21v-8a2 2 0 0 1 .5-1.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5 1.5-.5 1.5.5 1.5 1.5 0 0 1 .5 1.5v6c0 .5-.5 1-1 .5s-1 .5-1.5.5a2 2 0 0 0-1.5-.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5V5" /></svg>
                    </button>
                )}
            </div>
          </div>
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

      <div className="p-6 relative z-10">
        <div className="max-w-5xl mx-auto glass rounded-2xl p-4 flex flex-col gap-2 border border-white/10 shadow-2xl">
            {isVoiceMode ? (
                <div className="flex flex-col gap-3 py-2">
                    <div className="flex items-center justify-center gap-8 text-gray-400">
                        <div className="flex flex-col items-center gap-1.5">
                           <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${isUserSpeaking ? 'bg-blue-500 scale-125 shadow-[0_0_15px_rgba(59,130,246,0.8)]' : 'bg-gray-700'}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isUserSpeaking ? 'text-blue-400' : 'text-gray-600'}`}>You</span>
                        </div>
                        <span className="text-[11px] font-black uppercase tracking-widest text-white/40 bg-white/5 px-4 py-1 rounded-full border border-white/5">
                            {isUserSpeaking ? "Streaming Mic..." : isAgentSpeaking ? "AI Speaking..." : "Session Active"}
                        </span>
                        <div className="flex flex-col items-center gap-1.5">
                           <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${isAgentSpeaking ? 'bg-indigo-500 scale-125 shadow-[0_0_15px_rgba(99,102,241,0.8)]' : 'bg-gray-700'}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isAgentSpeaking ? 'text-indigo-400' : 'text-gray-600'}`}>Agent</span>
                        </div>
                    </div>
                    
                    {/* Visual Mic Level Indicator - Restored and Enhanced */}
                    <div className="px-6 mt-2">
                        <div className="flex items-center gap-3">
                           <svg className="w-3 h-3 text-gray-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
                           <div className="h-1.5 flex-1 bg-white/5 rounded-full overflow-hidden flex items-center border border-white/5">
                               <div 
                                   className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-75 shadow-[0_0_15px_rgba(59,130,246,0.6)]" 
                                   style={{ width: `${userMicLevel}%` }}
                               ></div>
                           </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex gap-4 p-1">
                    <textarea value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())} placeholder="Enter your talk track response..." className="flex-1 bg-transparent resize-none p-2 outline-none text-white text-sm placeholder-white/20 min-h-[44px]" rows={1} />
                    <button onClick={handleSend} disabled={isLoading || !inputText.trim()} className={`px-10 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all ${isLoading || !inputText.trim() ? 'bg-white/5 text-gray-600 cursor-not-allowed' : 'bg-white text-gray-900 hover:bg-blue-50 active:scale-95 shadow-lg'}`}>Send</button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
