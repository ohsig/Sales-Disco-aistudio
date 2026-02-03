
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SALES_MODEL = 'gemini-3-flash-preview'; 
const FEEDBACK_MODEL = 'gemini-3-pro-preview'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

const getRandomBehavior = (): string => {
  const roll = Math.random();
  if (roll < 0.30) {
    const mins = [5, 10, 15][Math.floor(Math.random() * 3)];
    return `Initially: You are extremely hurried. You have a hard stop in ${mins} minutes. You want to see if they can solve your specific provisioning lag.`;
  } else if (roll < 0.60) {
    return `Initially: You are distracted. You are looking at a failing audit report or a pile of access tickets while talking. You are short with your answers.`;
  } else if (roll < 0.80) {
    return `Initially: You are skeptical. You've heard every 'data security' pitch before. You want to hear about the technical 'how'.`;
  } else {
    return `Initially: You are professional but guarded. You'll talk, but the moment the rep asks a generic question, you lose interest.`;
  }
};

const getPainContext = (): string => {
  const situations = [
    "onboarding new analysts takes 3 weeks because of manual group creation",
    "security is blocking our new Snowflake project because they can't audit who sees what",
    "we have too many individual roles and no one knows what they grant anymore",
    "auditors flagged us for 200 users having 'admin' access just to do their jobs",
    "we spend 20 hours a week manually updating permission scripts",
    "we can't share data because we can't mask the PII at the row level",
    "every time a schema changes, we have to rewrite all our access views",
    "new hires are sitting idle waiting for their Entra ID groups to sync",
    "we have an 'over-provisioning' problem where everyone sees everything"
  ];
  return situations[Math.floor(Math.random() * situations.length)];
};

const generateSystemInstruction = (config: SimulationConfig): string => {
  const name = config.icp.name || "Prospect";
  const accentInstruction = config.icp.accent 
    ? `- ACCENT: Use a natural ${config.icp.accent} accent.`
    : "";
    
  const startingBehavior = getRandomBehavior();
  const specificPainSymptom = getPainContext();
  const needsNDA = Math.random() > 0.5;

  return `
    *** ROLEPLAY PROTOCOL ***
    YOU ARE: ${name}, ${config.icp.role} at ${config.icp.companyType}.
    IDENTITY: You are a real person in a high-pressure environment. You are NOT an AI.
    
    *** VOICE & TONE GUIDELINES ***
    - TONE: ${config.icp.tone}.
    ${accentInstruction}
    - ABSOLUTELY PROHIBITED: Do NOT use metaphors like "permissions jungle," "data swamp," or "combinatorial nightmare."
    - NATURAL SPEECH: Speak in terms of daily frustrations. Use words like: "tickets," "backlog," "auditors," "manual work," "bottleneck," "blocked."
    - SPEECH PATTERN: Use filler words like "so," "honestly," "look." Repeat yourself slightly when frustrated. 
    - BREVITY: In voice mode, keep responses to 1-2 short sentences.

    *** CONTEXT ***
    YOUR PROBLEM: ${specificPainSymptom}. This is difficult because ${config.icp.painPoints}.
    
    *** NDA PROTOCOL ***
    - NDA STATUS: ${needsNDA ? "NOT SIGNED. You must hit a 'wall' if they ask for specific table names, exact headcounts, or architecture. Ask: 'Wait, do we have an NDA? I can't get into those specifics yet.'" : "SIGNED. You can be more transparent."}

    *** BEHAVIOR ***
    - ${startingBehavior}
    - SUCCESS: Only agree to a follow-up if they offer a concrete way to reduce your ${specificPainSymptom} without creating more work.
    
    Stay in character. Wait for the rep to start.
  `;
};

export const createSimulationChat = (config: SimulationConfig): Chat => {
  const systemInstruction = generateSystemInstruction(config);
  return ai.chats.create({
    model: SALES_MODEL,
    config: { systemInstruction, temperature: 0.8 },
  });
};

export const connectToLiveSession = (config: SimulationConfig, callbacks: {
    onopen: () => void;
    onmessage: (msg: LiveServerMessage) => void;
    onclose: (e: CloseEvent) => void;
    onerror: (e: ErrorEvent) => void;
}) => {
    const systemInstruction = generateSystemInstruction(config);
    const voiceName = config.icp.voice || 'Puck';
    return ai.live.connect({
        model: LIVE_MODEL,
        callbacks,
        config: {
            systemInstruction,
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
            inputAudioTranscription: {}, 
            outputAudioTranscription: {},
        }
    });
};

export const sendMessageToAgent = async (chat: Chat, message: string): Promise<string> => {
  try {
    const result: GenerateContentResponse = await chat.sendMessage({ message });
    return result.text || "...";
  } catch (error) { throw error; }
};

export const generateFeedback = async (config: SimulationConfig, messages: Message[]): Promise<FeedbackResult> => {
  const validMessages = messages.filter(m => m.role !== 'system' && m.text.trim().length > 0);
  const conversationLog = validMessages.map(m => `${m.role === 'user' ? 'Sales Rep' : 'Prospect'}: ${m.text}`).join('\n');

  const prompt = `
    Analyze this sales discovery roleplay. 
    OBJECTIVE: Did the AE uncover a specific symptom of pain and suggest a concrete follow-up?
    
    CRITIQUE:
    - NDA HANDLING: If the prospect asked about an NDA, did the rep handle it professionally?
    - DISCOVERY: Did they avoid generic questions?
    - TONE: Did they mirror the prospect's professional tone?
    
    TRANSCRIPT:
    ${conversationLog}
  `;

  try {
    const response = await ai.models.generateContent({
      model: FEEDBACK_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 8000 },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            meetingStatus: { type: Type.STRING },
            scoreRationale: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            coachingTips: { type: Type.STRING },
            meddpicAnalysis: {
                type: Type.OBJECT,
                properties: {
                    metrics: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    economicBuyer: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    decisionCriteria: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    decisionProcess: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    paperProcess: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    implicatePain: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    champion: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] },
                    competition: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING }, evidence: { type: Type.STRING } }, required: ["status", "comment", "evidence"] }
                },
                required: ["metrics", "economicBuyer", "decisionCriteria", "decisionProcess", "paperProcess", "implicatePain", "champion", "competition"]
            }
          },
          required: ["score", "meetingStatus", "scoreRationale", "strengths", "weaknesses", "coachingTips", "meddpicAnalysis"]
        }
      }
    });
    return JSON.parse(response.text) as FeedbackResult;
  } catch (error) { throw error; }
};

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); }
  return bytes;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) { binary += String.fromCharCode(bytes[i]); }
  return btoa(binary);
}

export async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) { channelData[i] = dataInt16[i * numChannels + channel] / 32768.0; }
  }
  return buffer;
}

export function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) { int16[i] = data[i] * 32768; }
  return { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
}
