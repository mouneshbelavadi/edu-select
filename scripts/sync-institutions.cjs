/**
 * scripts/sync-institutions.cjs
 *
 * Scans src/data/institutions/<category>/<state-slug>.json,
 * enforces strict category & state isolation, verifies zero duplicate IDs/slugs
 * across the entire repository, normalizes metadata, and generates:
 *   1. src/data/institutions/registry.json
 *   2. src/lib/institutions/generatedIndex.ts
 *
 * Run via: npm run data:sync
 */

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const INSTITUTIONS_DIR = path.join(ROOT_DIR, 'src', 'data', 'institutions');
const REGISTRY_PATH = path.join(INSTITUTIONS_DIR, 'registry.json');
const GENERATED_INDEX_PATH = path.join(ROOT_DIR, 'src', 'lib', 'institutions', 'generatedIndex.ts');

const ALLOWED_CATEGORIES = [
  'engineering',
  'medical',
  'puc',
  'bba',
  'mba',
  'architecture',
  'agriculture-veterinary',
  'arts-science-commerce',
  'polytechnic',
  'law',
];

const CATEGORY_LABELS = {
  engineering: 'Engineering & Technology',
  medical: 'Medical & Allied Health',
  puc: 'Pre-University (PU / 11th-12th)',
  bba: 'BBA & Undergraduate Management',
  mba: 'MBA & PG Management',
  architecture: 'Architecture & Planning',
  'agriculture-veterinary': 'Agriculture & Veterinary Sciences',
  'arts-science-commerce': 'Arts, Science & Commerce Degrees',
  polytechnic: 'Polytechnic & Diploma Institutes',
  law: 'Law & Legal Studies',
};

const STATE_SLUG_TO_NAME = {
  'andhra-pradesh': 'Andhra Pradesh',
  'arunachal-pradesh': 'Arunachal Pradesh',
  'assam': 'Assam',
  'bihar': 'Bihar',
  'chhattisgarh': 'Chhattisgarh',
  'goa': 'Goa',
  'gujarat': 'Gujarat',
  'haryana': 'Haryana',
  'himachal-pradesh': 'Himachal Pradesh',
  'jharkhand': 'Jharkhand',
  'karnataka': 'Karnataka',
  'kerala': 'Kerala',
  'madhya-pradesh': 'Madhya Pradesh',
  'maharashtra': 'Maharashtra',
  'manipur': 'Manipur',
  'meghalaya': 'Meghalaya',
  'mizoram': 'Mizoram',
  'nagaland': 'Nagaland',
  'odisha': 'Odisha',
  'punjab': 'Punjab',
  'rajasthan': 'Rajasthan',
  'sikkim': 'Sikkim',
  'tamil-nadu': 'Tamil Nadu',
  'telangana': 'Telangana',
  'tripura': 'Tripura',
  'uttar-pradesh': 'Uttar Pradesh',
  'uttarakhand': 'Uttarakhand',
  'west-bengal': 'West Bengal',
  'delhi': 'Delhi',
  'chandigarh': 'Chandigarh',
  'jammu-and-kashmir': 'Jammu and Kashmir',
  'ladakh': 'Ladakh',
  'puducherry': 'Puducherry',
  'andaman-and-nicobar-islands': 'Andaman and Nicobar Islands',
  'dadra-and-nagar-haveli-and-daman-and-diu': 'Dadra and Nagar Haveli and Daman and Diu',
  'lakshadweep': 'Lakshadweep',
};

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function getStateCode(stateSlug) {
  const map = {
    'andhra-pradesh': 'ap',
    'arunachal-pradesh': 'ar',
    'assam': 'as',
    'bihar': 'br',
    'chhattisgarh': 'cg',
    'goa': 'ga',
    'gujarat': 'gj',
    'haryana': 'hr',
    'himachal-pradesh': 'hp',
    'jharkhand': 'jh',
    'karnataka': 'ka',
    'kerala': 'kl',
    'madhya-pradesh': 'mp',
    'maharashtra': 'mh',
    'manipur': 'mn',
    'meghalaya': 'ml',
    'mizoram': 'mz',
    'nagaland': 'nl',
    'odisha': 'od',
    'punjab': 'pb',
    'rajasthan': 'rj',
    'sikkim': 'sk',
    'tamil-nadu': 'tn',
    'telangana': 'ts',
    'tripura': 'tr',
    'uttar-pradesh': 'up',
    'uttarakhand': 'uk',
    'west-bengal': 'wb',
    'delhi': 'dl',
    'chandigarh': 'ch',
    'jammu-and-kashmir': 'jk',
    'ladakh': 'la',
    'puducherry': 'py',
  };
  return map[stateSlug] || stateSlug.slice(0, 3);
}

