/**
 * scripts/migrate-data-architecture.cjs
 *
 * One-time reorganization of legacy disorganized src/data/*.json into the
 * clean, clash-proof category/state architecture:
 *   - src/data/institutions/<category>/<state-slug>.json
 *   - src/data/cutoffs/karnataka-kcet-2026.json
 *   - src/data/sources/
 *   - src/data/runtime/
 */

const fs = require('fs');
const path = require('path');
const { syncInstitutions, slugify } = require('./sync-institutions.cjs');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const INST_DIR = path.join(DATA_DIR, 'institutions');
const CUTOFFS_DIR = path.join(DATA_DIR, 'cutoffs');
const SOURCES_DIR = path.join(DATA_DIR, 'sources');
const RUNTIME_DIR = path.join(DATA_DIR, 'runtime');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function writeShard(category, stateName, items, extraMeta = {}) {
  const stateSlug = slugify(stateName);
  const dir = path.join(INST_DIR, category);
  ensureDir(dir);
  const payload = {
    meta: {
      category,
      state: stateName,
      stateSlug,
      count: items.length,
      updatedAt: new Date().toISOString(),
      ...extraMeta,
    },
    items,
  };
  const outPath = path.join(dir, `${stateSlug}.json`);
  fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  return outPath;
}

console.log('🗂️  Reorganizing EduSelect data architecture...\n');

ensureDir(INST_DIR);
ensureDir(CUTOFFS_DIR);
ensureDir(SOURCES_DIR);
ensureDir(RUNTIME_DIR);

// 1. Engineering: shard colleges.json by state -> institutions/engineering/<state>.json
const collegesPath = path.join(DATA_DIR, 'colleges.json');
if (fs.existsSync(collegesPath)) {
  const eng = JSON.parse(fs.readFileSync(collegesPath, 'utf8'));
  const byState = {};
  for (const c of eng) {
    const state = c.state || 'Karnataka';
    if (!byState[state]) byState[state] = [];
    byState[state].push({
      ...c,
      category: 'engineering',
      state,
      stateSlug: slugify(state),
    });
  }
  for (const [state, list] of Object.entries(byState)) {
    writeShard('engineering', state, list);
  }
  console.log(`✔ Migrated ${eng.length} engineering colleges across ${Object.keys(byState).length} state files`);
}

// 2. Medical + Misplaced Architecture & Agriculture/Veterinary
const medPath = path.join(DATA_DIR, 'karnatakaMedicalSeats.json');
if (fs.existsSync(medPath)) {
  const medRaw = JSON.parse(fs.readFileSync(medPath, 'utf8'));
  const rawInstitutes = medRaw.institutes || [];

  // Deduplicate exact ID collisions (preferring richer record, valid city, higher seat info)
  const dedupedMap = new Map();
  for (const item of rawInstitutes) {
    if (!dedupedMap.has(item.id)) {
      dedupedMap.set(item.id, item);
    } else {
      const prev = dedupedMap.get(item.id);
      dedupedMap.set(item.id, {
        ...prev,
        ...item,
        name: item.name && item.name.length >= (prev.name || '').length ? item.name : prev.name,
        city: item.city && item.city !== 'Karnataka' ? item.city : prev.city,
        totalApprovedSeats: Math.max(prev.totalApprovedSeats || 0, item.totalApprovedSeats || 0),
        govQuotaSeats: item.govQuotaSeats || prev.govQuotaSeats,
        coursesOffered: item.coursesOffered || prev.coursesOffered,
      });
    }
  }

  const deduped = Array.from(dedupedMap.values());
  const medicalOnly = [];
  const archOnly = [];
  const agriVetOnly = [];

  for (const item of deduped) {
    const disc = item.discipline;
    if (disc === 'Architecture') {
      const newId = item.id.startsWith('med-') ? item.id.replace(/^med-/, 'arch-ka-') : `arch-ka-${item.id}`;
      archOnly.push({
        ...item,
        id: newId,
        legacyId: item.id,
        category: 'architecture',
        state: 'Karnataka',
        stateSlug: 'karnataka',
      });
    } else if (disc === 'Agriculture' || disc === 'Veterinary') {
      const newId = item.id.startsWith('med-') ? item.id.replace(/^med-/, 'agri-ka-') : `agri-ka-${item.id}`;
      agriVetOnly.push({
        ...item,
        id: newId,
        legacyId: item.id,
        category: 'agriculture-veterinary',
        state: 'Karnataka',
        stateSlug: 'karnataka',
      });
    } else {
      medicalOnly.push({
        ...item,
        category: 'medical',
        state: 'Karnataka',
        stateSlug: 'karnataka',
      });
    }
  }

  writeShard('medical', 'Karnataka', medicalOnly, {
    source: medRaw.metadata?.source || 'Karnataka Examination Authority (KEA)',
    academicYear: medRaw.metadata?.academicYear || '2025-2026',
  });
  writeShard('architecture', 'Karnataka', archOnly, {
    source: 'Extracted cleanly from KEA seat matrix into dedicated Architecture category',
    academicYear: medRaw.metadata?.academicYear || '2025-2026',
  });
  writeShard('agriculture-veterinary', 'Karnataka', agriVetOnly, {
    source: 'Extracted cleanly from KEA seat matrix into dedicated Agriculture & Veterinary category',
    academicYear: medRaw.metadata?.academicYear || '2025-2026',
  });

  console.log(`✔ Migrated ${medicalOnly.length} Medical/Allied Health -> institutions/medical/karnataka.json`);
  console.log(`✔ Separated ${archOnly.length} Architecture -> institutions/architecture/karnataka.json`);
  console.log(`✔ Separated ${agriVetOnly.length} Agriculture & Veterinary -> institutions/agriculture-veterinary/karnataka.json`);
}

