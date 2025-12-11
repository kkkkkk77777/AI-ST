import { GoogleGenAI, Type } from "@google/genai";
import { Persona, VibeStrategy } from "../types";
import { SYSTEM_PROMPT_TEMPLATE, STRATEGY_SCHEMA } from "../constants";

// Helper to resize and compress images
const compressImage = async (file: File): Promise<{ data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      const MAX_SIZE = 1024; // Limit max dimension to 1024px

      if (width > height) {
        if (width > MAX_SIZE) {
          height = Math.round((height * MAX_SIZE) / width);
          width = MAX_SIZE;
        }
      } else {
        if (height > MAX_SIZE) {
          width = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error("Canvas context error"));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      
      // Convert to JPEG with 0.8 quality to reduce payload size
      const mimeType = 'image/jpeg';
      const base64String = canvas.toDataURL(mimeType, 0.8);
      const data = base64String.split(',')[1];
      
      resolve({ data, mimeType });
      URL.revokeObjectURL(img.src);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(img.src);
      reject(e);
    };
    img.src = URL.createObjectURL(file);
  });
};

export const fileToGenerativePart = async (file: File): Promise<{ data: string; mimeType: string }> => {
  return compressImage(file);
};

// Helper to clean potential markdown code blocks from JSON response
const cleanJsonString = (text: string): string => {
  let clean = text.trim();
  if (clean.startsWith('```json')) {
    clean = clean.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (clean.startsWith('```')) {
    clean = clean.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return clean;
};

/**
 * Step 1: Analyze image and hallucinate 3 distinct vibe strategies.
 */
export async function generateVibeStrategies(
  fileBase64: string,
  mimeType: string,
  apiKey: string,
  userContext?: string
): Promise<VibeStrategy[]> {
  // Init Client dynamically
  const ai = new GoogleGenAI({ apiKey });
  const modelId = "gemini-3-pro-preview";

  let contextInstruction = "";
  if (userContext && userContext.trim().length > 0) {
    contextInstruction = `
    IMPORTANT - USER CONTEXT: "${userContext}"
    The user has explicitly requested the content to relate to: "${userContext}".
    Ensure ALL 3 strategies incorporate this context but approach it from different angles (e.g. emotional, humorous, aesthetic).
    `;
  }

  const prompt = `
    Analyze this image ${contextInstruction ? "and the user's context" : ""} to invent 3 distinct, creative, and authentic "storytelling angles" (plots) for a Xiaohongshu post.
    
    ${contextInstruction}
    
    The goal is to avoid direct marketing. We want "Implicit Marketing" - selling the mood, the moment, or the emotion.
    
    Create 3 strategies:
    1. **Emotional/Personal**: A plot about self-care, feelings, or a personal diary entry.
    2. **Social/Relatable**: A plot about relationships (boyfriend/friends), social anxiety, or showing off (flexing).
    3. **Abstract/Aesthetic**: A plot about the atmosphere, time of day, or a random poetic thought.
    
    Output JSON format with 'id', 'title' (max 6 chars), 'description' (max 15 chars), and 'emoji'.
    Language: Chinese (Simplified).
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          { inlineData: { mimeType, data: fileBase64 } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: STRATEGY_SCHEMA,
        temperature: 1.1 
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const cleanedText = cleanJsonString(text);
    return JSON.parse(cleanedText) as VibeStrategy[];

  } catch (error) {
    console.error("Strategy Generation Error:", error);
    // Fallback strategies if AI fails
    return [
      { id: 'fallback_1', title: '日常碎片', description: '记录生活中的小确幸', emoji: '✨' },
      { id: 'fallback_2', title: '心情日记', description: '此刻的真实感受', emoji: '📝' },
      { id: 'fallback_3', title: '氛围感', description: '沉浸在当下的美好', emoji: '🕯️' }
    ];
  }
}

/**
 * Step 2: Generate content stream for a specific persona based on the SELECTED STRATEGY.
 */
export async function* generatePersonaContentStream(
  fileBase64: string,
  mimeType: string,
  persona: Persona,
  strategy: VibeStrategy,
  apiKey: string
) {
  // Init Client dynamically
  const ai = new GoogleGenAI({ apiKey });
  const modelId = "gemini-3-pro-preview"; 

  const userPrompt = `
    [TASK: Xiaohongshu Copywriting]
    
    **SELECTED STRATEGY (PLOT)**: ${strategy.title} - ${strategy.description}
    **STRATEGY CONTEXT**: The user wants the post to be about: "${strategy.title}". 
    
    **PERSONA**: "${persona.name}" (${persona.tag}).
    **TONE**: ${persona.promptTone}
    
    **CRITICAL RULES (STRICT)**:
    1. **STRUCTURE**: You MUST output in this exact format using '###' separators:
       ### TITLE
       (Write a catchy title here, max 20 Chinese chars)
       ### CONTENT
       (Write the main post here, 5-30 Chinese chars)
       ### TAGS
       (Write 3-5 hashtags here)

    2. **LENGTH**: Content must be between **5 and 30 Chinese characters**. Short, punchy, real.
    3. **ZERO VISUAL DESCRIPTION**: Do NOT say "This is a red box". Say "Finally opened it."
    4. **NO MARKETING WORDS**: No "premium", "buy now", "recommend".
    5. **SAFETY**: No superstition/medical/financial advice.
    `;

  try {
    const responseStream = await ai.models.generateContentStream({
      model: modelId,
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: fileBase64 } },
          { text: userPrompt },
        ],
      },
      config: {
        systemInstruction: SYSTEM_PROMPT_TEMPLATE,
        temperature: 1.2,
      },
    });

    for await (const chunk of responseStream) {
      const text = chunk.text;
      if (text) {
        yield text;
      }
    }
  } catch (error) {
    console.error(`Gemini API Error for ${persona.id}:`, error);
    throw error;
  }
}