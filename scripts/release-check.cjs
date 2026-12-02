#!/usr/bin/env node
/**
 * scripts/release-check.cjs
 *
 * Single Release-Check CLI for EduSelect.
 * Runs all integrity, schema, static-analysis, test, and build gates in order:
 *   1. Karnataka SHA-256 hash verification (check-karnataka-hashes.cjs)
 *   2. Strict 28-state schema + unique ID + registry sync + strict BBA classification check
 *   3. Career relational & branch-code validation (check-career-data.cjs)
 *   4. TypeScript type-check (npx tsc --noEmit) & ESLint (npm run lint)
 *   5. All node:test suites (tests/*.test.cjs, tests/ai-eval/*.test.cjs)
 *   6. Pre-deploy audit suite (scripts/verify-all.cjs --skip-build)
 *   7. Freshness audit (scripts/audit-freshness.cjs --check, when present)
 *   8. Production Next.js build (npm run build, unless --skip-build is passed)
 *
 * Usage:
 *   node scripts/release-check.cjs
 *   node scripts/release-check.cjs --skip-build
 */

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { ALLOWED_CATEGORIES, STATE_SLUG_TO_NAME } = require('./sync-institutions.cjs');

const ROOT_DIR = path.resolve(__dirname, '..');
const skipBuild = process.argv.includes('--skip-build');

const STRICT_BBA_SIGNAL_RE = /\b(bba|bms|bbm|management|business|mba|pgdm|iim|commerce\s*&\s*management)\b/i;
const GENERAL_DEGREE_RE = /\b(b\.?\s*a\.?|b\.?\s*com\.?|b\.?\s*sc\.?|arts\s*(?:and|&)\s*science|first\s*grade)\b/i;
const EXPLICIT_MGMT_DEGREE_RE = /\b(bba|bms|bbm|management|mba|pgdm)\b/i;

function printHeader(stepNum, totalSteps, title) {
  console.log(`\n══════════════════════════════════════════════════════════════`);
  console.log(` [${stepNum}/${totalSteps}] ${title}`);
  console.log(`══════════════════════════════════════════════════════════════`);
}

function runProcess(command, args, label) {
  const isWinBatch = process.platform === 'win32' && (command === 'npm' || command === 'npx');
  const executable = isWinBatch ? `${command}.cmd` : command;
  const result = spawnSync(executable, args, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    shell: isWinBatch,
  });

  if (result.error) {
    throw new Error(`${label} failed to launch: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${label} exited with code ${result.status}`);
  }
}

