import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { db } from '@/lib/db';
import { retrieveEvidence, renderEvidence } from '@/lib/ai/grounding';
import { selectEvidence } from '@/lib/ai/chatSelector';
import { parseChatMessage } from '@/lib/ai/chatParser';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const schema = z.object({ message: z.string().trim().min(1).max(2000), history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) }).strict()).max(6).optional() }).strict();
export async function POST(request: NextRequest) {
  const respond = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store', ...(status === 429 ? { 'Retry-After': '600' } : {}) } });
  if (request.headers.get('origin') && request.headers.get('origin') !== request.nextUrl.origin) return respond({ success: false, error: 'Use this site to submit messages.' }, 403);
  if (!request.headers.get('content-type')?.includes('application/json')) return respond({ success: false, error: 'Send JSON.' }, 415);
  let body: unknown;
  try {
    const reader = request.body?.getReader(); if (!reader) return respond({ success: false, error: 'Message required.' }, 400);
    let length = 0; const chunks: Uint8Array[] = [];
    while (true) { const { value, done } = await reader.read(); if (done) break; length += value.byteLength; if (length > 16384) { await reader.cancel(); return respond({ success: false, error: 'Message is too large.' }, 413); } chunks.push(value); }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch { return respond({ success: false, error: 'Invalid JSON.' }, 400); }
  const input = schema.safeParse(body);
  if (!input.success) return respond({ success: false, error: 'Use a message of 1–2000 characters and at most six short history entries.' }, 400);
  const ip = process.env.NETLIFY ? request.headers.get('x-nf-client-connection-ip') || 'unknown' : request.ip || 'unknown';
  const windowStart = new Date(Math.floor(Date.now() / 600000) * 600000);
  const key = createHash('sha256').update(`chat:${windowStart.toISOString()}:${ip}`).digest('hex');
  try {
    const bucket = await db.reportRateLimit.upsert({ where: { key }, create: { key, count: 1, windowStart }, update: { count: { increment: 1 } } });
    if (bucket.count > 20) return respond({ success: false, error: 'Too many messages. Try again in ten minutes.' }, 429);
    await db.reportRateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86400000) } } });
  } catch { return respond({ success: false, error: 'Chat is temporarily unavailable. Please use the state guides and official portals.' }, 503); }
  const parsed = parseChatMessage(input.data.message);
  if (parsed.kind === 'small_talk' && parsed.smallTalkReply) {
    return respond({
      success: true,
      reply: parsed.smallTalkReply,
      sources: [],
      model: 'intent-parser',
      intent: parsed.smallTalkIntent,
    });
  }
  const retrievalQuery =
    parsed.kind === 'blocked_adversarial'
      ? input.data.message
      : parsed.cleanedQuery || input.data.message;
  const evidence = retrieveEvidence(retrievalQuery);
  try {
    const selected = await selectEvidence(retrievalQuery, evidence);
    return respond({
      success: true,
      ...renderEvidence(evidence, selected),
      model: selected === undefined ? 'verified-records' : 'gemini-evidence-selector',
    });
  } catch {
    return respond({
      success: true,
      ...renderEvidence(evidence),
      model: 'verified-records',
      notice: 'AI selection is unavailable. Showing retrieved platform records only.',
    });
  }
}
