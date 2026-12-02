const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { loadTs } = require('./load-ts.cjs');
const branchMapCjs = require('../src/lib/careers/branchCodeMap.cjs');
const branchMapTs = loadTs('src/lib/careers/branchCodeMap.ts');
const { verifyKarnatakaHashes, BASELINE_KARNATAKA_HASHES } = require('../scripts/check-karnataka-hashes.cjs');

const ROOT_DIR = path.resolve(__dirname, '..');

test('all 31 canonical engineering branch codes sync 1-to-1 with branchCodeMap and resolve identically in CJS & TS', () => {
  const branchesFile = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'src/data/careers/engineeringBranches.json'), 'utf8')
  );
  const canonicalCodes = branchesFile.items.map((b) => b.code).sort();
  assert.equal(canonicalCodes.length, 31);
  assert.deepEqual([...branchMapCjs.CANONICAL_BRANCH_CODES].sort(), canonicalCodes);
  assert.deepEqual([...branchMapTs.CANONICAL_BRANCH_CODES].sort(), canonicalCodes);

  for (const code of canonicalCodes) {
    const resCjs = branchMapCjs.resolveBranchCode(code);
    const resTs = branchMapTs.resolveBranchCode(code);
    assert.equal(resCjs.status, 'canonical', code);
    assert.equal(resCjs.canonicalCode, code);
    assert.equal(resCjs.rawCode, code);
    assert.deepEqual(resTs, resCjs, `TS/CJS mismatch for canonical ${code}`);
  }
});

test('all 68 distinct unknown Karnataka branch codes (730 occurrences) resolve cleanly with original raw code preserved', () => {
  const kaRaw = JSON.parse(
    fs.readFileSync(path.join(ROOT_DIR, 'src/data/institutions/engineering/karnataka.json'), 'utf8')
  );
  const kaColleges = Array.isArray(kaRaw) ? kaRaw : kaRaw.items || [];
  assert.equal(kaColleges.length, 185);

  const nonCanonicalCodesSeen = new Set();
  let nonCanonicalOccurrences = 0;

  for (const college of kaColleges) {
    for (const course of college.courses || []) {
      const rawCode = course.branchCode;
      assert.ok(rawCode, `Missing branchCode on ${college.id}/${course.id}`);
      const resCjs = branchMapCjs.resolveBranchCode(rawCode, course.name);
      const resTs = branchMapTs.resolveBranchCode(rawCode, course.name);

      assert.notEqual(resCjs.status, 'unknown', `Unmapped code ${rawCode} on ${college.id}/${course.id} (${course.name})`);
      assert.equal(resCjs.rawCode, rawCode, 'Original raw branchCode must be preserved');
      assert.deepEqual(resTs, resCjs, `TS/CJS mismatch for ${rawCode} (${course.name})`);

      if (resCjs.status !== 'canonical') {
        nonCanonicalCodesSeen.add(rawCode);
        nonCanonicalOccurrences++;
      }
      if (resCjs.canonicalCode) {
        assert.ok(branchMapCjs.CANONICAL_BRANCH_CODES.has(resCjs.canonicalCode));
      }
    }
  }

  assert.equal(nonCanonicalCodesSeen.size, 68);
  assert.equal(nonCanonicalOccurrences, 730);
});

test('aliases, non-engineering CET programs, and explicit shifted E* rows behave deterministically', () => {
  const cs = branchMapCjs.resolveBranchCode('CS', 'Computers Science And Engineering');
  assert.equal(cs.status, 'alias');
  assert.equal(cs.canonicalCode, 'CSE');
  assert.equal(cs.rawCode, 'CS');

  const bk = branchMapCjs.resolveBranchCode('BK', 'B TECH IN ENERGY ENGINEERING');
  assert.equal(bk.status, 'alias');
  assert.equal(bk.canonicalCode, 'EEE');

  for (const code of ['AR', 'DG', 'YM', 'YQ', 'YR', 'YS']) {
    const res = branchMapCjs.resolveBranchCode(code);
    assert.equal(res.status, 'non-engineering');
    assert.equal(res.canonicalCode, null);
    assert.equal(res.rawCode, code);
    assert.equal(branchMapTs.isNonEngineeringProgramCode(code), true);
  }

  const shiftedEng = branchMapCjs.resolveBranchCode('E00', 'Civil Engineering');
  assert.equal(shiftedEng.status, 'shifted');
  assert.equal(shiftedEng.rawCode, 'E00');
  assert.equal(shiftedEng.canonicalCode, 'CIVIL');
  assert.ok(shiftedEng.sourceQuirk.includes('shifted'));

  const shiftedArch = branchMapCjs.resolveBranchCode('E03', 'Architecture');
  assert.equal(shiftedArch.status, 'shifted');
  assert.equal(shiftedArch.resolutionKind, 'non-engineering');
  assert.equal(shiftedArch.programCode, 'AR');
  assert.equal(shiftedArch.canonicalCode, null);

  assert.equal(branchMapTs.isShiftedCollegeCodePrefix('E05'), true);
  assert.equal(branchMapTs.isShiftedCollegeCodePrefix('E99'), false);
});

test('unknown bogus codes and unmapped shifted course names fail loudly in both CJS and TS', () => {
  for (const [code, name] of [
    ['FAKE99', 'Fake Engineering'],
    ['E99', 'Computers Science And Engineering'],
    ['E00', 'Unapproved Novel Course Name'],
    ['', 'Civil Engineering'],
  ]) {
    const resCjs = branchMapCjs.resolveBranchCode(code, name);
    const resTs = branchMapTs.resolveBranchCode(code, name);
    assert.equal(resCjs.status, 'unknown', `Expected unknown for ${code}/${name}`);
    assert.equal(resTs.status, 'unknown', `Expected unknown in TS for ${code}/${name}`);
    assert.throws(() => branchMapCjs.assertValidBranchCode(code, name));
    assert.throws(() => branchMapTs.assertValidBranchCode(code, name));
  }
});

test('all 10 frozen Karnataka institution datasets match SHA-256 baseline hashes', () => {
  const outcome = verifyKarnatakaHashes(ROOT_DIR);
  assert.equal(outcome.ok, true, outcome.errors.join('; '));
  assert.equal(Object.keys(outcome.results).length, 10);
  assert.equal(Object.keys(BASELINE_KARNATAKA_HASHES).length, 10);
  for (const [cat, info] of Object.entries(outcome.results)) {
    assert.equal(info.match, true, `Hash mismatch for ${cat}`);
  }
});