// 3. PU Colleges -> institutions/puc/karnataka.json
const pucPath = path.join(DATA_DIR, 'pucColleges.json');
if (fs.existsSync(pucPath)) {
  const pucRaw = JSON.parse(fs.readFileSync(pucPath, 'utf8'));
  const pucItems = (pucRaw.colleges || []).map((c) => ({
    ...c,
    category: 'puc',
    state: c.state || 'Karnataka',
    stateSlug: slugify(c.state || 'Karnataka'),
    city: c.city || c.district || 'Karnataka',
    managementType: c.managementType || c.management,
  }));
  writeShard('puc', 'Karnataka', pucItems, {
    source: 'Karnataka Department of Pre-University Education (DPUE)',
    academicYear: pucRaw.metadata?.academicYear || '2025-2026',
    districtsCount: pucRaw.metadata?.districtsCount || 32,
  });
  console.log(`✔ Migrated ${pucItems.length} PU colleges -> institutions/puc/karnataka.json`);
}

// 4. Create clean template scaffolds for upcoming state-wise categories (BBA, MBA, Arts/Science/Commerce, Polytechnic, Law)
const upcomingTemplates = {
  bba: {
    meta: {
      category: 'bba',
      state: '<State Name e.g. Karnataka or Maharashtra>',
      stateSlug: '<state-slug e.g. karnataka or maharashtra>',
      note: 'Rename a copy of this file to <state-slug>.json (e.g. maharashtra.json) and add records to items[]. Files starting with _ are ignored.',
    },
    items: [
      {
        id: 'bba-ka-example-1',
        name: 'Example BBA College',
        city: 'Bengaluru',
        managementType: 'Private',
        fees: 85000,
        coursesOffered: ['BBA General', 'BBA Aviation', 'BBA Finance'],
        entranceExam: 'CUET / Institutional',
        affiliation: 'Bengaluru City University',
        approval: 'UGC',
      },
    ],
  },
  mba: {
    meta: {
      category: 'mba',
      state: '<State Name>',
      stateSlug: '<state-slug>',
      note: 'Save state files as <state-slug>.json inside src/data/institutions/mba/ and run npm run data:sync.',
    },
    items: [
      {
        id: 'mba-ka-example-1',
        name: 'Example Business School',
        city: 'Bengaluru',
        managementType: 'Private',
        fees: 450000,
        coursesOffered: ['MBA Finance', 'MBA Marketing', 'PGDM'],
        entranceExam: 'CAT / PGCET / CMAT',
        affiliation: 'VTU / AICTE',
        approval: 'AICTE',
      },
    ],
  },
  'arts-science-commerce': {
    meta: {
      category: 'arts-science-commerce',
      state: '<State Name>',
      stateSlug: '<state-slug>',
      note: 'Save state files as <state-slug>.json inside src/data/institutions/arts-science-commerce/ and run npm run data:sync.',
    },
    items: [],
  },
  polytechnic: {
    meta: {
      category: 'polytechnic',
      state: '<State Name>',
      stateSlug: '<state-slug>',
      note: 'Save state files as <state-slug>.json inside src/data/institutions/polytechnic/ and run npm run data:sync.',
    },
    items: [],
  },
  law: {
    meta: {
      category: 'law',
      state: '<State Name>',
      stateSlug: '<state-slug>',
      note: 'Save state files as <state-slug>.json inside src/data/institutions/law/ and run npm run data:sync.',
    },
    items: [],
  },
};

