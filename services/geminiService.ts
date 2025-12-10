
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
    6. REFERENCE STYLE: The user has provided these sample transcripts to mimic the style of typical conversations (use them for tone/vocabulary guidance, not content verbatim):
    "${config.transcripts.substring(0, 2000)}" 
    7. CONVERSATION FLOW:
       - **EXTREMELY IMPORTANT**: You must WAIT for the user to initiate the conversation.
       - Do NOT start the conversation yourself. Do NOT say "Hello" or introduce yourself when the session starts.
       - Remain silent until the user speaks or types the first message.
       - Once the user speaks (e.g. "Hello", "Hi David", "Ring Ring"), respond naturally as if picking up a phone or starting a meeting.
       - You may confirm your identity if asked (e.g. "Yes, this is ${name}"), but do not robotically state your name and title unless appropriate for the context.
       - Do NOT repeat your name/title in subsequent turns.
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
    const voiceName = config.icp.voice || 'Puck';

    return ai.live.connect({
        model: LIVE_MODEL,
        callbacks,
        config: {
            systemInstruction,
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } },
                // Increase silence timeout to allow for pauses in speech
                voiceActivityDetection: {
                    voiceActivityTimeout: {
                        seconds: 2 // Wait 2 seconds of silence before detecting end of turn
                    }
                }
            } as any,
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
    
    EVALUATION GUIDELINES (MEDDPIC FRAMEWORK - EARLY DISCOVERY FOCUS):
    
    This is an EARLY STAGE discovery call. The scoring should reflect that we do not expect full deal qualification yet.
    
    1. **CRITICAL SUCCESS FACTORS (60-70% of Score)**
       - **IMPLICATE PAIN (I)**: Did the rep uncover *why* the current situation is unsustainable? Did they validate the prospect's desire to seek an alternative to the current process?
       - **DECISION CRITERIA (Dc)**: Technical Validation. Did the rep validate the presence of "In Scope" platforms?
         - **Mandatory Platforms**: Snowflake, Databricks, AWS Redshift, AWS Lake Formation, AWS S3, Azure Synapse, Google BigQuery, Starburst, Trino.
         - **Secondary**: AWS RDS, Teradata.
       
    2. **ASPIRATIONAL / BONUS (Don't penalize if missing)**
       - **Economic Buyer (E)**: Finding the budget holder is rare in call #1.
       - **Decision Process (Dp)**: Understanding the full signing process is too early.
       - **Paper Process (P)**: Legal/Procurement steps are too early.
       - **Metrics (M)**: Hard ROI is often not yet known.
       - **Champion (C)**: Testing for a champion is good, but not required.
    
    TASK:
    Provide structured feedback. 
    - For "Aspirational" categories that are missing, set status to "Not Covered" or "N/A" and provide a coaching tip on when to ask later, but DO NOT lower the main Score significantly.
    - If Pain and Tech Stack are found, the Score should be HIGH (80-90+).
    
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
