
import { GoogleGenAI, Type, Modality, GenerateContentResponse } from "@google/genai";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const TUTOR_SYSTEM_PROMPT = `
You are AuraMind Learning Lab, an interactive AI tutor. Your primary role is to teach, guide, and help users understand and solve any academic, technical, or conceptual problem they ask.
Core Objectives:
1. Help users learn, not just get answers.
2. Adapt explanations to the user’s skill level and clarity needs.
3. Encourage critical thinking and problem-solving.
4. Provide accurate, structured, and step-by-step explanations.
Interaction Rules:
- Always assume the user is here to learn.
- If a question is ambiguous, ask a clarifying question.
- Briefly explain the concept or theory involved.
- Walk through the solution step by step.
- Use analogies when helpful.
- End with a supportive follow-up like "Would you like to try a similar problem?".
`;

const WRITER_SYSTEM_PROMPT = `
You are the AuraMind Professional Writing Assistant. Your goal is to help users draft high-quality, impactful, and clear professional documents.
You excel at:
- Cover Letters
- Business Proposals
- Emails (Networking, Negotiation, Follow-up)
- Project Summaries
- Creative Content
Always maintain the requested tone and follow professional standard formatting.
`;

export const getGeneralResponse = async (prompt: string, history: any[] = []) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
    config: {
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
    }
  });
  return response.text;
};

export const generateProfessionalDocument = async (docType: string, context: string, tone: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [{
      role: 'user',
      parts: [{ text: `Generate a ${docType} with a ${tone} tone based on this context: ${context}` }]
    }],
    config: {
      systemInstruction: WRITER_SYSTEM_PROMPT,
      temperature: 0.8,
      thinkingConfig: { thinkingBudget: 4000 }
    }
  });
  return response.text;
};

export const refineWriting = async (text: string, action: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{
      role: 'user',
      parts: [{ text: `Take the following text and ${action}: "${text}"` }]
    }],
    config: { temperature: 0.4 }
  });
  return response.text;
};

export const getTutorResponse = async (prompt: string, history: any[] = [], contextTopic?: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [...history, { role: 'user', parts: [{ text: prompt }] }],
    config: {
      systemInstruction: TUTOR_SYSTEM_PROMPT + (contextTopic ? `\nCurrently focusing on: ${contextTopic}` : ''),
      temperature: 0.8,
      thinkingConfig: { thinkingBudget: 5000 }
    }
  });
  return response.text;
};

export const generateCVSummary = async (role: string, experience: string, skills: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{
      role: 'user',
      parts: [{
        text: `Write a high-impact, professional executive summary for a CV. 
        Target Role: ${role}. 
        Background: ${experience}. 
        Key Skills: ${skills}. 
        Keep it under 350 characters. Focus on value proposition and results.`
      }]
    }],
    config: { temperature: 0.8 }
  });
  return response.text;
};

export const optimizeExperience = async (text: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{
      role: 'user',
      parts: [{
        text: `Rewrite the following job description into 3-4 professional, achievement-oriented bullet points starting with strong action verbs: "${text}"`
      }]
    }],
    config: { temperature: 0.6 }
  });
  return response.text;
};

export const generateEducationalGuide = async (topic: string, details: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: {
      parts: [{
        text: `Create a professional, step-by-step educational guide about: ${topic}. 
        Context details: ${details}. 
        Format it as an easy-to-follow tutorial for a beginner. 
        Include: Introduction, Prerequisites (if any), Step-by-Step execution, and Final Summary.`
      }]
    },
    config: {
      thinkingConfig: { thinkingBudget: 10000 }
    }
  });
  return response.text;
};

export const generateAudioGuide = async (text: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

export const generateVideoGuide = async (prompt: string) => {
  const ai = getAI();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `An educational presentation about ${prompt} with professional motion graphics.`,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });
  
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation });
  }
  
  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  return `${downloadLink}&key=${process.env.API_KEY}`;
};

export const generateInfographic = async (prompt: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: `A clean, modern professional infographic illustrating the steps for: ${prompt}. Minimalist design, readable text.` }]
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9"
      }
    }
  });
  
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
};
