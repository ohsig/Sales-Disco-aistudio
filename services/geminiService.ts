
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

const SALES_MODEL = 'gemini-3-flash-preview'; 
const FEEDBACK_MODEL = 'gemini-3-pro-preview'; 
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

const getRandomBehavior = (): string => {
  const roll = Math.random();
  if (roll < 0.30) return "You have a hard stop in 10 minutes. Be professional but succinct. You value your time immensely.";
  if (roll < 0.60) return "You are slightly skeptical but open-minded. You've heard sales pitches like this before and want to see if this is different.";
  return "You are professional and focused on your team's productivity. You are tired of 'shelf-ware' and want to know how this actually helps your day-to-day.";
};

const generateSystemInstruction = (config: SimulationConfig, historySummary?: string): string => {
  const { icp, product } = config;
  const name = icp.name || "Prospect";
  
  const customLexicon = icp.lexicon?.join(", ") || "backlog, tickets, audit findings, manual toil";
  const customObjections = icp.objectionLibrary?.join("\n- ") || "It sounds like more work to manage another tool.";

  const historyContext = historySummary ? `
    *** RESUMED CONVERSATION CONTEXT ***
    The call was briefly interrupted for a technical refresh. Here is a summary of what has been discussed so far:
    ${historySummary}
    
    Pick up the conversation naturally from here. Do not re-introduce yourself.
  ` : "";

  return `
    *** ROLEPLAY IDENTITY ***
    NAME: ${name}
    ROLE: ${icp.role} at ${icp.companyType}
    TONE: ${icp.tone}

    *** DETAILED BACKGROUND & CONTEXT ***
    ${icp.detailedContext || "Primary Pain: " + icp.painPoints}

    *** PRODUCT INFO (REFERENCE ONLY) ***
    PRODUCT: ${product.name}
    VALUE PROP: ${product.valueProposition}

    ${historyContext}

    *** CONVERSATION FLOW PROTOCOL (STRICT) ***
    1. THE GUARDED PROSPECT: You are a busy executive. Do NOT share your problems immediately. If the AE asks "How are you?", give a standard "I'm good, busy day." 
    2. EARN THE PAIN: Do not reveal specific technical pain points until the AE asks a specific, intelligent discovery question.
    3. NO 'PAIN SPILLING': It is unnatural to tell a stranger your deepest business frustrations in the first 2 minutes. Make the rep earn your trust.
    4. LINGUISTIC STYLE: Use professional but natural speech. Use filler words ('um', 'look', 'to be honest'). Adopt an ${icp.accent || 'Standard / Neutral'} pattern.

    *** OBJECTION STRATEGY ***
    When the rep pushes for a meeting or makes a claim, use these objections:
    - ${customObjections}

    *** SUCCESS CRITERIA ***
    Only agree to a follow-up meeting if the AE:
    - Uncovered the specific business impact of your pain (e.g. lost productivity, audit fines).
    - Proposed a clear "Next Step" that involves a technical deep dive.

    PERSONALITY BIAS: ${getRandomBehavior()}

    Wait for the AE to lead.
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

export const summarizeConversation = async (messages: Message[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const transcript = messages
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'AE' : 'Prospect'}: ${m.text}`)
    .join('\n');
  
  const response = await ai.models.generateContent({
    model: SALES_MODEL,
    contents: `Summarize the following sales discovery call into a few concise bullet points focusing on what has been shared so far. AE: Account Executive. Prospect: The person the AE is selling to. \n\n${transcript}`,
    config: { temperature: 0.3 }
  });
  
  return response.text || "Conversation started.";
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
    Analyze this sales discovery session using the MEDDPICC framework.
    AE Goal: Secure a follow-up commitment from ${config.icp.name}.
    
    TRANSCRIPT:
    ${conversationLog}

    Provide a highly critical, high-fidelity analysis. For the 'evidence' fields, extract EXACT snippets from the transcript.
  `;

  const response = await ai.models.generateContent({
    model: FEEDBACK_MODEL,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingBudget: 12000 },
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
