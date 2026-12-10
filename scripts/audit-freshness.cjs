#!/usr/bin/env node
/**
 * scripts/audit-freshness.cjs
 *
 * Repeatable Freshness, Older-Cycle & Missing-Evidence Audit for EduSelect.
 * Audits:
 *   1. Institution shards (src/data/institutions/<cat>/<state>.json)
 *   2. 28 State Profiles (src/data/states/*.json)
 *   3. Calendar & Scholarships (src/data/calendar/national.json, src/data/scholarships/*.json)
 *   4. Historical Cutoff & Career Datasets (src/data/cutoffs/, src/data/careers/)
 *
 * Usage:
 *   node scripts/audit-freshness.cjs
 *   node scripts/audit-freshness.cjs --check
 *   node scripts/audit-freshness.cjs --json
 */

const fs = require('node:fs');
const path = require('node:path');
const { ALLOWED_CATEGORIES, STATE_SLUG_TO_NAME } = require('./sync-institutions.cjs');

const ROOT_DIR = path.resolve(__dirname, '..');
const jsonMode = process.argv.includes('--json');
const checkMode = process.argv.includes('--check');

const NOW_MS = Date.now();
const DAY_MS = 86400 * 1000;
const CADENCE_DAYS = {
  institutions: 365,
  states: 180,
  calendar: 90,
  scholarships: 180,
};

function parseDateMs(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value.trim());
  return Number.isFinite(ms) ? ms : null;
}

function isStaleDate(value, maxDays) {
  const ms = parseDateMs(value);
  if (ms === null) return false;
  return (NOW_MS - ms) / DAY_MS > maxDays;
}

function loadArray(filePath) {
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return Array.isArray(raw) ? raw : raw.items || raw.institutions || [];
}

