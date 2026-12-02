#!/usr/bin/env node
/**
 * EduSelect Safe Additive Merge CLI
 *
 * Usage:
 *   npm run ingest:merge -- --dry-run   (default: prints summary, writes nothing)
 *   npm run ingest:merge -- --apply     (additive merge into src/data/institutions, skips Karnataka & UTs)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const STAGING_DIR = path.join(ROOT, 'data-staging');
const LIVE_DIR = path.join(ROOT, 'src/data/institutions');
const CSV_PATH = path.join(STAGING_DIR, 'reports/match-decisions.csv');

const args = process.argv.slice(2);
const isApply = args.includes('--apply');
const isDryRun = !isApply || args.includes('--dry-run');

const STATE_SLUGS = new Set(['andhra-pradesh', 'arunachal-pradesh', 'assam', 'bihar', 'chhattisgarh', 'goa', 'gujarat', 'haryana', 'himachal-pradesh', 'jharkhand', 'karnataka', 'kerala', 'madhya-pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'odisha', 'punjab', 'rajasthan', 'sikkim', 'tamil-nadu', 'telangana', 'tripura', 'uttar-pradesh', 'uttarakhand', 'west-bengal']);

const UT_SLUGS = new Set([
  'andaman-and-nicobar-islands',
  'chandigarh',
  'dadra-and-nagar-haveli-and-daman-and-diu',
  'delhi',
  'jammu-and-kashmir',
  'ladakh',
  'lakshadweep',
  'puducherry',
]);

function loadItems(filePath) {
  if (!fs.existsSync(filePath)) return { meta: {}, items: [] };
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return Array.isArray(raw) ? { meta: {}, items: raw } : { meta: raw.meta || {}, items: raw.items || [] };
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

function parseCsvDecisions(csvPath) {
  const map = new Map();
  if (!fs.existsSync(csvPath)) return map;
  const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean);
  for (let i = 1; i < lines.length; i++) {
    const parts = parseCsvLine(lines[i]);
    if (parts.length >= 8) {
      const [cat, st, cid, , matchedId, , , dec] = parts;
      map.set(`${cat}:${st}:${cid}`, { decision: dec, matchedId });
    }
  }
  return map;
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export function shapeForLiveCategory(cat, stateSlug, cand) {
  const base = {
    ...Object.fromEntries(['id','name','state','city','district','pincode','website','email','phone','affiliation','establishedYear','lat','lng','aicteId','nmcId','aisheCode','source','sourceUrl','fetchedAt','officialRecordId','sourcePage','address','permissionStatus'].map(k => [k, cand[k] ?? null])),
    category: cat, stateSlug, officialWebsite: cand.website ?? null,
    lastVerified: cand.fetchedAt ?? null, verificationStatus: 'pending_verification',
  };
  const seatsVerified = cand.seatCountVerified === true && Number.isInteger(cand.totalApprovedSeats) && cand.totalApprovedSeats > 0 && Boolean(cand.seatSourceUrl);
  const common = { ...base, code: cand.nmcId || cand.id,
    managementType: cand.type ?? null, course: cand.course ?? null,
    discipline: cand.discipline ?? null, entranceExam: cand.entranceExam ?? null,
    coursesOffered: Array.isArray(cand.coursesOffered) ? cand.coursesOffered : [],
    totalApprovedSeats: seatsVerified ? cand.totalApprovedSeats : null,
    seatCountVerified: seatsVerified,
    seatSourceUrl: seatsVerified ? cand.seatSourceUrl : null,
    seatAcademicYear: seatsVerified ? cand.seatAcademicYear ?? null : null,
  };
  if (cat === 'engineering') return { ...common,
    slug: slugify(cand.id), type: cand.type ? cand.type.toUpperCase() : null,
    typeDetail: cand.type ?? null, rating: null, ratingDisplay: null,
    fees: null, feesDisplay: null, feesIsEstimate: false, overview: null,
    entranceExams: Array.isArray(cand.entranceExams) ? cand.entranceExams : [],
    courses: Array.isArray(cand.courses) ? cand.courses : [],
    sourceUrls: [cand.website, cand.sourceUrl].filter(Boolean),
  };
  if (cat === 'puc') return { ...common, management: cand.type ?? null,
    streams: Array.isArray(cand.streams) ? cand.streams : [], board: cand.board ?? null };
  return common;
}

function canonicalName(name) {
  const abbr = {
    engg: 'engineering',
    inst: 'institute',
    tech: 'technology',
    univ: 'university',
    govt: 'government',
    med: 'medical',
    vet: 'veterinary',
    coll: 'college',
    mgmt: 'management',
    sci: 'science',
  };
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((tok) => tok && !['of', 'and', 'the', 'for', 'in', 'at', 'campus'].includes(tok))
    .map((tok) => abbr[tok] || tok)
    .join(' ');
}

function normalizePlace(v) {
  return String(v || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function tokenOverlapRatio(a, b) {
  const t1 = new Set(canonicalName(a).split(' ').filter(Boolean));
  const t2 = new Set(canonicalName(b).split(' ').filter(Boolean));
  if (t1.size === 0 || t2.size === 0) return 0;
  let common = 0;
  for (const t of t1) if (t2.has(t)) common++;
  return common / Math.max(t1.size, t2.size);
}

function main() {
  const categories = fs.readdirSync(STAGING_DIR).filter((d) =>
    fs.existsSync(path.join(STAGING_DIR, d, 'normalized'))
  );
  const decisions = parseCsvDecisions(CSV_PATH);

  let newCount = 0;
  let enrichedCount = 0;
  let flaggedCount = 0;
  let rejectedCrossCat = 0;
  let rejectedDuplicates = 0;
  let skippedKarnataka = 0;
  let skippedUTs = 0;

  for (const cat of categories) {
    const normDir = path.join(STAGING_DIR, cat, 'normalized');
    const files = fs.readdirSync(normDir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      const stateSlug = file.replace(/\.json$/, '');
      const stagedItems = loadItems(path.join(normDir, file)).items;

      if (stateSlug === 'karnataka') {
        skippedKarnataka += stagedItems.length;
        continue;
      }
      if (UT_SLUGS.has(stateSlug)) {
        skippedUTs += stagedItems.length;
        continue;
      }

      if (!STATE_SLUGS.has(stateSlug)) throw new Error(`Unknown state partition: ${stateSlug}`);
      const livePath = path.join(LIVE_DIR, cat, file);
      const { meta, items: liveItems } = loadItems(livePath);
      const byId = new Map(liveItems.map((x) => [x.id, x]));
      const seenLiveNorms = new Set(liveItems.map((x) => canonicalName(x.name)));
      const matchedLiveIds = new Set();

      let fileChanged = false;

      for (const cand of stagedItems) {
        const key = `${cat}:${stateSlug}:${cand.id}`;
        const decInfo = decisions.get(key);
        const dec = decInfo?.decision || 'needs-review';
        // Only evidence captured from an official source in this extraction is eligible.
        if (cand.officialEvidence !== true || !cand.sourceUrl || !cand.fetchedAt) continue;
        if (cat === 'bba' && !/\b(bba|bms|bbm|management)\b/i.test([cand.name, ...(cand.coursesOffered || [])].join(' '))) { rejectedCrossCat++; continue; }
        const matchedId = decInfo?.matchedId;

        if (dec === 'rejected-non-bba' || dec === 'rejected-staged-dup') {
          if (dec === 'rejected-non-bba') rejectedCrossCat++; else rejectedDuplicates++;
          continue;
        }

        if (dec === 'auto-match' && matchedId && byId.has(matchedId)) {
          matchedLiveIds.add(matchedId);
          const target = byId.get(matchedId);
          const hasIdMatch = Boolean(target.nmcId && target.nmcId === cand.nmcId);
          const sameNormName = canonicalName(target.name) === canonicalName(cand.name);
          const overlap = tokenOverlapRatio(target.name, cand.name);
          // Prevent campus false positives: reject enrichment if city or pincode explicitly conflicts!
          const c1 = normalizePlace(cand.city || cand.district);
          const c2 = normalizePlace(target.city || target.district);
          if (c1 && c2 && c1 !== c2 && !c1.includes(c2) && !c2.includes(c1)) continue;
          if (cand.pincode && target.pincode && String(cand.pincode) !== String(target.pincode)) continue;
          if (!hasIdMatch && !sameNormName && overlap < 0.72) continue;

          let itemChanged = false;
          for (const field of ['website', 'email', 'phone', 'pincode', 'district', 'lat', 'lng', 'aicteId', 'nmcId', 'aisheCode', 'establishedYear', 'affiliation', 'course', 'discipline', 'entranceExam', 'nirfRank2025', 'nirfBand2025']) {
            if ((target[field] === null || target[field] === undefined || target[field] === '') && cand[field]) {
              target[field] = cand[field];
              itemChanged = true;
            }
          }
          if ((!target.coursesOffered || target.coursesOffered.length === 0) && cand.coursesOffered?.length) { target.coursesOffered = cand.coursesOffered; itemChanged = true; }
          if (!target.managementType && cand.type) { target.managementType = cand.type; itemChanged = true; }
          if (target.totalApprovedSeats == null && cand.seatCountVerified === true && Number.isInteger(cand.totalApprovedSeats) && cand.totalApprovedSeats > 0 && cand.seatSourceUrl) {
            for (const f of ['totalApprovedSeats','seatCountVerified','seatSourceUrl','seatAcademicYear']) target[f] = cand[f] ?? null;
            itemChanged = true;
          }
          if (itemChanged) {
            target.fieldSources = { ...(target.fieldSources || {}), [cand.sourceUrl]: { source: cand.source, fetchedAt: cand.fetchedAt } };
          }
          if (!target.source && cand.source) {
            target.source = cand.source;
            target.sourceUrl = cand.sourceUrl;
            target.lastVerified = cand.fetchedAt;
            target.fetchedAt = cand.fetchedAt;
            itemChanged = true;
          }
          if (itemChanged) {
            enrichedCount++;
            fileChanged = true;
          }
        } else if (dec === 'new' && !cand.enrichOnly) {
          const norm = canonicalName(cand.name);
          if (seenLiveNorms.has(norm) || byId.has(cand.id)) {
            rejectedDuplicates++;
            continue;
          }
          seenLiveNorms.add(norm);
          newCount++;
          if (!isDryRun) {
            liveItems.push(shapeForLiveCategory(cat, stateSlug, cand));
            fileChanged = true;
          }
        }
      }

      for (const ex of liveItems) {
        if (byId.has(ex.id) && !matchedLiveIds.has(ex.id) && ex.source !== 'manual') {
          flaggedCount++;
          if (!isDryRun) {
            // Report unmatched records without changing their verification status.
          }
        }
      }

      if (!isDryRun && fileChanged) {
        fs.mkdirSync(path.dirname(livePath), { recursive: true });
        fs.writeFileSync(
          livePath,
          JSON.stringify({ meta: { ...meta, category: cat, stateSlug, count: liveItems.length }, items: liveItems }, null, 2) + '\n',
          'utf8'
        );
      }
    }
  }

  console.log(JSON.stringify({
    mode: isDryRun ? 'dry-run' : 'apply',
    new: newCount,
    enriched: enrichedCount,
    flagged: flaggedCount,
    rejectedCrossCat,
    rejectedDuplicates,
    skippedKarnataka,
    skippedUTs,
  }, null, 2));

  // Synchronization and build are explicit subsequent validation steps.
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
