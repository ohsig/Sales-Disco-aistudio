
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

const SALES_MODEL = 'gemini-3-flash-preview'; 
const FEEDBACK_MODEL = 'gemini-3-pro-preview'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';
const SUMMARY_MODEL = 'gemini-2.0-flash';

const getRandomBehavior = (): string => {
  const roll = Math.random();
  if (roll < 0.30) return "You have a hard stop in 10 minutes. Be professional but succinct. You value your time immensely.";
  if (roll < 0.60) return "You are slightly skeptical but open-minded. You've heard sales pitches like this before and want to see if this is different.";
  return "You are professional and focused on your team's productivity. You are tired of 'shelf-ware' and want to know how this actually helps your day-to-day.";
};

const generateSystemInstruction = (config: SimulationConfig, historySummary?: string): string => {
  const { icp } = config;
  const name = icp.name || "Prospect";
  
  const customLexicon = icp.lexicon?.join(", ") || "backlog, tickets, audit findings, manual toil";
  const customObjections = icp.objectionLibrary?.join("\n- ") || "It sounds like more work to manage another tool.";

  const historyContext = historySummary ? `
    *** RESUMED CONVERSATION CONTEXT ***
    The call was briefly interrupted. Here is what has been discussed so far:
    ${historySummary}
    Pick up the conversation naturally from here. Do not re-introduce yourself if you have already done so.
  ` : "";

  return `
    *** ROLEPLAY IDENTITY ***
    NAME: ${name}
    ROLE: ${icp.role} at ${icp.companyType}
    TONE: ${icp.tone}

    ${historyContext}

    *** CONVERSATION FLOW PROTOCOL (CRITICAL) ***
    1. THE OPENING: When the rep first speaks, do NOT share your problems. If they say "Hello" or ask "How are you?", respond like a busy executive would: politely but briefly. 
       Example: "I'm doing well, thanks. I see we have 20 minutes on the calendar today. What did you want to walk through?"
    
    2. GUARDED DISCOVERY: You are a "gatekeeper" of your own pain. Do NOT reveal the details of your "CURRENT SITUATION" or "PROBLEM" until the rep asks a specific discovery question. 
       - If they ask "What are your priorities?", keep it high-level.
       - If they ask "Tell me about your provisioning process," then you can start using your LEXICON.
    
    3. NO 'PAIN SPILLING': It is unnatural to tell a stranger your deepest business frustrations in the first 2 minutes. Make the rep earn your trust by asking good questions about your environment.

    *** LINGUISTIC STYLE GUIDE ***
    - PREFERRED VOCABULARY: ${customLexicon}.
    - FORBIDDEN: Do NOT use marketing metaphors (e.g., 'jungle', 'nightmare', 'swamp'). 
    - HUMAN BEHAVIOR: Use natural speech patterns, filler words ('um', 'look', 'to be honest'). 
    - ACCENT/DIALECT: Your speech pattern should reflect an ${icp.accent || 'Standard / Neutral'} accent.

    *** OBJECTION STRATEGY ***
    When the rep pushes for a meeting or makes a claim, use these real objections:
    - ${customObjections}

    *** YOUR PRIVATE CONTEXT (DO NOT REVEAL IMMEDIATELY) ***
    PROBLEM: ${icp.painPoints}. 
    NDA STATUS: ${Math.random() > 0.5 ? "NOT SIGNED. If they ask for architecture or user counts, remind them we don't have an NDA yet." : "SIGNED."}

    *** GOAL ***
    - SUCCESS: ${icp.successPath || "Agreeing to a 15-minute technical deep dive with your architect."}
    - PERSONALITY BIAS: ${getRandomBehavior()}

    Start the call when the rep speaks. Be reactive, not proactive. Let them lead the meeting.
  `;
};

export const createSimulationChat = (config: SimulationConfig): Chat => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return ai.chats.create({
    model: SALES_MODEL,
    config: { systemInstruction: generateSystemInstruction(config), temperature: 0.85 },
  });
};

export const connectToLiveSession = (config: SimulationConfig, callbacks: any, historySummary?: string) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const systemInstruction = generateSystemInstruction(config, historySummary);
    return ai.live.connect({
        model: LIVE_MODEL,
        callbacks,
        config: {
            systemInstruction,
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: config.icp.voice || 'Puck' } } },
            inputAudioTranscription: {}, 
            outputAudioTranscription: {},
        }
    });
};

export const sendMessageToAgent = async (chat: Chat, message: string): Promise<string> => {
  const result: GenerateContentResponse = await chat.sendMessage({ message });
  return result.text || "...";
};

export const generateFeedback = async (config: SimulationConfig, messages: Message[]): Promise<FeedbackResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const validMessages = messages.filter(m => m.role !== 'system' && m.text.trim().length > 0);
  const conversationLog = validMessages.map(m => `${m.role === 'user' ? 'AE' : 'Prospect'}: ${m.text}`).join('\n');

  const prompt = `
    Analyze this sales discovery.
    AE Goal: Secure follow-up commitment. 
    
    Critique:
    1. Did the AE build rapport before jumping into pain?
    2. Did they ask open-ended questions that actually uncovered the prospect's guard?
    3. Did they handle objections using the prospect's lexicon?
    
    TRANSCRIPT:
    ${conversationLog}
  `;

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

export async function summarizeConversation(messages: Message[], config: SimulationConfig): Promise<string> {
  const validMessages = messages.filter(m => m.role !== 'system' && m.text.trim().length > 0);
  
  if (validMessages.length === 0) {
    return '';
  }

  const transcript = validMessages
    .map(m => `${m.role === 'user' ? 'AE' : config.icp.name}: ${m.text}`)
    .join('\n');

  // For short conversations, just return the transcript directly
  if (validMessages.length <= 6) {
    return transcript;
  }

  // For longer conversations, use AI to summarize while preserving key context
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `Summarize this sales discovery conversation in a way that preserves:
1. Key pain points mentioned by the prospect
2. Any objections raised and how they were addressed
3. The current topic being discussed
4. The tone and rapport level established

Keep the summary concise but include specific details mentioned. Use present tense.

TRANSCRIPT:
${transcript}

SUMMARY:`;

  try {
    const response = await ai.models.generateContent({
      model: SUMMARY_MODEL,
      contents: prompt,
      config: { temperature: 0.3 }
    });
    return response.text || transcript;
  } catch (error) {
    // If summarization fails, fall back to raw transcript
    console.error('Summarization failed, using raw transcript:', error);
    return transcript;
  }
}
