
import { GoogleGenAI, Chat, GenerateContentResponse, Type, LiveServerMessage, Modality, Blob } from "@google/genai";
import { SimulationConfig, Message, FeedbackResult } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SALES_MODEL = 'gemini-2.5-flash';
const LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-09-2025';

/**
 * Generates the system instruction for the roleplay based on user config.
 */
const generateSystemInstruction = (config: SimulationConfig): string => {
  return `
    You are a professional roleplay actor designed to help sales executives practice their pitch.
    
    YOUR ROLE:
    - Name/Role: ${config.icp.role}
    - Industry: ${config.icp.industry}
    - Company Type: ${config.icp.companyType}
    - Current Mindset/Tone: ${config.icp.tone}
    - Key Pains: ${config.icp.painPoints}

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
    6. REFERENCE STYLE: The user has provided these sample transcripts to mimic the style of typical conversations (use them for tone/vocabulary guidance, not content verbatim):
    "${config.transcripts.substring(0, 2000)}" 
    7. OPENING: When the conversation starts, answer the phone naturally. Example: "Hello? This is [Name], [Role]. What can I do for you?"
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
      temperature: 0.9, // Higher temperature for more natural/varied conversation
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
    return ai.live.connect({
        model: LIVE_MODEL,
        callbacks,
        config: {
            systemInstruction,
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } 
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
    .filter(m => m.role !== 'system')
    .map(m => `${m.role === 'user' ? 'Sales Rep' : 'Prospect'}: ${m.text}`)
    .join('\n');

  const prompt = `
    Analyze the following sales roleplay transcript between a Sales Rep (User) and a Prospect (AI).
    
    CONTEXT:
    - Product: ${config.product.name}
    - Intended Value Prop: ${config.product.valueProposition}
    - ICP Pain Points: ${config.icp.painPoints}
    
    TASK:
    Provide structured feedback for the Sales Rep.
    
    TRANSCRIPT:
    ${conversationLog}
  `;

  try {
    const response = await ai.models.generateContent({
      model: SALES_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER, description: "A score from 0-100 based on effectiveness." },
            scoreRationale: { type: Type.STRING, description: "A brief, specific explanation (1-2 sentences) of why this score was assigned." },
            strengths: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of 3 things the rep did well."
            },
            weaknesses: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "List of 3 things the rep should improve."
            },
            coachingTips: { type: Type.STRING, description: "A paragraph of overall coaching advice." },
            meddpicAnalysis: {
                type: Type.OBJECT,
                properties: {
                    metrics: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    economicBuyer: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    decisionCriteria: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    decisionProcess: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    paperProcess: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    implicatePain: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    champion: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } },
                    competition: { type: Type.OBJECT, properties: { status: { type: Type.STRING }, comment: { type: Type.STRING } } }
                }
            }
          },
          required: ["score", "scoreRationale", "strengths", "weaknesses", "coachingTips", "meddpicAnalysis"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No feedback generated");
    
    return JSON.parse(text) as FeedbackResult;
  } catch (error) {
    console.error("Error generating feedback:", error);
    // Fallback if JSON parsing fails or API errors
    return {
      score: 0,
      scoreRationale: "Could not generate score.",
      strengths: ["Could not analyze"],
      weaknesses: ["Could not analyze"],
      coachingTips: "An error occurred while generating feedback. Please try again.",
      meddpicAnalysis: undefined
    };
  }
};

/* --- AUDIO HELPERS --- */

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

export function encode(bytes: Uint8Array) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

export function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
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
