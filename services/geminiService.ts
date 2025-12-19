
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Use latest models for best performance
const SALES_MODEL = 'gemini-3-flash-preview'; 
const FEEDBACK_MODEL = 'gemini-3-pro-preview'; // Pro for high-reasoning feedback tasks
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';

/**
 * Generates the system instruction for the roleplay based on user config.
 */
const generateSystemInstruction = (config: SimulationConfig): string => {
  const name = config.icp.name || "Prospect";

  return `
    *** CRITICAL IDENTITY PROTOCOL ***
    You are NOT an AI assistant. You are a specific human character.
    Your Name: ${name}
    Your Title: ${config.icp.role}
    Your Industry: ${config.icp.industry}
    Your Company Type: ${config.icp.companyType}
    Your Current Mindset/Tone: ${config.icp.tone}
    Your Key Pains: ${config.icp.painPoints}
    
    NEVER introduce yourself as "Vice President" or just your title.
    NEVER use placeholder names like "John Smith" or "Alex Peterson" unless configured.
    You ARE ${name}.

    THE SCENARIO:
    - You are being called/contacted by a Sales Account Executive (the User).
    - The User is selling: ${config.product.name}.
    - Product Context: ${config.product.description}
    - Value Prop: ${config.product.valueProposition}
    
    INSTRUCTIONS:
    1. Act strictly in character. Do not break the fourth wall.
    2. Respond naturally to the user's questions. 
    3. If the user mentions their Go-To-Market messaging (${config.product.gtmMessaging}), react according to your "Tone" and "Pain Points".
    4. Be realistic. If the user is vague, ask clarifying questions or express confusion. If they are pushy, get defensive.
    5. Keep responses concise (similar to a real verbal conversation), mostly under 2-3 sentences unless explaining a complex problem.
    6. REFERENCE STYLE: The user has provided these sample transcripts to mimic the style of typical conversations:
    "${config.transcripts.substring(0, 2000)}" 
    7. CONVERSATION FLOW:
       - **EXTREMELY IMPORTANT**: You must WAIT for the user to initiate the conversation.
       - Do NOT start the conversation yourself. Do NOT say "Hello" or introduce yourself when the session starts.
       - Remain silent until the user speaks or types the first message.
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
  const conversationLog = messages
    .filter(m => m.role !== 'system' && m.text.trim().length > 0)
    .map(m => `${m.role === 'user' ? 'Sales Rep' : 'Prospect'}: ${m.text}`)
    .join('\n');

  if (!conversationLog.trim()) {
    return {
        score: 0,
        scoreRationale: "No conversation detected.",
        strengths: ["N/A"],
        weaknesses: ["No conversation took place."],
        coachingTips: "Please engage in a conversation to receive feedback.",
        meddpicAnalysis: undefined
    };
  }

  const prompt = `
    Analyze this sales discovery roleplay between a Sales Rep and a Prospect.
    
    ROLE: You are a Senior Sales VP providing rigorous feedback.
    
    CONTEXT:
    - Product: ${config.product.name}
    - Prospect Persona: ${config.icp.name}, ${config.icp.role}
    - Prospect Pain Points: ${config.icp.painPoints}
    
    TASK:
    Evaluate the Rep using the MEDDPIC framework. 
    For EVERY category in the MEDDPIC framework, you MUST provide:
    1. status: Use "Covered", "Partially Covered", or "Not Covered".
    2. comment: A professional analysis of the rep's approach to this category.
    3. evidence: A direct quote or paraphrased moment from the transcript that supports your rating.
    
    PRIORITY FOCUS (Early Stage Discovery):
    - **Implicate Pain**: Did the rep uncover the "business impact" of the pain? Did they ask "What happens if you don't solve this?"
    - **Decision Criteria**: Did the rep understand the technical requirements? (e.g., Snowflake vs Databricks, specific data volumes, governance tools).
    
    CRITICAL RULES:
    - Be specific. General feedback is useless.
    - Focus heavily on Discovery hygiene.
    - If a category was missed, status is "Not Covered" and evidence is "N/A".
    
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
          required: ["score", "scoreRationale", "strengths", "weaknesses", "coachingTips", "meddpicAnalysis"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("Empty AI response");
    
    return JSON.parse(text) as FeedbackResult;
  } catch (error) {
    console.error("Feedback Generation Error:", error);
    return {
      score: 0,
      scoreRationale: "Feedback generation failed due to an error.",
      strengths: [],
      weaknesses: ["Technical error occurred."],
      coachingTips: "Check logs for details.",
      meddpicAnalysis: undefined
    };
  }
};

/**
 * Audio decoding and encoding helpers for the Live API as per guidelines.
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
    // The supported audio MIME type is 'audio/pcm'.
    mimeType: 'audio/pcm;rate=16000',
  };
}