function validate28StatesRegistryAndBba() {
  const instDir = path.join(ROOT_DIR, 'src', 'data', 'institutions');
  const registryPath = path.join(instDir, 'registry.json');
  const generatedIndexPath = path.join(ROOT_DIR, 'src', 'lib', 'institutions', 'generatedIndex.ts');
  const statesDir = path.join(ROOT_DIR, 'src', 'data', 'states');

  const expectedSlugs = Object.keys(STATE_SLUG_TO_NAME).sort();
  if (expectedSlugs.length !== 28) {
    throw new Error(`Expected 28 canonical states in STATE_SLUG_TO_NAME, found ${expectedSlugs.length}`);
  }

  // Validate state profiles cover exactly 28 states (read-only schema parse via ts-node)
  require('ts-node').register({
    transpileOnly: true,
    compilerOptions: { module: 'CommonJS', moduleResolution: 'node' },
  });
  const { stateProfileSchema } = require('../src/types/stateProfile.ts');

  const stateFiles = fs
    .readdirSync(statesDir)
    .filter((f) => f.endsWith('.json'))
    .sort();
  if (JSON.stringify(stateFiles) !== JSON.stringify(expectedSlugs.map((s) => `${s}.json`))) {
    throw new Error(
      `src/data/states must contain exactly the 28 canonical state JSON files. Found ${stateFiles.length} file(s).`
    );
  }
  for (const slug of expectedSlugs) {
    const profile = stateProfileSchema.parse(
      JSON.parse(fs.readFileSync(path.join(statesDir, `${slug}.json`), 'utf8'))
    );
    if (profile.kind !== 'state' || profile.slug !== slug || profile.name !== STATE_SLUG_TO_NAME[slug]) {
      throw new Error(`Invalid state profile metadata in src/data/states/${slug}.json`);
    }
  }

  if (!fs.existsSync(registryPath)) {
    throw new Error('Missing src/data/institutions/registry.json. Run "npm run data:sync" first.');
  }
  if (!fs.existsSync(generatedIndexPath)) {
    throw new Error('Missing src/lib/institutions/generatedIndex.ts. Run "npm run data:sync" first.');
  }

  const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
  const generatedIndexContent = fs.readFileSync(generatedIndexPath, 'utf8');

  const globalIds = new Set();
  const globalUids = new Set();
  const globalSlugs = new Set();
  const errors = [];
  let liveTotal = 0;

  for (const category of ALLOWED_CATEGORIES) {
    const catDir = path.join(instDir, category);
    if (!fs.existsSync(catDir)) {
      errors.push(`Missing institution category directory: src/data/institutions/${category}`);
      continue;
    }

    const files = fs
      .readdirSync(catDir)
      .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
      .sort();

    if (JSON.stringify(files) !== JSON.stringify(expectedSlugs.map((s) => `${s}.json`))) {
      errors.push(
        `Category "${category}" must contain exactly 28 canonical state shards (found ${files.length}).`
      );
      continue;
    }

    const regCategory = registry.categories?.[category];
    if (!regCategory) {
      errors.push(`registry.json missing category entry: ${category}`);
      continue;
    }

    let categoryTotal = 0;

    for (const stateSlug of expectedSlugs) {
      const file = `${stateSlug}.json`;
      const canonicalState = STATE_SLUG_TO_NAME[stateSlug];
      const filePath = path.join(catDir, file);
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const items = Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : null;

      if (!items) {
        errors.push(`${category}/${file} must be an array or { meta, items } object.`);
        continue;
      }

      const importSpec = `@/data/institutions/${category}/${file}`;
      if (!generatedIndexContent.includes(importSpec)) {
        errors.push(`generatedIndex.ts out of sync: missing import for ${importSpec}`);
      }

      const regState = regCategory.states?.[canonicalState];
      if (!regState) {
        errors.push(`registry.json missing state "${canonicalState}" under category "${category}"`);
      } else {
        if (regState.count !== items.length) {
          errors.push(
            `registry.json count mismatch for ${category}/${file}: registry=${regState.count}, live=${items.length}`
          );
        }
        const expectedRelFile = `src/data/institutions/${category}/${file}`;
        if (regState.file !== expectedRelFile) {
          errors.push(
            `registry.json file path mismatch for ${category}/${file}: ${regState.file} !== ${expectedRelFile}`
          );
        }
      }

      categoryTotal += items.length;
      liveTotal += items.length;

      items.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          errors.push(`${category}/${file} record #${idx} is not an object.`);
          return;
        }
        for (const reqField of ['id', 'uid', 'slug', 'name']) {
          if (!item[reqField] || typeof item[reqField] !== 'string' || !item[reqField].trim()) {
            errors.push(`${category}/${file} record #${idx} missing non-empty "${reqField}".`);
          }
        }
        if (item.category !== category) {
          errors.push(`${category}/${file} record ${item.id} has mismatched category="${item.category}".`);
        }
        if (item.state !== canonicalState || item.stateSlug !== stateSlug) {
          errors.push(
            `${category}/${file} record ${item.id} has mismatched state="${item.state}" / stateSlug="${item.stateSlug}".`
          );
        }

        if (item.id) {
          if (globalIds.has(item.id)) errors.push(`Duplicate global ID "${item.id}" in ${category}/${file}`);
          globalIds.add(item.id);
        }
        if (item.uid) {
          if (globalUids.has(item.uid)) errors.push(`Duplicate global UID "${item.uid}" in ${category}/${file}`);
          globalUids.add(item.uid);
        }
        if (item.slug) {
          if (globalSlugs.has(item.slug)) errors.push(`Duplicate global slug "${item.slug}" in ${category}/${file}`);
          globalSlugs.add(item.slug);
        }

        // Strict BBA classification check: general BA/BCom/BSc colleges must NOT appear in bba
        if (category === 'bba') {
          const hay = [
            item.name,
            item.course,
            item.discipline,
            ...(Array.isArray(item.coursesOffered) ? item.coursesOffered : []),
          ]
            .filter(Boolean)
            .join(' ');
          const hasBbaSignal = STRICT_BBA_SIGNAL_RE.test(hay);
          const isGeneralOnly = GENERAL_DEGREE_RE.test(hay) && !EXPLICIT_MGMT_DEGREE_RE.test(hay);
          if (!hasBbaSignal || isGeneralOnly) {
            errors.push(
              `Strict BBA classification violation in ${category}/${file}: ${item.id} ("${item.name}") lacks explicit BBA/management classification or appears to be a general degree college.`
            );
          }
        }
      });
    }

    if (regCategory.totalCount !== categoryTotal) {
      errors.push(
        `registry.json totalCount mismatch for "${category}": registry=${regCategory.totalCount}, live=${categoryTotal}`
      );
    }
    if (regCategory.statesCount !== 28) {
      errors.push(`registry.json statesCount for "${category}" is ${regCategory.statesCount}, expected 28`);
    }
  }

  if (registry.totalInstitutions !== liveTotal) {
    errors.push(
      `registry.json totalInstitutions mismatch: registry=${registry.totalInstitutions}, live=${liveTotal}`
    );
  }

  if (errors.length > 0) {
    console.error(`\n❌ 28-State Schema / Registry / BBA validation failed (${errors.length} error(s)):`);
    errors.slice(0, 20).forEach((e) => console.error(`  - ${e}`));
    if (errors.length > 20) console.error(`  ... and ${errors.length - 20} more errors.`);
    throw new Error(`28-State / Registry / BBA validation failed with ${errors.length} error(s)`);
  }

  console.log(
    `✅ Verified ${liveTotal} institutions across ${ALLOWED_CATEGORIES.length} categories x 28 states: 0 ID/UID/slug clashes, registry & generatedIndex in sync, 28 state profiles valid, and strict BBA classification passed.`
  );
}

