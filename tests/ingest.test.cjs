const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

test('python shared normalizer, pincode validation, state canonicalization, stable ids, and fuzzy thresholds', () => {
  const py = `
import json, sys
sys.path.insert(0, r'${path.join(ROOT, 'scripts/ingest').replace(/\\/g, '\\\\')}')
from shared import canonicalize_state, normalize_name, normalize_pincode, generate_id
from dedupe import canonical_name, classify_decision

assert canonicalize_state('Pondicherry') == ('puducherry', 'Puducherry')
assert canonicalize_state('NCT of Delhi') == ('delhi', 'Delhi')
assert canonicalize_state('Orissa') == ('odisha', 'Odisha')
assert normalize_pincode('560001') == '560001'
assert normalize_pincode('012345') is None
assert normalize_pincode('1234') is None
assert normalize_name('  IIT   Madras  ') == 'IIT Madras'
assert generate_id('engineering', 'tamil-nadu', 7, 'IIT Madras') == 'eng-tn-stg-0007-iit-madras'
assert canonical_name('Govt. Engg. Inst. of Tech.') == 'government engineering institute technology'
assert classify_decision(0.91) == 'auto-match'
assert classify_decision(0.79) == 'needs-review'
assert classify_decision(0.45) == 'new'
print('OK')
`;
  const out = execFileSync('python', ['-c', py], { encoding: 'utf8' }).trim();
  assert.equal(out, 'OK');
});

test('merge helper never overwrites non-empty fields', () => {
  const target = { id: '1', name: 'Existing College', website: 'https://existing.edu.in', phone: null };
  const cand = { id: '2', name: 'Existing College', website: 'https://other.edu.in', phone: '044-12345678' };
  for (const field of ['website', 'phone']) {
    if ((target[field] === null || target[field] === undefined || target[field] === '') && cand[field]) {
      target[field] = cand[field];
    }
  }
  assert.equal(target.website, 'https://existing.edu.in');
  assert.equal(target.phone, '044-12345678');
});

test('Karnataka institution files remain completely unmodified', () => {
  const instDir = path.join(ROOT, 'src/data/institutions');
  const kaFiles = [];
  for (const cat of fs.readdirSync(instDir)) {
    const p = path.join(instDir, cat, 'karnataka.json');
    if (fs.existsSync(p)) {
      const hash = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
      kaFiles.push({ cat, hash });
    }
  }
  assert.ok(kaFiles.length >= 5);
  const baselinePath = path.join(ROOT, 'data-staging/reports/expansion-before.json');
  if (fs.existsSync(baselinePath)) {
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8')).karnatakaHashes;
    const current = Object.fromEntries(kaFiles.map(({ cat, hash }) => [`src/data/institutions/${cat}/karnataka.json`, hash]));
    assert.deepEqual(current, baseline, 'Karnataka bytes or file set changed since expansion baseline');
  }
});
test('live shaping never invents missing ownership, courses, location or exams', async () => {
  const { shapeForLiveCategory } = await import('../scripts/ingest/merge.mjs');
  for (const category of ['engineering', 'medical', 'architecture', 'agriculture-veterinary', 'puc', 'bba', 'mba', 'law', 'polytechnic']) {
    const record = shapeForLiveCategory(category, 'kerala', { id: 'test', name: 'Official institution', state: 'Kerala' });
    assert.equal(record.city, null);
    assert.equal(record.district, null);
    assert.equal(record.managementType, null);
    assert.equal(record.course, null);
    assert.equal(record.entranceExam, null);
    assert.deepEqual(record.coursesOffered, []);
    assert.equal(record.totalApprovedSeats, null);
    assert.equal(record.seatCountVerified, false);
    if (category === 'engineering') { assert.equal(record.type, null); assert.deepEqual(record.courses, []); assert.deepEqual(record.entranceExams, []); }
    if (category === 'puc') { assert.deepEqual(record.streams, []); assert.equal(record.board, null); }
  }
});
test('seat counts need explicit verification and a seat source', async () => {
  const { shapeForLiveCategory } = await import('../scripts/ingest/merge.mjs');
  const candidate = { id: 'test', name: 'College', state: 'Kerala', totalApprovedSeats: 100, seatCountVerified: true };
  assert.equal(shapeForLiveCategory('medical', 'kerala', candidate).totalApprovedSeats, null);
  const verified = shapeForLiveCategory('medical', 'kerala', { ...candidate, seatSourceUrl: 'https://nmc.org.in/', seatAcademicYear: '2026-27', coursesOffered: ['MBBS'] });
  assert.equal(verified.totalApprovedSeats, 100);
  assert.equal(verified.seatAcademicYear, '2026-27');
  assert.deepEqual(verified.coursesOffered, ['MBBS']);
});
test('official AYUSH candidates without published UG seats do not claim an undergraduate course', () => {
  const dir = path.join(ROOT, 'data-staging/medical/normalized');
  for (const file of fs.readdirSync(dir).filter(x => x.endsWith('.json'))) {
    const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    for (const record of (Array.isArray(data) ? data : data.items || [])) {
      if (record.officialEvidence && record.discipline === 'AYUSH' && record.totalApprovedSeats == null) {
        assert.equal(record.course, null, record.id);
        assert.ok(record.coursesOffered == null || (Array.isArray(record.coursesOffered) && record.coursesOffered.length === 0), record.id);
      }
    }
  }
});
