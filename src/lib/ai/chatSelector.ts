import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT, type Evidence } from './grounding';
import { reserveChatBudget } from './chatBudget';

export async function selectEvidence(question: string, evidence: Evidence[]): Promise<string | undefined> {
  if (!process.env.GEMINI_API_KEY || evidence.length === 0) return undefined;
  const contents = JSON.stringify({
    question,
    records: evidence.map(({ id, title, scope, tier, text }) => ({
      id,
      title,
      scope,
      tier: tier || 'official_verified',
      text,
    })),
  });
  if (!await reserveChatBudget(Buffer.byteLength(contents + SYSTEM_PROMPT, 'utf8'))) return undefined;
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const result = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents, config: {
    systemInstruction: SYSTEM_PROMPT, responseMimeType: 'application/json', maxOutputTokens: 512,
    temperature: 0, thinkingConfig: { thinkingBudget: 0 }, abortSignal: AbortSignal.timeout(12000),
    httpOptions: { timeout: 12000, retryOptions: { attempts: 1 } },
  } });
  return result.text || '[]';
}
