import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { db } from '@/lib/db';
import { reportSchema, combineReportSuggestion } from '@/lib/validation/report';

export const dynamic = 'force-dynamic';
const WINDOW_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'Submit reports from this site.' }, { status: 403 });
  }
  if (!request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ error: 'Send JSON.' }, { status: 415 });
  }
  // Read at most 8 KiB, including chunked requests without Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return NextResponse.json({ error: 'Report is required.' }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let length = 0;
  let body: unknown;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 8192) {
        await reader.cancel();
        return NextResponse.json({ error: 'Report is too large.' }, { status: 413 });
      }
      chunks.push(value);
    }
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Check the report fields and consent.', fields: parsed.error.flatten().fieldErrors }, { status: 400 });

  // Netlify overwrites this header. Other hosts must set request.ip through a trusted proxy.
  // Never trust a caller-supplied X-Forwarded-For value; unknown clients share a bucket.
  const ip = process.env.NETLIFY ? request.headers.get('x-nf-client-connection-ip') || 'unknown' : request.ip || 'unknown';
  const windowStart = new Date(Math.floor(Date.now() / WINDOW_MS) * WINDOW_MS);
  const key = createHash('sha256').update(`reports:${windowStart.toISOString()}:${ip}`).digest('hex');
  try {
    // Atomic database increment works across serverless instances; no IP is stored.
    const bucket = await db.reportRateLimit.upsert({
      where: { key }, create: { key, count: 1, windowStart }, update: { count: { increment: 1 } },
    });
    if (bucket.count > 5) return NextResponse.json({ error: 'Too many reports. Try again in ten minutes.' }, { status: 429, headers: { 'Retry-After': '600' } });
    await db.reportRateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
    const { consent, contact, evidenceUrl, suggestedValue, ...rest } = parsed.data;
    const combinedValue = combineReportSuggestion(suggestedValue, evidenceUrl);
    const report = await db.dataReport.create({
      data: {
        ...rest,
        suggestedValue: combinedValue,
        contact: contact || null,
        consentAt: new Date(),
      },
      select: { id: true },
    });
    return NextResponse.json({ id: report.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Your report was not saved. Please try again later.' }, { status: 503 });
  }
}
