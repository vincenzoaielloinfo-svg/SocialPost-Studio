import { GoogleGenAI } from "@google/genai";
import { Platform } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateCaption = async (
  platform: Platform,
  topic: string,
  tone: string
): Promise<string> => {
  try {
    const prompt = `
      Agisci come un esperto social media manager.
      Scrivi una didascalia coinvolgente per un post su ${platform}.
      
      Argomento: ${topic}
      Tono: ${tone}
      Lingua: Italiano
      
      Includi emoji pertinenti e 3-5 hashtag rilevanti alla fine.
      Non aggiungere testo introduttivo, fornisci solo il contenuto della didascalia.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "";
  } catch (error) {
    console.error("Errore generazione caption:", error);
    throw error;
  }
};

export const generateImage = async (prompt: string, aspectRatio: string = "1:1"): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio,
        }
      }
    });

    // Extract image from response parts
    if (response.candidates && response.candidates.length > 0) {
      const parts = response.candidates[0].content?.parts || [];
      for (const part of parts) {
        // Sometimes mimeType might be missing, but inlineData is the key
        if (part.inlineData) {
          const mimeType = part.inlineData.mimeType || 'image/png';
          return `data:${mimeType};base64,${part.inlineData.data}`;
        }
      }
      
      // If no image found, check if there is text (e.g. refusal message)
      const textPart = parts.find(p => p.text);
      if (textPart && textPart.text) {
         console.warn("L'AI ha risposto con testo invece di immagine:", textPart.text);
         throw new Error(`L'AI non ha generato l'immagine: "${textPart.text}"`);
      }
    }
    
    console.warn("Risposta AI completa:", JSON.stringify(response, null, 2));
    throw new Error("L'AI non ha restituito un'immagine valida. Prova a riformulare il prompt o semplificarlo.");
  } catch (error: any) {
    console.error("Errore generazione immagine:", error);
    throw new Error(error.message || "Errore sconosciuto durante la generazione");
  }
};