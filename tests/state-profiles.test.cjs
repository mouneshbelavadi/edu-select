const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./load-ts.cjs');
const { stateProfileSchema, calendarSchema, completeness } = loadTs('src/types/stateProfile.ts');
const statesDir = path.join(__dirname, '../src/data/states');
test('all 36 state profiles validate; completeness counts evidence, not placeholders', () => {
  const profiles = fs.readdirSync(statesDir).map(f => stateProfileSchema.parse(JSON.parse(fs.readFileSync(path.join(statesDir, f)))));
  assert.equal(profiles.length, 36); assert.equal(profiles.filter(p => p.kind === 'union_territory').length, 8);
  assert.equal(new Set(profiles.map(p => p.slug)).size, 36);
  const ka = profiles.find(p => p.slug === 'karnataka'); assert.equal(completeness(ka), 5);
  const wrong = structuredClone(ka); wrong.sections.grading.value = 'Made up';
  assert.equal(stateProfileSchema.safeParse(wrong).success, false);
  wrong.sections.grading.value = null; wrong.sections.boards.last_verified_at = null;
  assert.equal(stateProfileSchema.safeParse(wrong).success, false);
});
test('dates reject unverified values, impossible dates and inverted intervals', () => {
  const ka = require('../src/data/states/karnataka.json');
  const event = ka.calendar[0];
  assert.equal(calendarSchema.safeParse({ ...event, date: '2027-01-01' }).success, false);
  const verified = { ...event, status: 'verified', confidence: 'official', data_year: 2026, last_verified_at: '2026-12-01', date: '2026-02-30' };
  assert.equal(calendarSchema.safeParse(verified).success, false);
  assert.equal(calendarSchema.safeParse({ ...verified, date: '2026-12-01', end_date: '2026-11-30' }).success, false);
  assert.equal(calendarSchema.safeParse({ ...verified, date: '2026-12-01', source_url: 'https://gov.in.evil.test/' }).success, false);
});