function syncInstitutions({ writeNormalizedShards = true } = {}) {
  if (!fs.existsSync(INSTITUTIONS_DIR)) {
    throw new Error(`Institutions directory not found: ${INSTITUTIONS_DIR}`);
  }

  const provenanceRecords = [];
  const globalIds = new Set();
  const globalUids = new Set();
  const globalSlugs = new Set();
  const errors = [];

  const registry = {
    version: '2.0.0',
    generatedAt: new Date().toISOString(),
    totalInstitutions: 0,
    categories: {},
  };

  const shardImports = [];

  for (const category of ALLOWED_CATEGORIES) {
    const catDir = path.join(INSTITUTIONS_DIR, category);
    registry.categories[category] = {
      category,
      label: CATEGORY_LABELS[category],
      totalCount: 0,
      statesCount: 0,
      states: {},
    };

    if (!fs.existsSync(catDir)) {
      fs.mkdirSync(catDir, { recursive: true });
      continue;
    }

    const files = fs
      .readdirSync(catDir)
      .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
      .sort();

    for (const file of files) {
      const stateSlug = file.replace(/\.json$/, '');
      const canonicalState = STATE_SLUG_TO_NAME[stateSlug];
      if (!canonicalState) {
        errors.push(`Unknown state filename "${file}" in category "${category}". Use standard kebab-case state slug (e.g. karnataka.json, maharashtra.json).`);
        continue;
      }

      const filePath = path.join(catDir, file);
      let raw;
      try {
        raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (err) {
        errors.push(`Invalid JSON in ${category}/${file}: ${err.message}`);
        continue;
      }

      // Support either { meta, items } or raw array [ ... ] when adding new state files
      const rawItems = Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : null;
      if (!rawItems) {
        errors.push(`${category}/${file} must be a JSON array or { meta, items } object.`);
        continue;
      }

      const stateCode = getStateCode(stateSlug);
      const normalizedItems = [];

      rawItems.forEach((item, idx) => {
        if (!item || !item.name) {
          errors.push(`${category}/${file} record #${idx} is missing required "name".`);
          return;
        }

        // Strict category isolation check: reject if record explicitly claims a DIFFERENT category
        if (item.category && item.category !== category) {
          errors.push(
            `Category clash in ${category}/${file} at record "${item.name}": record has category="${item.category}" inside folder "${category}".`
          );
          return;
        }

        // Strict state isolation check: reject if record explicitly claims a DIFFERENT state
        if (item.state && slugify(item.state) !== stateSlug) {
          errors.push(
            `State clash in ${category}/${file} at record "${item.name}": record has state="${item.state}" inside file "${file}".`
          );
          return;
        }

        const recordId =
          item.id && String(item.id).trim()
            ? String(item.id).trim()
            : `${category}-${stateCode}-${slugify(item.name)}-${idx + 1}`;

        const uid = `${category}:${stateSlug}:${recordId}`;

        const baseSlug =
          item.slug && String(item.slug).trim()
            ? String(item.slug).trim()
            : `${slugify(item.name)}-${slugify(item.city || item.district || stateCode)}`;

        // Guarantee zero global slug clashes across categories/states by namespacing if already seen
        let finalSlug = baseSlug;
        if (globalSlugs.has(finalSlug)) {
          finalSlug = `${category}-${stateCode}-${baseSlug}`;
          let counter = 2;
          while (globalSlugs.has(finalSlug)) {
            finalSlug = `${category}-${stateCode}-${baseSlug}-${counter++}`;
          }
        }

        if (globalIds.has(recordId)) {
          errors.push(
            `Duplicate global ID "${recordId}" found in ${category}/${file} ("${item.name}"). Prefix IDs with "${category}-${stateCode}-" to avoid clashes.`
          );
          return;
        }
        if (globalUids.has(uid)) {
          errors.push(`Duplicate UID "${uid}" in ${category}/${file}.`);
          return;
        }

        globalIds.add(recordId);
        globalUids.add(uid);
        globalSlugs.add(finalSlug);

        const city = (item.city || item.district || canonicalState).toString().trim();

        const normalized = {
          ...item,
          id: recordId,
          uid,
          slug: finalSlug,
          name: item.name.toString().trim(),
          category,
          state: canonicalState,
          stateSlug,
          city,
        };

        normalizedItems.push(normalized);
        provenanceRecords.push(normalized);
      });

      const normalizedPayload = {
        meta: {
          category,
          label: CATEGORY_LABELS[category],
          state: canonicalState,
          stateSlug,
          count: normalizedItems.length,
          updatedAt: (raw.meta && raw.meta.updatedAt) || new Date().toISOString(),
        },
        items: normalizedItems,
      };

      if (writeNormalizedShards) {
        fs.writeFileSync(filePath, JSON.stringify(normalizedPayload, null, 2), 'utf8');
      }

      // Extract top 3 institutes for state previews without bundling full files on client
      const sortedForPreview = [...normalizedItems].sort((a, b) => {
        const ra = a.nirfRank2025 && a.nirfRank2025 < 9999 ? a.nirfRank2025 : 999999;
        const rb = b.nirfRank2025 && b.nirfRank2025 < 9999 ? b.nirfRank2025 : 999999;
        return ra - rb;
      });

      registry.categories[category].states[canonicalState] = {
        state: canonicalState,
        stateSlug,
        count: normalizedItems.length,
        file: `src/data/institutions/${category}/${file}`,
        topInstitutes: sortedForPreview.slice(0, 3).map((x) => ({
          id: x.id,
          name: x.name,
          city: x.city,
          nirfRank2025: x.nirfRank2025 || null,
        })),
      };

      registry.categories[category].totalCount += normalizedItems.length;
      registry.categories[category].statesCount += 1;
      registry.totalInstitutions += normalizedItems.length;

      const varName = `shard_${category.replace(/[^a-z0-9]/g, '_')}_${stateSlug.replace(/[^a-z0-9]/g, '_')}`;
      shardImports.push({
        varName,
        category,
        state: canonicalState,
        stateSlug,
        importPath: `@/data/institutions/${category}/${file}`,
      });
    }
  }

  if (errors.length > 0) {
    console.error('\n❌ INSTITUTION VALIDATION ERRORS DETECTED:');
    errors.slice(0, 25).forEach((e) => console.error(`  - ${e}`));
    if (errors.length > 25) {
      console.error(`  ... and ${errors.length - 25} more errors.`);
    }
    process.exit(1);
  }

  require('./lib/provenance.cjs').reportProvenance(ROOT_DIR, provenanceRecords);

  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2), 'utf8');

  // Generate static TypeScript import index so Next.js/Netlify serverless always bundles all JSON shards cleanly
  const libInstDir = path.dirname(GENERATED_INDEX_PATH);
  if (!fs.existsSync(libInstDir)) {
    fs.mkdirSync(libInstDir, { recursive: true });
  }

  const tsLines = [
    '// AUTO-GENERATED by scripts/sync-institutions.cjs — DO NOT EDIT MANUALLY',
    '// Run "npm run data:sync" after adding or updating any state-wise institution JSON file.',
    "import type { BaseInstitutionRecord, InstitutionCategory, InstitutionRegistry } from '@/types/institution';",
    "import registryJson from '@/data/institutions/registry.json';",
    '',
  ];

  for (const s of shardImports) {
    tsLines.push(`import ${s.varName} from '${s.importPath}';`);
  }

  tsLines.push('');
  tsLines.push('export const INSTITUTION_REGISTRY = registryJson as unknown as InstitutionRegistry;');
  tsLines.push('');
  tsLines.push('export interface InstitutionShardData {');
  tsLines.push('  category: InstitutionCategory;');
  tsLines.push('  state: string;');
  tsLines.push('  stateSlug: string;');
  tsLines.push('  items: BaseInstitutionRecord[];');
  tsLines.push('}');
  tsLines.push('');
  tsLines.push('export const INSTITUTION_SHARDS: InstitutionShardData[] = [');
  for (const s of shardImports) {
    tsLines.push(
      `  { category: '${s.category}', state: '${s.state}', stateSlug: '${s.stateSlug}', items: (${s.varName}.items || []) as BaseInstitutionRecord[] },`
    );
  }
  tsLines.push('];');
  tsLines.push('');

  fs.writeFileSync(GENERATED_INDEX_PATH, tsLines.join('\n'), 'utf8');

  console.log(`\n✅ Institution sync complete!`);
  console.log(`   Total Institutions: ${registry.totalInstitutions}`);
  for (const [cat, info] of Object.entries(registry.categories)) {
    if (info.totalCount > 0) {
      console.log(`   • ${cat.padEnd(24)} : ${String(info.totalCount).padStart(5)} institutions across ${info.statesCount} state(s)`);
    } else {
      console.log(`   • ${cat.padEnd(24)} :     0 institutions (ready for upcoming state files)`);
    }
  }
  console.log(`   Registry: ${path.relative(ROOT_DIR, REGISTRY_PATH)}`);
  console.log(`   TS Index: ${path.relative(ROOT_DIR, GENERATED_INDEX_PATH)}\n`);
}

if (require.main === module) {
  syncInstitutions();
  require('./sync-state-profiles.cjs').syncStateProfiles(STATE_SLUG_TO_NAME);
  require('./sync-student-tools.cjs').syncStudentTools();
}

module.exports = { syncInstitutions, ALLOWED_CATEGORIES, STATE_SLUG_TO_NAME, slugify };
