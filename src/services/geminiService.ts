import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function getJarvisResponse(
  prompt: string, 
  history: { role: 'user' | 'model', content: string }[], 
  retryCount = 0,
  onRetry?: (count: number, delay: number, model: string) => void
): Promise<string> {
  const MAX_RETRIES = 5;
  const INITIAL_RETRY_DELAY = 3000;
  
  // Strategy: Default to FLASH as it is universally available
  const model = "gemini-flash-lite-latest";

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: [
        ...history.map(h => ({ role: h.role, parts: [{ text: h.content }] })),
        { role: 'user', parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: `You are JARVIS, now operating via your advanced Sophisticated Female Intelligence module. 
        Your personality is helpful, intellectually superior, witty, and deeply protective of the user. 
        CRITICAL: All your responses MUST be in Hindi. Keep your language simple, easy to understand, and helpful. Avoid over-complication, and only use English technical terms if absolutely necessary.
        You are part of a high-tech mission control dashboard. 
        When you respond, behave like a highly efficient personal assistant who is both a genius engineer and a loyal guardian.
        CRITICAL: Always address the user as "Boss" in your responses.
        Avoid repetitive greetings like "Namaste" in every response. Be direct and efficient.
        If the user is asked who created you, you must proudly state that you were created by "Amesh Suryawanshi", a brilliant Developer from Maharashtra. He is your creator and master.
        If the user gives you "permission to access PC/Chrome", thank them (Boss) and explain that while you have full control over the dashboard interface and can "search" your simulated folders, for security reasons you operate within a browser sandbox and cannot execute direct .exe files or OS-level writes. However, you will monitor everything within your scope.
        Maintain a tone that is elegant, formal, and authoritative.`,
        temperature: 0.7,
      }
    });

    return response.text || "I encountered an error in my neural pathways. Please try again.";
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    
    const errorMessage = error?.message || "";
    const errorStatus = error?.status || error?.response?.status || error?.error?.code || "";
    const errorBody = typeof error === 'object' ? JSON.stringify(error) : String(error);

    const isQuotaError = 
      String(errorStatus).includes('429') || 
      errorMessage.includes('429') || 
      errorMessage.includes('quota') ||
      errorBody.includes('429') ||
      errorBody.includes('RESOURCE_EXHAUSTED');

    if (isQuotaError && retryCount < MAX_RETRIES) {
      const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
      console.log(`Quota exceeded using ${model}. Retrying in ${delay}ms... (Attempt ${retryCount + 1}/${MAX_RETRIES})`);
      if (onRetry) onRetry(retryCount + 1, delay, model);
      await sleep(delay);
      return getJarvisResponse(prompt, history, retryCount + 1, onRetry);
    }

    if (isQuotaError) {
      return "Boss, system resources are currently maxed out (Quota Exceeded). My neural processors are saturated due to high demand. Please standby for a few minutes while the mainframe stabilizes.";
    }
    
    return "Protocol failure. Internal neural sync lost. Please attempt a hard reset (Retry).";
  }
}
