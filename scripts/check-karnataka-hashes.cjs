#!/usr/bin/env node
/**
 * scripts/check-karnataka-hashes.cjs
 *
 * Verifies byte-for-byte immutability of all 10 frozen Karnataka institution datasets
 * under src/data/institutions/<category>/karnataka.json against the authoritative
 * SHA-256 baseline manifest (embedded for clean CI checkouts and cross-checked
 * against data-staging/reports/baseline-ka-hashes.json when present locally).
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT_DIR = path.resolve(__dirname, '..');
const INSTITUTIONS_DIR = path.join(ROOT_DIR, 'src', 'data', 'institutions');
const STAGING_BASELINE_PATH = path.join(
  ROOT_DIR,
  'data-staging',
  'reports',
  'baseline-ka-hashes.json'
);

const BASELINE_KARNATAKA_HASHES = Object.freeze({
  'agriculture-veterinary': 'f0c7920fb4d79008d9f749be5bb65396c72f4f6c5908ae49e5ebed6075021ea6',
  architecture: '7782777a4a64854c241faeb46fc44d599e6a972d64f7c9ba3b03db3dba8ae748',
  'arts-science-commerce': '0c90b01af4d7149bc925ba258499afae8d483b2f10e697d67f6b017e3ebce8fa',
  bba: 'a35a92bd19285588961fa3f6d51297367fbae5c62f0d1346ff5d8c14de570dd3',
  engineering: '6cd770b92f63fc72d61207a8fc0984b2d4ac29ceb5dae17776f700345c7b2924',
  law: 'c5491317ec2a54dda42fecc55db890011612424412dba12c7e76f3ae2382aa4a',
  mba: '9b2d7de727b84979f716454940807849b5e9a0ed9b40cc71bb32101ee7035b99',
  medical: '2b9f26f6ba8e7c18bc9e916b6a7f0a7023d8d13d95a809dc67f8593a6044df7c',
  polytechnic: '3e22d6f6fdac2f534655f0bf9f9302ccd0bfc72e15be9aaf7145d704f7db8151',
  puc: 'ccdd852b20ed7b9d7d3096732ed904992ef85cd860a39dbc55d6a286b56b2c75',
});

function computeSha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function verifyKarnatakaHashes(rootDir = ROOT_DIR) {
  const instDir = path.join(rootDir, 'src', 'data', 'institutions');
  const stagingBaselinePath = path.join(
    rootDir,
    'data-staging',
    'reports',
    'baseline-ka-hashes.json'
  );

  const errors = [];
  const results = {};

  if (fs.existsSync(stagingBaselinePath)) {
    const stagingBaseline = JSON.parse(fs.readFileSync(stagingBaselinePath, 'utf8'));
    const embeddedKeys = Object.keys(BASELINE_KARNATAKA_HASHES).sort();
    const stagingKeys = Object.keys(stagingBaseline).sort();
    if (JSON.stringify(embeddedKeys) !== JSON.stringify(stagingKeys)) {
      errors.push(
        `Staging baseline keys (${stagingKeys.join(', ')}) differ from canonical manifest (${embeddedKeys.join(', ')})`
      );
    }
    for (const cat of embeddedKeys) {
      if (stagingBaseline[cat] !== BASELINE_KARNATAKA_HASHES[cat]) {
        errors.push(
          `Staging baseline mismatch for ${cat}: expected ${BASELINE_KARNATAKA_HASHES[cat]}, got ${stagingBaseline[cat]}`
        );
      }
    }
  }

  if (!fs.existsSync(instDir)) {
    errors.push(`Institutions directory not found: ${instDir}`);
    return { ok: false, errors, results, checkedStagingBaseline: fs.existsSync(stagingBaselinePath) };
  }

  const liveCategories = fs
    .readdirSync(instDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((cat) => fs.existsSync(path.join(instDir, cat, 'karnataka.json')))
    .sort();

  const expectedCategories = Object.keys(BASELINE_KARNATAKA_HASHES).sort();

  for (const cat of expectedCategories) {
    const filePath = path.join(instDir, cat, 'karnataka.json');
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing frozen Karnataka dataset: src/data/institutions/${cat}/karnataka.json`);
      continue;
    }
    const actual = computeSha256(filePath);
    const expected = BASELINE_KARNATAKA_HASHES[cat];
    results[cat] = { actual, expected, match: actual === expected };
    if (actual !== expected) {
      errors.push(
        `SHA-256 mismatch for src/data/institutions/${cat}/karnataka.json: expected ${expected}, got ${actual}`
      );
    }
  }

  for (const cat of liveCategories) {
    if (!Object.hasOwn(BASELINE_KARNATAKA_HASHES, cat)) {
      errors.push(`Unexpected Karnataka shard found outside canonical 10 categories: ${cat}/karnataka.json`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    results,
    checkedStagingBaseline: fs.existsSync(stagingBaselinePath),
  };
}

if (require.main === module) {
  console.log('--- Checking Frozen Karnataka Institution SHA-256 Hashes ---');
  const outcome = verifyKarnatakaHashes(ROOT_DIR);
  console.log(
    `[Source] Canonical 10-file SHA-256 manifest${
      outcome.checkedStagingBaseline
        ? ' + data-staging/reports/baseline-ka-hashes.json cross-check'
        : ' (data-staging absent; clean checkout mode)'
    }`
  );

  for (const [cat, info] of Object.entries(outcome.results)) {
    const marker = info.match ? '✔' : '✖';
    console.log(`  ${marker} ${cat.padEnd(24)} ${info.actual}`);
  }

  if (!outcome.ok) {
    console.error('\n❌ Karnataka hash verification FAILED:');
    outcome.errors.forEach((err) => console.error(`  - ${err}`));
    process.exit(1);
  }

  console.log('\n✅ All 10 Karnataka institution datasets match canonical SHA-256 baseline hashes.\n');
}

module.exports = {
  BASELINE_KARNATAKA_HASHES,
  computeSha256,
  verifyKarnatakaHashes,
};
