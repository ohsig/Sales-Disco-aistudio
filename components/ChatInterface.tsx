
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, SimulationConfig } from '../types';
import { createSimulationChat, sendMessageToAgent, connectToLiveSession, createBlob, decodeAudioData, decode, summarizeConversation } from '../services/geminiService';
import { Chat, LiveServerMessage } from '@google/genai';
import { SessionTimer, SessionState, SESSION_LIMIT, WARNING_TIME, formatRemainingTime } from '../services/sessionManager';

interface ChatInterfaceProps {
  config: SimulationConfig;
  onEndSession: (messages: Message[]) => void;
}

type VoiceStatus = 'disconnected' | 'connecting' | 'connected' | 'error' | 'paused' | 'reconnecting';

interface SessionNotification {
  type: 'warning' | 'refreshed' | 'error';
  message: string;
  visible: boolean;
}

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
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  const [userMicLevel, setUserMicLevel] = useState(0);
  const [sessionTime, setSessionTime] = useState(0);
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [notification, setNotification] = useState<SessionNotification | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micRafRef = useRef<number>(0);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const sessionTimerRef = useRef<SessionTimer | null>(null);
  const isReconnectingRef = useRef<boolean>(false);

  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const liveInputRef = useRef('');
  const liveOutputRef = useRef('');

  const showNotification = useCallback((type: SessionNotification['type'], message: string, duration = 4000) => {
    setNotification({ type, message, visible: true });
    setTimeout(() => setNotification(prev => prev ? { ...prev, visible: false } : null), duration);
  }, []);

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => {
    if (!isVoiceMode && !chatSession && !showModeSelect && !showAudioCheck) {
        const session = createSimulationChat(config);
        setChatSession(session);
    }
  }, [isVoiceMode, chatSession, config, showModeSelect, showAudioCheck]);

  // Seamless reconnection function
  const performSeamlessReconnect = useCallback(async () => {
    if (isReconnectingRef.current) return;
    isReconnectingRef.current = true;
    
    setVoiceStatus('reconnecting');
    
    // Commit any pending transcripts before reconnecting
    commitTranscripts();
    
    // Close current session gracefully
    if (sessionPromiseRef.current) {
      try {
        const session = await sessionPromiseRef.current;
        session?.close();
      } catch (e) { /* ignore */ }
      sessionPromiseRef.current = null;
    }

    // Stop current audio sources
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
    setIsAgentSpeaking(false);
    nextStartTimeRef.current = 0;

    // Generate summary for context preservation
    const summary = await summarizeConversation(messagesRef.current, config);
    
    // Reset session timer for new session
    if (sessionTimerRef.current) {
      sessionTimerRef.current.reset();
      sessionTimerRef.current.incrementReconnectAttempts();
    }

    // Start new session with context
    try {
      await startVoiceSessionInternal(summary);
      showNotification('refreshed', 'Session refreshed - conversation continues');
      isReconnectingRef.current = false;
    } catch (error) {
      console.error('Reconnection failed:', error);
      isReconnectingRef.current = false;
      
      if (sessionTimerRef.current?.canRetry()) {
        // Retry reconnection
        setTimeout(() => performSeamlessReconnect(), 2000);
      } else {
        // Fall back to text mode after max retries
        showNotification('error', 'Voice connection lost - switching to text mode');
        setVoiceStatus('disconnected');
        setIsVoiceMode(false);
      }
    }
  }, [config, showNotification]);

  // Initialize session timer with callbacks
  useEffect(() => {
    if (!sessionTimerRef.current) {
      sessionTimerRef.current = new SessionTimer({
        onTick: (state) => {
          setSessionTime(state.elapsedTime);
          setSessionState(state);
        },
        onWarning: () => {
          showNotification('warning', 'Session refreshing in 30 seconds...');
        },
        onReconnectStart: () => {
          performSeamlessReconnect();
        },
        onReconnectSuccess: () => {
          showNotification('refreshed', 'Session refreshed');
        },
        onReconnectFailed: () => {
          showNotification('error', 'Reconnection failed');
        },
      });
    }
    return () => {
      sessionTimerRef.current?.stop();
    };
  }, [showNotification, performSeamlessReconnect]);

  // Start/stop timer based on voice status
  useEffect(() => {
    if (voiceStatus === 'connected' && isVoiceMode && !isReconnectingRef.current) {
      sessionTimerRef.current?.start();
    } else if (voiceStatus !== 'connected' && voiceStatus !== 'reconnecting') {
      sessionTimerRef.current?.stop();
    }
  }, [voiceStatus, isVoiceMode]);

  // Handle Voice Connection Notification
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

  const toggleFlag = (id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, flagged: !m.flagged } : m));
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
          setConnectionError("Microphone access denied.");
          setShowAudioCheck(false);
          setShowModeSelect(true);
      }
  };

  // Internal function that handles the actual voice session connection
  const startVoiceSessionInternal = async (historySummary?: string) => {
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
                    
                    // Setup Analyser
                    if (!analyserRef.current) {
                        const analyser = inputCtx!.createAnalyser();
                        analyser.fftSize = 256;
                        analyserRef.current = analyser;
                    }
                    source.connect(analyserRef.current!);

                    // Setup PCM processing
                    const scriptProcessor = inputCtx!.createScriptProcessor(4096, 1, 1);
                    scriptProcessor.onaudioprocess = (e) => {
                        if (!inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed') return;
                        const inputData = e.inputBuffer.getChannelData(0);
                        const pcmBlob = createBlob(inputData);
                        sessionPromiseRef.current?.then((session) => {
                            if (session) session.sendRealtimeInput({ media: pcmBlob });
                        });
                    };
                    source.connect(scriptProcessor);
                    scriptProcessor.connect(inputCtx!.destination);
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
            onclose: () => {
                // Only show paused if not in the middle of a reconnect
                if (!isReconnectingRef.current) {
                    setVoiceStatus('paused');
                }
                commitTranscripts();
            },
            onerror: () => {
                if (!isReconnectingRef.current) {
                    setVoiceStatus('error');
                }
            }
        }, historySummary);
    } catch (err) {
        console.error("Voice start failed", err);
        throw err;
    }
  };

  const startVoiceSession = async () => {
    setIsVoiceMode(true);
    setShowAudioCheck(false);
    setVoiceStatus('connecting');
    setConnectionError(null);
    
    // Generate context summary if this is a manual resume (not first start)
    const historySummary = messagesRef.current.length > 0
        ? messagesRef.current
            .filter(m => m.role !== 'system')
            .map(m => `${m.role === 'user' ? 'AE' : config.icp.name}: ${m.text}`)
            .join('\n')
        : undefined;

    // Reset session timer for new session
    if (sessionTimerRef.current) {
      sessionTimerRef.current.reset();
      sessionTimerRef.current.resetReconnectAttempts();
    }

    try {
        await startVoiceSessionInternal(historySummary);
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
      
      // Stop session timer
      sessionTimerRef.current?.stop();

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
      setSessionTime(0);
      setSessionState(null);
      nextStartTimeRef.current = 0;
      isReconnectingRef.current = false;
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
                    <button onClick={() => { initAudioForCheck(); }} className="flex flex-col items-center justify-center p-8 rounded-2xl border border-blue-500/20 bg-blue-500/10 hover:border-blue-500/50 hover:bg-blue-500/20 transition-all group">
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
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0e101c]/90 backdrop-blur-xl animate-fadeIn">
            <div className="glass p-12 rounded-3xl shadow-2xl max-w-md w-full text-center space-y-8">
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight">Audio Verification</h2>
                    <p className="text-gray-400 text-sm">Please ensure your microphone is picking up sound.</p>
                </div>
                
                <div className="bg-black/30 p-8 rounded-2xl border border-white/5 space-y-6">
                    <div className="flex justify-center">
                        <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center animate-pulse">
                            <svg className="w-8 h-8 text-blue-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
                        </div>
                    </div>
                    
                    <div className="space-y-2 text-left">
                        <label className="text-[10px] font-black text-blue-400 uppercase tracking-widest px-1">Microphone Input Level</label>
                        <div className="h-4 w-full bg-white/5 rounded-lg overflow-hidden border border-white/10 p-0.5">
                            <div 
                                className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500 rounded-md transition-all duration-75" 
                                style={{ width: `${userMicLevel}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                    <button 
                        onClick={startVoiceSession}
                        className="w-full py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-xl shadow-xl hover:bg-gray-100 active:scale-[0.98] transition-all"
                    >
                        Start Voice Simulation
                    </button>
                    <button 
                        onClick={() => { setShowAudioCheck(false); setShowModeSelect(true); disconnectVoice(); }}
                        className="w-full py-3 bg-white/5 text-gray-400 font-bold uppercase tracking-widest text-xs rounded-xl hover:text-white transition-all"
                    >
                        Switch to Text Mode
                    </button>
                </div>
            </div>
        </div>
      )}

      {voiceStatus === 'connecting' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
                  <p className="text-blue-400 font-black uppercase tracking-widest text-xs">Connecting to {config.icp.name}...</p>
              </div>
          </div>
      )}

      {voiceStatus === 'reconnecting' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
                  <p className="text-indigo-400 font-black uppercase tracking-widest text-xs">Refreshing Session...</p>
                  <p className="text-gray-500 text-xs">Preserving conversation context</p>
              </div>
          </div>
      )}

      {notification && notification.visible && (
          <div className={`absolute top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full shadow-lg animate-fadeIn flex items-center gap-3 ${
            notification.type === 'warning' ? 'bg-yellow-500/20 border border-yellow-500/30 text-yellow-300' :
            notification.type === 'refreshed' ? 'bg-green-500/20 border border-green-500/30 text-green-300' :
            'bg-red-500/20 border border-red-500/30 text-red-300'
          }`}>
              {notification.type === 'warning' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
              )}
              {notification.type === 'refreshed' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
              )}
              {notification.type === 'error' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              )}
              <span className="text-xs font-bold uppercase tracking-widest">{notification.message}</span>
          </div>
      )}

      {voiceStatus === 'paused' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
              <div className="glass p-10 rounded-3xl shadow-2xl max-w-sm w-full text-center space-y-6">
                  <div className="w-16 h-16 mx-auto bg-yellow-500/20 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                  </div>
                  <div className="space-y-2">
                      <h3 className="text-xl font-black text-white uppercase tracking-tight">Call Paused</h3>
                      <p className="text-gray-400 text-sm">The 3-minute preview session has concluded. You can resume to continue your pitch.</p>
                  </div>
                  <button 
                    onClick={startVoiceSession}
                    className="w-full py-4 bg-white text-gray-900 font-black uppercase tracking-widest rounded-xl shadow-xl hover:bg-gray-100 transition-all"
                  >
                      Resume Call
                  </button>
                  <button 
                    onClick={handleEndSession}
                    className="w-full py-2 text-red-400 font-bold uppercase tracking-widest text-[10px] hover:text-red-300 transition-all"
                  >
                      End Session and Analyze
                  </button>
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
                <div className={`flex items-center gap-3 px-4 py-1.5 rounded-full border ${sessionState?.phase === 'warning' ? 'border-yellow-500/30 bg-yellow-500/10' : 'border-white/10 bg-white/5'}`}>
                    <div className={`w-2 h-2 rounded-full ${voiceStatus === 'connected' ? (isUserSpeaking ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,1)]' : 'bg-green-500 animate-pulse') : voiceStatus === 'reconnecting' ? 'bg-indigo-500 animate-pulse' : 'bg-yellow-500'}`}></div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">
                        {voiceStatus === 'connected' ? (isUserSpeaking ? 'Listening' : isAgentSpeaking ? 'Speaking' : 'Call Connected') : voiceStatus === 'reconnecting' ? 'Refreshing' : (voiceStatus === 'paused' ? 'Paused' : 'Connecting')}
                    </span>
                    <span className={`text-[10px] font-mono border-l border-white/10 pl-3 ${sessionState?.phase === 'warning' ? 'text-yellow-400 font-bold' : 'text-white/40'}`}>
                        {sessionState?.phase === 'warning' ? formatRemainingTime(sessionState.remainingTime) : formatTime(sessionTime)}
                    </span>
                    {sessionState?.phase === 'warning' && (
                        <span className="text-[9px] text-yellow-500 font-bold uppercase">remaining</span>
                    )}
                </div>
            )}
            <button onClick={handleEndSession} className="px-5 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full hover:bg-red-500/20 text-[11px] font-black uppercase tracking-widest transition-all">
                End Session
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide">
        {messages.map((msg) => (
          msg.role === 'system' ? (
            <div key={msg.id} className="flex justify-center animate-fadeIn py-4">
                <div className="bg-blue-500/10 border border-blue-500/20 px-6 py-2 rounded-full flex items-center gap-3 shadow-inner">
                    <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                    <span className="text-[10px] font-black text-blue-300 uppercase tracking-[0.2em]">{msg.text}</span>
                </div>
            </div>
          ) : (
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

      <div className="p-6 relative z-10">
        <div className="max-w-5xl mx-auto glass rounded-2xl p-4 flex flex-col gap-2 border border-white/10 shadow-2xl">
            {isVoiceMode ? (
                <div className="flex flex-col gap-3 py-2">
                    <div className="flex items-center justify-center gap-8 text-gray-400">
                        <div className="flex flex-col items-center gap-1.5">
                           <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${isUserSpeaking ? 'bg-blue-500 scale-125 shadow-[0_0_15px_rgba(59,130,246,0.8)]' : (voiceStatus === 'connected' ? 'bg-green-500/40' : 'bg-gray-700')}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isUserSpeaking ? 'text-blue-400' : 'text-gray-600'}`}>You</span>
                        </div>
                        <div className="flex flex-col items-center gap-1">
                            <div className={`flex items-center gap-2 px-4 py-1 rounded-full ${voiceStatus === 'paused' ? 'bg-yellow-500/10 border-yellow-500/20' : 'bg-blue-500/10 border-blue-500/20'} relative group`}>
                                {voiceStatus === 'connected' && <div className="absolute inset-0 bg-blue-400/20 blur-md rounded-full animate-pulse group-hover:bg-blue-400/30 transition-all"></div>}
                                <div className={`w-2 h-2 rounded-full ${voiceStatus === 'connected' ? 'bg-blue-500 animate-pulse' : 'bg-yellow-500'} relative z-10`}></div>
                                <span className={`text-[11px] font-black uppercase tracking-widest ${voiceStatus === 'connected' ? 'text-blue-400' : 'text-yellow-400'} relative z-10`}>
                                    {voiceStatus === 'paused' ? 'SESSION PAUSED' : 'LIVE SESSION'}
                                </span>
                            </div>
                            <span className="text-[9px] text-white/30 font-black uppercase tracking-widest mt-1">
                                {voiceStatus === 'paused' ? "Click 'Resume' to continue..." : "Speak now to start your discovery..."}
                            </span>
                        </div>
                        <div className="flex flex-col items-center gap-1.5">
                           <div className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${isAgentSpeaking ? 'bg-indigo-500 scale-125 shadow-[0_0_15px_rgba(99,102,241,0.8)]' : (voiceStatus === 'connected' ? 'bg-indigo-500/20' : 'bg-gray-700')}`}></div>
                           <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isAgentSpeaking ? 'text-indigo-400' : 'text-gray-600'}`}>Agent</span>
                        </div>
                    </div>
                    
                    <div className="px-6 mt-2">
                        <div className="flex items-center gap-3">
                           <svg className="w-3 h-3 text-gray-500 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"></path></svg>
                           <div className="h-1.5 flex-1 bg-white/5 rounded-full overflow-hidden flex items-center border border-white/5">
                               <div 
                                   className="h-full bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500 transition-all duration-75 shadow-[0_0_15px_rgba(59,130,246,0.6)]" 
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
