const { test } = require('node:test');
const assert = require('node:assert/strict');
const { NextRequest } = require('next/server');
const { loadTs } = require('./load-ts.cjs');
const { reportSchema } = loadTs('src/lib/validation/report.ts');
const valid = { entityType: 'state', entityId: 'karnataka', field: 'documents', suggestedValue: 'Please review the official notice.', consent: true };
test('reports require consent, bounded fields and optional valid email; reject status injection', () => {
  assert.equal(reportSchema.safeParse(valid).success, true);
  for (const change of [{ consent: false }, { contact: 'bad' }, { suggestedValue: 'a'.repeat(2001) }, { entityId: '' }, { status: 'approved' }, { entityType: 'user' }]) assert.equal(reportSchema.safeParse({ ...valid, ...change }).success, false);
});
test('report route enforces body bounds, database rate limit and truthful storage status', async () => {
  let count = 0; const stored = [];
  const { POST } = loadTs('src/app/api/reports/route.ts', { '@/lib/db': { db: {
    reportRateLimit: { upsert: async () => ({ count: ++count }), deleteMany: async () => ({ count: 0 }) },
    dataReport: { create: async ({ data }) => { stored.push(data); return { id: 'test-id' }; } },
  } } });
  const req = (body, headers = {}) => new NextRequest('https://example.test/api/reports', { method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers } });
  assert.equal((await POST(req('{'))).status, 400);
  assert.equal((await POST(req('x'.repeat(8193)))).status, 413);
  assert.equal((await POST(req(JSON.stringify(valid), { origin: 'https://evil.test' }))).status, 403);
  assert.equal((await POST(req('{}', { 'Content-Type': 'text/plain' }))).status, 415);
  for (let i = 0; i < 5; i++) assert.equal((await POST(req(JSON.stringify(valid)))).status, 201);
  const limited = await POST(req(JSON.stringify(valid)));
  assert.equal(limited.status, 429); assert.equal(limited.headers.get('Retry-After'), '600');
  assert.equal(stored.length, 5); assert.equal(stored[0].contact, null); assert.ok(stored[0].consentAt instanceof Date);
  const unavailable = loadTs('src/app/api/reports/route.ts', { '@/lib/db': { db: { reportRateLimit: { upsert: async () => { throw new Error('offline'); } } } } });
  assert.equal((await unavailable.POST(req(JSON.stringify(valid)))).status, 503);
});
