const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

let geminiApiKey: string | null = import.meta.env.VITE_GEMINI_API_KEY || null;

export function setGeminiApiKey(key: string) {
  geminiApiKey = key;
}

export function getGeminiApiKey(): string | null {
  return geminiApiKey;
}

export async function askGemini(question: string): Promise<string> {
  if (!geminiApiKey) {
    return '⚠️ Please set your Gemini API key in the .env file or in the settings panel to use this feature. You can get a key from https://aistudio.google.com/apikey';
  }

  const systemPrompt = `You are a knowledgeable movie expert assistant. Answer movie-related questions accurately and concisely. 
You can answer about:
- Movie release dates
- Movie stories and plots
- Cast and crew information
- Box office collections
- Reviews and ratings
- Current trending movies
- Any movie-related queries

Keep answers informative but concise (2-3 paragraphs max). If you don't know something, say so honestly.`;

  try {
    const res = await fetch(`${GEMINI_API_URL}?key=${geminiApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: `${systemPrompt}\n\nUser question: ${question}` }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini API error: ${err}`);
    }

    const data = await res.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate an answer.';
  } catch (error) {
    console.error('Gemini API error:', error);
    return 'Sorry, there was an error connecting to the AI service. Please check your API key and try again.';
  }
}