function collectTestFiles() {
  const testFiles = [];
  const testsDir = path.join(ROOT_DIR, 'tests');
  const aiEvalDir = path.join(testsDir, 'ai-eval');

  if (fs.existsSync(testsDir)) {
    for (const name of fs.readdirSync(testsDir).sort()) {
      if (name.endsWith('.test.cjs')) {
        testFiles.push(path.join('tests', name));
      }
    }
  }
  if (fs.existsSync(aiEvalDir)) {
    for (const name of fs.readdirSync(aiEvalDir).sort()) {
      if (name.endsWith('.test.cjs')) {
        testFiles.push(path.join('tests', 'ai-eval', name));
      }
    }
  }
  return testFiles;
}

function main() {
  const totalSteps = 8;
  console.log('🚀 Starting EduSelect Release Check Pipeline...');

  // Step 1: Karnataka SHA-256 hash verification
  printHeader(1, totalSteps, 'Karnataka Frozen Dataset SHA-256 Verification');
  runProcess(process.execPath, [path.join('scripts', 'check-karnataka-hashes.cjs')], 'check-karnataka-hashes.cjs');

  // Step 2: Strict 28-state schema + unique ID + registry sync + strict BBA classification check
  printHeader(2, totalSteps, 'Strict 28-State Schema, Unique IDs, Registry Sync & BBA Classification');
  validate28StatesRegistryAndBba();

  // Step 3: Career relational & branch-code validation
  printHeader(3, totalSteps, 'Career Datasets & Branch Code Validation (check-career-data.cjs)');
  runProcess(process.execPath, [path.join('scripts', 'check-career-data.cjs')], 'check-career-data.cjs');

  // Step 4: TypeScript & ESLint
  printHeader(4, totalSteps, 'TypeScript Check (tsc --noEmit) & ESLint (npm run lint)');
  runProcess('npx', ['tsc', '--noEmit'], 'npx tsc --noEmit');
  runProcess('npm', ['run', 'lint'], 'npm run lint');

  // Step 5: node --test across ALL test suites
  printHeader(5, totalSteps, 'Unit & Evaluation Suites (node --test)');
  const testFiles = collectTestFiles();
  if (testFiles.length === 0) {
    throw new Error('No test files discovered under tests/*.test.cjs or tests/ai-eval/*.test.cjs');
  }
  console.log(`Running ${testFiles.length} test suite(s): ${testFiles.join(', ')}`);
  runProcess(process.execPath, ['--test', ...testFiles], 'node --test');

  // Step 6: verify-all.cjs --skip-build
  printHeader(6, totalSteps, 'Pre-Deploy Verification Suite (scripts/verify-all.cjs --skip-build)');
  runProcess(process.execPath, [path.join('scripts', 'verify-all.cjs'), '--skip-build'], 'verify-all.cjs --skip-build');

  // Step 7: audit-freshness.cjs --check (if present)
  printHeader(7, totalSteps, 'Data Freshness Audit (scripts/audit-freshness.cjs --check)');
  const freshnessScript = path.join(ROOT_DIR, 'scripts', 'audit-freshness.cjs');
  if (fs.existsSync(freshnessScript)) {
    runProcess(process.execPath, [path.join('scripts', 'audit-freshness.cjs'), '--check'], 'audit-freshness.cjs --check');
  } else {
    console.log('ℹ scripts/audit-freshness.cjs not present yet; skipping freshness audit gracefully.');
  }

  // Step 8: Production build (unless --skip-build)
  printHeader(8, totalSteps, 'Production Next.js Build (npm run build)');
  if (skipBuild) {
    console.log('ℹ Skipping npm run build (--skip-build flag provided).');
  } else {
    runProcess('npm', ['run', 'build'], 'npm run build');
  }

  console.log('\n🎉 RELEASE CHECK COMPLETED SUCCESSFULLY!\n');
}

try {
  main();
} catch (err) {
  console.error(`\n❌ RELEASE CHECK FAILED: ${err.message}\n`);
  process.exit(1);
}
