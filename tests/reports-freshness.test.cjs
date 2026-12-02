const { test } = require('node:test');
const assert = require('node:assert/strict');
const { NextRequest } = require('next/server');
const { loadTs } = require('./load-ts.cjs');
const { runFreshnessAudit } = require('../scripts/audit-freshness.cjs');

test('report validation accepts optional official evidenceUrl, rejects unsafe schemes, and formats payload cleanly', () => {
  const { reportSchema, combineReportSuggestion } = loadTs('src/lib/validation/report.ts');
  const base = {
    entityType: 'institution',
    entityId: 'eng-mh-001',
    field: 'fees',
    suggestedValue: 'Official fee notification states ₹1,20,000 per year.',
    consent: true,
  };

  assert.equal(reportSchema.safeParse({ ...base, evidenceUrl: 'https://iitb.ac.in/fees' }).success, true);
  assert.equal(reportSchema.safeParse({ ...base, evidenceUrl: '' }).success, true);
  assert.equal(reportSchema.safeParse({ ...base, evidenceUrl: 'javascript:alert(1)' }).success, false);
  assert.equal(reportSchema.safeParse({ ...base, evidenceUrl: 'ftp://example.com/file' }).success, false);

  const combined = combineReportSuggestion('Updated intake is 120', 'https://nmc.org.in/list');
  assert.ok(combined.includes('Updated intake is 120'));
  assert.ok(combined.includes('Official evidence: https://nmc.org.in/list'));
  assert.ok(combineReportSuggestion('A'.repeat(2000), 'https://nmc.org.in/list').length <= 2000);
});

test('admin report PATCH requires ADMIN session and appends moderation resolution trail safely', async () => {
  let activeSession = null;
  let updatedData = null;

  const { PATCH } = loadTs('src/app/api/admin/reports/[id]/route.ts', {
    'next-auth': { getServerSession: async () => activeSession },
    '@/lib/auth': { authOptions: {} },
    '@/lib/db': {
      db: {
        dataReport: {
          findUnique: async () => ({ suggestedValue: 'Fees need update' }),
          update: async ({ data }) => {
            updatedData = data;
            return { id: 'rep-1', ...data };
          },
        },
      },
    },
  });

  const makeReq = (body) =>
    new NextRequest('https://example.test/api/admin/reports/rep-1', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  assert.equal((await PATCH(makeReq({ status: 'resolved' }), { params: { id: 'rep-1' } })).status, 401);

  activeSession = { user: { role: 'USER', email: 'student@example.test' } };
  assert.equal((await PATCH(makeReq({ status: 'resolved' }), { params: { id: 'rep-1' } })).status, 403);

  activeSession = { user: { role: 'ADMIN', email: 'admin@eduselect.test' } };
  const okRes = await PATCH(
    makeReq({ status: 'resolved', resolutionNote: 'Verified against official portal' }),
    { params: { id: 'rep-1' } }
  );
  assert.equal(okRes.status, 200);
  assert.equal(updatedData.status, 'resolved');
  assert.ok(updatedData.suggestedValue.includes('[Moderation '));
  assert.ok(updatedData.suggestedValue.includes('Verified against official portal'));
});

test('freshness audit returns complete institution, state, calendar, scholarship, and historical stats', () => {
  const report = runFreshnessAudit();
  assert.ok(report.institutions.total >= 26904);
  assert.equal(report.stateProfiles.states, 28);
  assert.ok(report.scholarships.total > 0);
  assert.ok(report.historicalDatasets.kcetHistoricalRows > 1000);
  assert.equal(report.historicalDatasets.kcetVerificationStatus, 'unverified_historical_reference');
});