function auditInstitutions() {
  const instDir = path.join(ROOT_DIR, 'src', 'data', 'institutions');
  const expectedStates = Object.keys(STATE_SLUG_TO_NAME);
  let total = 0;
  let officialVerified = 0;
  let secondaryWithSource = 0;
  let missingSourceUrl = 0;
  let staleVerifiedDate = 0;
  let priorCycle2025_26 = 0;
  let unverifiedOrPending = 0;
  let needsReviewCount = 0;
  let missingFees = 0;
  let missingWebsite = 0;
  let missingPincode = 0;

  for (const cat of ALLOWED_CATEGORIES) {
    const catDir = path.join(instDir, cat);
    if (!fs.existsSync(catDir)) continue;
    for (const st of expectedStates) {
      const fp = path.join(catDir, `${st}.json`);
      if (!fs.existsSync(fp)) continue;
      const items = loadArray(fp);
      for (const r of items) {
        total++;
        const hasSource = Boolean(
          (typeof r.source_url === 'string' && /^https?:\/\//i.test(r.source_url)) ||
          (typeof r.sourceUrl === 'string' && /^https?:\/\//i.test(r.sourceUrl)) ||
          (Array.isArray(r.sourceUrls) && r.sourceUrls.some((u) => typeof u === 'string' && /^https?:\/\//i.test(u)))
        );
        if (!hasSource) missingSourceUrl++;

        if (r.needsReview) needsReviewCount++;
        if (r.seatAcademicYear === '2025-26' || r.data_year === '2025-26') priorCycle2025_26++;

        const verDate = r.last_verified_at || r.lastVerified || null;
        if (r.status === 'verified' && r.confidence === 'official' && hasSource) {
          officialVerified++;
          if (isStaleDate(verDate, CADENCE_DAYS.institutions)) staleVerifiedDate++;
        } else if (hasSource && r.confidence === 'secondary') {
          secondaryWithSource++;
        } else {
          unverifiedOrPending++;
        }

        if (r.fees === null || r.fees === undefined || r.fees === 0) missingFees++;
        if (!r.website && !r.officialWebsite && !r.officialUrl) missingWebsite++;
        if (!r.pincode) missingPincode++;
      }
    }
  }

  return {
    total,
    officialVerified,
    secondaryWithSource,
    unverifiedOrPending,
    needsReviewCount,
    priorCycle2025_26,
    missingSourceUrl,
    staleVerifiedDate,
    missingFees,
    missingWebsite,
    missingPincode,
  };
}

function auditStateProfiles() {
  const statesDir = path.join(ROOT_DIR, 'src', 'data', 'states');
  const files = fs.readdirSync(statesDir).filter((f) => f.endsWith('.json'));
  let states = 0;
  let verifiedSections = 0;
  let totalSections = 0;
  let staleSections = 0;
  let verifiedDocs = 0;
  let pendingDocs = 0;

  for (const f of files) {
    states++;
    const p = JSON.parse(fs.readFileSync(path.join(statesDir, f), 'utf8'));
    for (const sec of Object.values(p.sections || {})) {
      totalSections++;
      if (sec.status === 'verified' && sec.source_url) {
        verifiedSections++;
        if (isStaleDate(sec.last_verified_at, CADENCE_DAYS.states)) staleSections++;
      }
    }
    for (const doc of p.documents || []) {
      if (doc.status === 'verified' && doc.source_url) verifiedDocs++;
      else pendingDocs++;
    }
  }

  return { states, verifiedSections, totalSections, staleSections, verifiedDocs, pendingDocs };
}

function auditCalendarAndScholarships() {
  const calPath = path.join(ROOT_DIR, 'src', 'data', 'calendar', 'national.json');
  const natCal = fs.existsSync(calPath) ? JSON.parse(fs.readFileSync(calPath, 'utf8')) : [];
  let calVerified = 0;
  let calPending = 0;
  let calStale = 0;
  let calPast = 0;
  for (const c of natCal) {
    if (c.status === 'verified' && c.date) {
      calVerified++;
      if (isStaleDate(c.last_verified_at, CADENCE_DAYS.calendar)) calStale++;
      const endMs = parseDateMs(c.end_date || c.date);
      if (endMs !== null && endMs < NOW_MS - DAY_MS) calPast++;
    } else {
      calPending++;
    }
  }

  const schDir = path.join(ROOT_DIR, 'src', 'data', 'scholarships');
  let schTotal = 0;
  let schVerified = 0;
  let schMissingAmount = 0;
  let schStale = 0;
  if (fs.existsSync(schDir)) {
    for (const f of fs.readdirSync(schDir).filter((x) => x.endsWith('.json'))) {
      const list = JSON.parse(fs.readFileSync(path.join(schDir, f), 'utf8'));
      for (const s of list) {
        schTotal++;
        if (s.status === 'verified' && s.source_url) {
          schVerified++;
          if (isStaleDate(s.last_verified_at, CADENCE_DAYS.scholarships)) schStale++;
        }
        if (s.amount?.value == null) schMissingAmount++;
      }
    }
  }

  return {
    calendar: { total: natCal.length, verified: calVerified, pending: calPending, stale: calStale, pastDates: calPast },
    scholarships: { total: schTotal, verified: schVerified, missingAmount: schMissingAmount, stale: schStale },
  };
}

function auditCutoffsAndExams() {
  const kcetPath = path.join(ROOT_DIR, 'src', 'data', 'cutoffs', 'karnataka-kcet-2026.json');
  const kcetRows = fs.existsSync(kcetPath) ? loadArray(kcetPath) : [];
  const examsPath = path.join(ROOT_DIR, 'src', 'data', 'careers', 'exams.json');
  const examsRaw = fs.existsSync(examsPath) ? JSON.parse(fs.readFileSync(examsPath, 'utf8')) : { items: [], meta: {} };
  const exams = examsRaw.items || [];
  const examsMissingUrl = exams.filter((e) => !e.officialSite).length;
  const examsVerifiedOfficial = exams.filter(
    (e) => e.provenance?.status === 'verified' && e.provenance?.confidence === 'official'
  ).length;

  return {
    kcetHistoricalRows: kcetRows.length,
    kcetVerificationStatus: 'unverified_historical_reference',
    examsTotal: exams.length,
    examsVerifiedOfficial,
    examsCompiledOn: examsRaw.meta?.compiledOn || null,
    examsMissingUrl,
  };
}

function runFreshnessAudit() {
  const report = {
    generatedAt: new Date().toISOString(),
    cadenceDays: CADENCE_DAYS,
    institutions: auditInstitutions(),
    stateProfiles: auditStateProfiles(),
    ...auditCalendarAndScholarships(),
    historicalDatasets: auditCutoffsAndExams(),
  };
  return report;
}

if (require.main === module) {
  const report = runFreshnessAudit();
  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    const inst = report.institutions;
    const sp = report.stateProfiles;
    console.log('--- EduSelect Freshness & Evidence Audit ---');
    console.log(`Institutions: total=${inst.total}, officialVerified=${inst.officialVerified}, secondaryWithSource=${inst.secondaryWithSource}, unverifiedOrPending=${inst.unverifiedOrPending}`);
    console.log(`  Older-cycle (2025-26): ${inst.priorCycle2025_26} | NeedsReview: ${inst.needsReviewCount} | Stale (>365d): ${inst.staleVerifiedDate}`);
    console.log(`  Missing fields: sourceUrl=${inst.missingSourceUrl}, fees=${inst.missingFees}, website=${inst.missingWebsite}, pincode=${inst.missingPincode}`);
    console.log(`State Profiles: ${sp.states} states | sectionsVerified=${sp.verifiedSections}/${sp.totalSections} | staleSections=${sp.staleSections} | docsVerified=${sp.verifiedDocs}, docsPending=${sp.pendingDocs}`);
    console.log(`Calendar (national): verified=${report.calendar.verified}/${report.calendar.total} | stale=${report.calendar.stale} | pastDates=${report.calendar.pastDates}`);
    console.log(`Scholarships: verified=${report.scholarships.verified}/${report.scholarships.total} | missingAmount=${report.scholarships.missingAmount} | stale=${report.scholarships.stale}`);
    console.log(`Historical Cutoffs/Exams: KCET rows=${report.historicalDatasets.kcetHistoricalRows} (${report.historicalDatasets.kcetVerificationStatus}) | Exams=${report.historicalDatasets.examsTotal} (verifiedOfficial=${report.historicalDatasets.examsVerifiedOfficial}, compiledOn=${report.historicalDatasets.examsCompiledOn}, missingSite=${report.historicalDatasets.examsMissingUrl})`);
    if (checkMode) {
      console.log('\n✅ Freshness audit completed (non-destructive policy check).');
    }
  }
}

module.exports = { runFreshnessAudit };
