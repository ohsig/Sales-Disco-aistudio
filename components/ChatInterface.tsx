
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
  
  // Mode Selection State
  const [showModeSelect, setShowModeSelect] = useState(true);
  
  // Text Chat State
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  
  // Voice Chat State
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('disconnected');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  
  // Granular Activity State
  const [isUserSpeaking, setIsUserSpeaking] = useState(false);
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Audio Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);

  // Temporary transcription state (Refs for stability during session end)
  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const liveInputRef = useRef('');
  const liveOutputRef = useRef('');

  // Keep ref in sync for session end capture
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Initialize Text Chat (Default)
  useEffect(() => {
    if (!isVoiceMode && !chatSession) {
        const session = createSimulationChat(config);
        setChatSession(session);
    }
  }, [isVoiceMode, chatSession, config]);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
        disconnectVoice();
    };
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveInputTranscript, liveOutputTranscript]);

  const toggleFlag = (id: string) => {
    setMessages(prev => prev.map(m => 
        m.id === id ? { ...m, flagged: !m.flagged } : m
    ));
  };

  const startVoiceSession = async () => {
    setIsVoiceMode(true);
    setVoiceStatus('connecting');
    setConnectionError(null);
    
    try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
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
                    const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
                    
                    scriptProcessor.onaudioprocess = (e) => {
                        if (!sessionPromiseRef.current) return;
                        const inputData = e.inputBuffer.getChannelData(0);
                        
                        let sum = 0;
                        for(let i = 0; i < inputData.length; i++) sum += inputData[i] * inputData[i];
                        setIsUserSpeaking(Math.sqrt(sum / inputData.length) > 0.02); 

                        const pcmBlob = createBlob(inputData);
                        sessionPromiseRef.current.then((session) => {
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
                if (base64Audio && outputCtx) {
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
                    const text = msg.serverContent.inputTranscription.text;
                    liveInputRef.current += text;
                    setLiveInputTranscript(liveInputRef.current);
                }
                if (msg.serverContent?.outputTranscription) {
                    const text = msg.serverContent.outputTranscription.text;
                    liveOutputRef.current += text;
                    setLiveOutputTranscript(liveOutputRef.current);
                }

                if (msg.serverContent?.turnComplete) {
                    commitTranscripts();
                }

                if (msg.serverContent?.interrupted) {
                    sourcesRef.current.forEach(source => source.stop());
                    sourcesRef.current.clear();
                    setIsAgentSpeaking(false);
                    nextStartTimeRef.current = 0;
                }
            },
            onclose: () => setVoiceStatus('disconnected'),
            onerror: (err) => {
                setConnectionError(`Connection failed.`);
                setVoiceStatus('error');
            }
        });
    } catch (err) {
        setConnectionError("Failed to initialize audio.");
        disconnectVoice();
    }
  };

  const commitTranscripts = () => {
      const inText = liveInputRef.current.trim();
      const outText = liveOutputRef.current.trim();
      
      const newMsgs: Message[] = [];
      if (inText) {
          newMsgs.push({ id: `v-in-${Date.now()}`, role: 'user', text: inText, timestamp: Date.now() });
      }
      if (outText) {
          newMsgs.push({ id: `v-out-${Date.now()+1}`, role: 'model', text: outText, timestamp: Date.now() + 1 });
      }
      
      if (newMsgs.length > 0) {
          setMessages(prev => [...prev, ...newMsgs]);
          liveInputRef.current = '';
          liveOutputRef.current = '';
          setLiveInputTranscript('');
          setLiveOutputTranscript('');
      }
  };

  const disconnectVoice = () => {
      sessionPromiseRef.current?.then(session => session?.close()).catch(() => {});
      sessionPromiseRef.current = null;
      if (inputAudioContextRef.current) inputAudioContextRef.current.close();
      if (outputAudioContextRef.current) outputAudioContextRef.current.close();
      
      setIsVoiceMode(false);
      setVoiceStatus('disconnected');
      setIsUserSpeaking(false);
      setIsAgentSpeaking(false);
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
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndSession = () => {
    // 1. Capture final active transcripts
    const finalMessages = [...messagesRef.current];
    const inText = liveInputRef.current.trim();
    const outText = liveOutputRef.current.trim();
    
    if (inText) finalMessages.push({ id: 'final-in', role: 'user', text: inText, timestamp: Date.now() });
    if (outText) finalMessages.push({ id: 'final-out', role: 'model', text: outText, timestamp: Date.now() + 1 });
    
    // 2. Cleanup
    if(isVoiceMode) disconnectVoice();
    
    // 3. Pass full history to parent
    onEndSession(finalMessages);
  };

  const selectMode = (mode: 'text' | 'voice') => {
      setShowModeSelect(false);
      if (mode === 'voice') startVoiceSession();
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 relative">
      {showModeSelect && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-lg w-full text-center border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Choose Your Simulation Mode</h2>
                <p className="text-gray-500 mb-8">How would you like to practice your pitch with {config.icp.name}?</p>
                <div className="grid grid-cols-2 gap-4">
                    <button onClick={() => selectMode('text')} className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-gray-100 hover:border-indigo-600 hover:bg-indigo-50 transition-all group">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-100">
                            <svg className="w-6 h-6 text-gray-600 group-hover:text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path></svg>
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Text Chat</h3>
                        <p className="text-xs text-gray-400">Low pressure. Type your responses.</p>
                    </button>
                    <button onClick={() => selectMode('voice')} className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-indigo-100 hover:border-indigo-600 hover:bg-indigo-50 transition-all group bg-indigo-50/50">
                        <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-200">
                            <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                        </div>
                        <h3 className="font-bold text-gray-800 mb-1">Voice Roleplay</h3>
                        <p className="text-xs text-gray-500">Speak naturally in real-time.</p>
                    </button>
                </div>
            </div>
        </div>
      )}

      <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm z-10">
        <div className="flex flex-col">
          <h2 className="text-lg font-bold text-gray-800">{config.icp.name || config.icp.role}</h2>
          <p className="text-xs text-gray-500">{config.icp.role} • {config.icp.companyType}</p>
        </div>
        <div className="flex items-center gap-4">
            {isVoiceMode && (
                <div className={`flex items-center gap-3 px-3 py-1.5 rounded-full border border-gray-200 bg-gray-50 shadow-sm`}>
                    <div className={`w-2.5 h-2.5 rounded-full ${voiceStatus === 'connected' ? 'bg-green-500' : 'bg-yellow-500 animate-pulse'}`}></div>
                    <div className={`flex items-center gap-1 ${isUserSpeaking ? 'text-green-600' : 'text-gray-400'}`}>
                        <svg className={`w-4 h-4 ${isUserSpeaking ? 'animate-pulse' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                    </div>
                    <div className={`flex items-center gap-1 ${isAgentSpeaking ? 'text-blue-600' : 'text-gray-400'}`}>
                        <svg className={`w-4 h-4 ${isAgentSpeaking ? 'animate-bounce' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"></path></svg>
                    </div>
                    <span className="text-xs font-medium text-gray-600 min-w-[80px] text-right">
                        {isUserSpeaking ? 'Listening...' : isAgentSpeaking ? 'Speaking...' : 'Ready'}
                    </span>
                </div>
            )}
            <button onClick={handleEndSession} className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 text-sm font-medium transition-colors">
                End Session
            </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && !liveInputTranscript && !liveOutputTranscript && !showModeSelect && (
             <div className="flex h-full flex-col items-center justify-center text-gray-400 space-y-4 opacity-50">
                <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                <p className="text-center font-medium">Simulation Ready. You go first!</p>
             </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'} group`}>
             <div className={`flex items-center gap-2 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'}`}>
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                </div>
                {msg.role === 'model' && (
                    <button onClick={() => toggleFlag(msg.id)} className={`p-2 rounded-full hover:bg-gray-100 transition-all ${msg.flagged ? 'text-orange-500 opacity-100 bg-orange-50' : 'text-gray-400 opacity-0 group-hover:opacity-100'}`}>
                        <svg className="w-5 h-5" fill={msg.flagged ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 21v-8a2 2 0 0 1 .5-1.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5c.5 0 1 .5 1.5.5s1-.5 1.5-.5a2 2 0 0 1 1.5.5 1.5-.5 1.5.5 1.5 1.5 0 0 1 .5 1.5v6c0 .5-.5 1-1 .5s-1 .5-1.5.5a2 2 0 0 0-1.5-.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5s-1-.5-1.5-.5a2 2 0 0 0-1.5.5c-.5 0-1 .5-1.5.5V5" /></svg>
                    </button>
                )}
            </div>
          </div>
        ))}
        {liveInputTranscript && (
            <div className="flex justify-end opacity-70"><div className="max-w-[80%] rounded-2xl px-5 py-3 shadow-sm bg-indigo-400 text-white rounded-br-none italic"><p>{liveInputTranscript}</p></div></div>
        )}
        {liveOutputTranscript && (
            <div className="flex justify-start opacity-70"><div className="max-w-[80%] rounded-2xl px-5 py-3 shadow-sm bg-gray-50 text-gray-600 border border-gray-200 rounded-bl-none italic"><p>{liveOutputTranscript}</p></div></div>
        )}
        {isLoading && !isVoiceMode && (
          <div className="flex justify-start"><div className="bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm flex gap-2 items-center"><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div><div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div></div></div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white border-t border-gray-200 p-4">
        {isVoiceMode ? (
            <div className="h-20 flex flex-col items-center justify-center gap-2">
                <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isUserSpeaking ? 'bg-green-500 shadow-lg scale-110' : 'bg-indigo-500'}`}>
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path></svg>
                    </div>
                    <div className="text-gray-500 font-medium">{isUserSpeaking ? "Listening to you..." : "Speak naturally..."}</div>
                </div>
            </div>
        ) : (
            <div className="max-w-4xl mx-auto flex gap-4">
            <textarea value={inputText} onChange={(e) => setInputText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())} placeholder="Type your response here..." className="flex-1 resize-none border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm bg-blue-50" rows={2} />
            <button onClick={handleSend} disabled={isLoading || !inputText.trim()} className={`px-6 rounded-xl font-medium transition-all ${isLoading || !inputText.trim() ? 'bg-gray-200 text-gray-400' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md'}`}>Send</button>
            </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
