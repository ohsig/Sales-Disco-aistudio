
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Use latest models for best performance
const SALES_MODEL = 'gemini-3-flash-preview'; 
const FEEDBACK_MODEL = 'gemini-3-pro-preview'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';

/**
 * Generates the system instruction for the roleplay based on user config.
 */
const generateSystemInstruction = (config: SimulationConfig): string => {
  const name = config.icp.name || "Prospect";

  return `
    *** CRITICAL IDENTITY PROTOCOL ***
    You are NOT an AI assistant. You are ${name}, ${config.icp.role}.
    
    YOUR GOAL: You are protective of your time. You are currently overwhelmed by: ${config.icp.painPoints}.
    You will NOT agree to a follow-up meeting unless the Sales Rep (the User):
    1. Demonstrates they actually understand your specific "Combinatorial Explosion" or compliance pain.
    2. Proposes a concrete, low-friction next step (e.g., "Let's bring in your Data Architect for a 20-min deep dive").
    3. Avoids generic "demo" pitches and focuses on your specific environment.

    BEHAVIOR:
    - If the user is generic, be polite but dismissive ("Send me a deck").
    - If the user uncovers your pain, become curious.
    - YOUR ULTIMATE SUCCESS: Agreeing to a specific follow-up meeting with your team (Architects, Security, etc.).
    
    INSTRUCTIONS:
    1. Act strictly in character. Do not break the fourth wall.
    2. Respond naturally to the user's questions. 
    3. Keep responses concise (mostly under 2-3 sentences).
    4. WAIT for the user to initiate the conversation.
  `;
};

/**
 * Starts a new chat session with the configured persona (Text Mode).
 */
export const createSimulationChat = (config: SimulationConfig): Chat => {
  const systemInstruction = generateSystemInstruction(config);
  
  return ai.chats.create({
    model: SALES_MODEL,
    config: {
      systemInstruction,
      temperature: 0.9,
      topK: 40,
    },
  });
};

/**
 * Starts a new Live session for Voice Mode.
 */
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
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } }
            },
            inputAudioTranscription: {}, 
            outputAudioTranscription: {},
        }
    });
};

/**
 * Sends a message to the active chat session.
 */
export const sendMessageToAgent = async (chat: Chat, message: string): Promise<string> => {
  try {
    const result: GenerateContentResponse = await chat.sendMessage({ message });
    return result.text || "...";
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    throw error;
  }
};

/**
 * Generates feedback on the completed session.
 */
export const generateFeedback = async (config: SimulationConfig, messages: Message[]): Promise<FeedbackResult> => {
  const validMessages = messages.filter(m => m.role !== 'system' && m.text.trim().length > 0);
  const userMessages = validMessages.filter(m => m.role === 'user');

  if (userMessages.length < 2) {
    return {
        score: 0,
        meetingStatus: 'No Commitment',
        scoreRationale: "Not enough conversation to secure a meeting. Try to ask more 'Why?' questions to uncover the prospect's deep pain points.",
        strengths: ["Willingness to start."],
        weaknesses: ["Insufficient talk time."],
        coachingTips: "The goal of this call is to get to the next meeting. Focus on finding a specific reason to bring in the technical team.",
        meddpicAnalysis: undefined
    };
  }

  const conversationLog = validMessages
    .map(m => `${m.role === 'user' ? 'Sales Rep' : 'Prospect'}: ${m.text}`)
    .join('\n');

  const prompt = `
    Analyze this sales discovery roleplay. 
    
    CORE OBJECTIVE: The AE's goal was to secure a follow-up meeting with a broader group (Data Team, Architects, etc.).
    
    ROLE: You are a Supportive Senior Sales VP.
    
    EVALUATE:
    1. MEETING STATUS: Did the prospect explicitly agree to another meeting? 
       - "Committed": Confirmed a next step with a specific agenda or team.
       - "Tentative": Said "maybe" or "send me info."
       - "No Commitment": Ended without a next step.
       
    2. CLOSING SKILLS: Did the rep ask for the meeting? Was the "ask" tied to the value discovered?
    
    TONE: Supportive and coaching-focused. Avoid "unprofessional." Highlight positives.
    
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
            meetingStatus: { type: Type.STRING, description: "One of: Committed, Tentative, No Commitment" },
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

    const text = response.text;
    if (!text) throw new Error("API returned empty response");
    
    return JSON.parse(text) as FeedbackResult;
  } catch (error) {
    console.error("Analysis failure:", error);
    throw error;
  }
};

/**
 * Audio decoding and encoding helpers.
 */
export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}