for (const [cat, tpl] of Object.entries(upcomingTemplates)) {
  const dir = path.join(INST_DIR, cat);
  ensureDir(dir);
  fs.writeFileSync(path.join(dir, '_template.example.json'), JSON.stringify(tpl, null, 2), 'utf8');
}
console.log('✔ Created state-wise template scaffolds for bba, mba, arts-science-commerce, polytechnic, law');

// 5. Cutoffs -> src/data/cutoffs/karnataka-kcet-2026.json
const kcetPath = path.join(DATA_DIR, 'kcet2026Cutoffs.json');
if (fs.existsSync(kcetPath)) {
  const kcet = JSON.parse(fs.readFileSync(kcetPath, 'utf8')).map((row) => ({
    ...row,
    state: 'Karnataka',
    stateSlug: 'karnataka',
    category: 'engineering',
  }));
  fs.writeFileSync(path.join(CUTOFFS_DIR, 'karnataka-kcet-2026.json'), JSON.stringify(kcet, null, 2), 'utf8');
  console.log(`✔ Migrated ${kcet.length} KCET cutoffs -> src/data/cutoffs/karnataka-kcet-2026.json`);
}

// 6. Move raw/patch build inputs into src/data/sources/
const sourceMoves = [
  ['colleges28States.json', 'engineering-raw-28states.json'],
  [path.join('colleges', 'karnatakaAdditions.json'), 'engineering-karnataka-additions.json'],
  [path.join('colleges', 'karnatakaPatch.json'), 'engineering-karnataka-patch.json'],
  [path.join('colleges', 'realColleges27States.json'), 'engineering-27states-real.json'],
];
for (const [srcRel, destName] of sourceMoves) {
  const srcFull = path.join(DATA_DIR, srcRel);
  const destFull = path.join(SOURCES_DIR, destName);
  if (fs.existsSync(srcFull)) {
    fs.copyFileSync(srcFull, destFull);
  }
}
console.log('✔ Archived engineering source/patch inputs -> src/data/sources/');

// 7. Move runtime files -> src/data/runtime/
for (const rtFile of ['saved.json', 'users.json']) {
  const srcFull = path.join(DATA_DIR, rtFile);
  if (fs.existsSync(srcFull)) {
    fs.copyFileSync(srcFull, path.join(RUNTIME_DIR, rtFile));
  }
}
console.log('✔ Moved local runtime stores -> src/data/runtime/');

// 8. Remove legacy disorganized files from src/data root & src/data/colleges
const legacyToRemove = [
  'colleges.json',
  'colleges28States.json',
  'pucColleges.json',
  'karnatakaMedicalSeats.json',
  'kcet2026Cutoffs.json',
  'saved.json',
  'users.json',
];
for (const f of legacyToRemove) {
  const p = path.join(DATA_DIR, f);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
  }
}
const legacyCollegesDir = path.join(DATA_DIR, 'colleges');
if (fs.existsSync(legacyCollegesDir)) {
  fs.rmSync(legacyCollegesDir, { recursive: true, force: true });
}
console.log('✔ Removed legacy flat JSON files from src/data/');

// 9. Run syncInstitutions to generate registry.json & generatedIndex.ts
syncInstitutions({ writeNormalizedShards: true });
