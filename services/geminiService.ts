
import { GoogleGenAI } from "@google/genai";

export async function getNewYearBlessing(levelName: string) {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `User just completed level "${levelName}" in a game called "Horse a Horse" (马了个马) themed for Year of the Horse. 
      Write a short, encouraging 2-sentence Chinese New Year blessing starting with "祝你..." and including a horse-related pun or idiom. 
      Return as plain text.`,
    });
    return response.text || "祝你马到成功，万事如意！";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "祝你马到成功，万事如意！";
  }
}
