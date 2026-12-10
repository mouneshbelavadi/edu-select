import {
  BaseInstitutionRecord,
  CATEGORY_DEFINITIONS,
  INSTITUTION_CATEGORIES,
  InstitutionCategory,
  InstitutionRegistry,
} from '@/types/institution';
import { compareNullablePositiveNumber, isKnownPositiveNumber } from '@/lib/provenance';
import { INSTITUTION_REGISTRY, INSTITUTION_SHARDS } from './generatedIndex';

export type InstitutionSortOption = 'nirf' | 'rating' | 'fees_asc' | 'fees_desc' | 'name';

export interface InstitutionQueryOptions {
  category?: InstitutionCategory | InstitutionCategory[] | 'all';
  state?: string;
  city?: string;
  district?: string;
  discipline?: string;
  management?: string;
  type?: string;
  collegeCategory?: string;
  exam?: string;
  branch?: string;
  minFees?: number;
  maxFees?: number;
  minRating?: number;
  sort?: InstitutionSortOption;
  stream?: string;
  search?: string;
  page?: number;
  limit?: number;
  detail?: 'summary' | 'full';
}

export interface InstitutionBranchOption {
  code: string;
  label: string;
}

export interface InstitutionFilterOptions {
  collegeCategories: string[];
  exams: string[];
  branches: InstitutionBranchOption[];
}

export const MAX_INSTITUTIONS_LIMIT = 200;

interface IndexedShard {
  category: InstitutionCategory;
  stateLower: string;
  stateSlugLower: string;
  items: BaseInstitutionRecord[];
}

const INDEXED_SHARDS: IndexedShard[] = INSTITUTION_SHARDS.map((shard) => ({
  category: shard.category,
  stateLower: shard.state.toLowerCase(),
  stateSlugLower: shard.stateSlug.toLowerCase(),
  items: shard.items,
}));

const CATEGORY_SUMMARY_LIST = INSTITUTION_CATEGORIES.map((id) => ({
  id,
  label: CATEGORY_DEFINITIONS[id].label,
  totalCount: INSTITUTION_REGISTRY.categories[id]?.totalCount || 0,
  statesCount: INSTITUTION_REGISTRY.categories[id]?.statesCount || 0,
}));

const CANONICAL_COLLEGE_CATEGORIES = [
  'IIT',
  'NIT',
  'IIIT',
  'GFTI',
  'Central',
  'State Govt',
  'Autonomous',
  'Private',
  'Aided',
  'Deemed',
] as const;

const CANONICAL_EXAM_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'JEE Main', pattern: /\bjee[\s-]*main\b/i },
  { label: 'JEE Advanced', pattern: /\bjee[\s-]*advanced\b/i },
  { label: 'KCET', pattern: /\bkcet\b/i },
  { label: 'COMEDK', pattern: /\bcomedk\b/i },
  { label: 'KEAM', pattern: /\bkeam\b/i },
  { label: 'AP EAPCET', pattern: /\bap[\s-]*eapcet\b|\beapcet\b/i },
  { label: 'TG EAPCET', pattern: /\btg[\s-]*eapcet\b|\bts[\s-]*eapcet\b/i },
  { label: 'TNEA', pattern: /\btnea\b/i },
  { label: 'MHT CET', pattern: /\bmht[\s-]*cet\b/i },
  { label: 'WBJEE', pattern: /\bwbjee\b/i },
  { label: 'GATE', pattern: /\bgate\b/i },
  { label: 'NEET UG', pattern: /\bneet[\s-]*ug\b|\bneet\b/i },
  { label: 'CAT', pattern: /\bcat\b/i },
  { label: 'CMAT', pattern: /\bcmat\b/i },
  { label: 'MAT', pattern: /\bmat\b/i },
  { label: 'XAT', pattern: /\bxat\b/i },
  { label: 'TANCET', pattern: /\btancet\b/i },
  { label: 'AP ICET', pattern: /\bap[\s-]*icet\b/i },
  { label: 'TG ICET', pattern: /\btg[\s-]*icet\b/i },
  { label: 'CLAT', pattern: /\bclat\b/i },
  { label: 'NATA', pattern: /\bnata\b/i },
  { label: 'CUET', pattern: /\bcuet\b/i },
  { label: 'ICAR AIEEA', pattern: /\bicar[\s-]*aieea\b/i },
  { label: 'AP POLYCET', pattern: /\bap[\s-]*polycet\b/i },
  { label: 'TG POLYCET', pattern: /\btg[\s-]*polycet\b/i },
];

const BRANCH_METADATA: Array<{ code: string; label: string; aliases: string[] }> = [
  { code: 'CSE', label: 'Computer Science (CSE)', aliases: ['cse', 'cs', 'computer science', 'computer engineering'] },
  { code: 'IT', label: 'Information Technology (IT)', aliases: ['it', 'information technology'] },
  { code: 'ISE', label: 'Information Science (ISE)', aliases: ['ise', 'is', 'information science'] },
  { code: 'AI', label: 'AI & Machine Learning (AI)', aliases: ['ai', 'aiml', 'ad', 'artificial intelligence', 'machine learning'] },
  { code: 'DS', label: 'Data Science (DS)', aliases: ['ds', 'data science'] },
  { code: 'CY', label: 'Cyber Security (CY)', aliases: ['cy', 'cyber security'] },
  { code: 'ECE', label: 'Electronics & Comm (ECE)', aliases: ['ece', 'ec', 'et', 'electronics & communication', 'electronics and communication', 'e&tc'] },
  { code: 'EEE', label: 'Electrical & Electronics (EEE)', aliases: ['eee', 'ee', 'electrical & electronics', 'electrical and electronics', 'electrical engineering'] },
  { code: 'ME', label: 'Mechanical Engg (ME)', aliases: ['me', 'mech', 'mechanical'] },
  { code: 'CIVIL', label: 'Civil Engg (CIVIL)', aliases: ['civil', 'ce', 'civil engineering'] },
  { code: 'CHE', label: 'Chemical Engg (CHE)', aliases: ['che', 'ch', 'chemical'] },
  { code: 'AERO', label: 'Aerospace / Aeronautical (AERO)', aliases: ['aero', 'ae', 'aerospace', 'aeronautical'] },
  { code: 'BT', label: 'Biotechnology (BT)', aliases: ['bt', 'biotech', 'biotechnology'] },
  { code: 'BME', label: 'Biomedical Engg (BME)', aliases: ['bme', 'bm', 'biomedical'] },
  { code: 'MME', label: 'Metallurgical & Materials (MME)', aliases: ['mme', 'metallurg', 'materials'] },
  { code: 'MIN', label: 'Mining Engg (MIN)', aliases: ['min', 'mining'] },
  { code: 'PE', label: 'Petroleum Engg (PE)', aliases: ['pe', 'petroleum'] },
  { code: 'FT', label: 'Food Technology (FT)', aliases: ['ft', 'food technology'] },
];

const BRANCH_ALIAS_LOOKUP = new Map<string, { codes: Set<string>; textTerms: string[] }>();
for (const entry of BRANCH_METADATA) {
  const codes = new Set<string>();
  const textTerms: string[] = [];
  for (const alias of [entry.code.toLowerCase(), ...entry.aliases]) {
    if (alias.length <= 4 && /^[a-z0-9]+$/.test(alias)) {
      codes.add(alias);
    } else {
      textTerms.push(alias);
    }
  }
  if (entry.code === 'ME') codes.add('mech');
  if (entry.code === 'CIVIL') codes.add('civil');
  BRANCH_ALIAS_LOOKUP.set(entry.code.toLowerCase(), { codes, textTerms });
  for (const alias of entry.aliases) {
    if (/^[a-z0-9]+$/.test(alias)) {
      BRANCH_ALIAS_LOOKUP.set(alias, { codes, textTerms });
    }
  }
}

interface IndexedMeta {
  searchHaystack: string;
  examHaystack: string;
  examHaystackNorm: string;
  nameLower: string;
  nirfTier: number;
  nirfRankScore: number;
  branchCodes: Set<string>;
  courseTextLower: string;
}

const itemMetaCache = new WeakMap<BaseInstitutionRecord, IndexedMeta>();

function normalizeTokenText(raw: string): string {
  return raw.toLowerCase().replace(/[/(),.-]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getNirfSortMetrics(item: BaseInstitutionRecord): { tier: number; score: number } {
  if (isKnownPositiveNumber(item.nirfRank2025)) {
    return { tier: 1, score: item.nirfRank2025 };
  }
  const band = typeof item.nirfBand2025 === 'string' ? item.nirfBand2025.trim() : '';
  if (band) {
    const match = band.match(/^(\d+)/);
    return { tier: 2, score: match ? Number.parseInt(match[1], 10) : 500 };
  }
  return { tier: 3, score: Number.POSITIVE_INFINITY };
}

function getItemMeta(item: BaseInstitutionRecord): IndexedMeta {
  const cached = itemMetaCache.get(item);
  if (cached !== undefined) return cached;

  const searchParts: string[] = [];
  const examParts: string[] = [];
  const branchCodes = new Set<string>();
  const courseParts: string[] = [];

  if (item.name) searchParts.push(item.name);
  if (item.code) searchParts.push(item.code);
  if (item.city) searchParts.push(item.city);
  if (item.district) searchParts.push(item.district);
  if (item.state) searchParts.push(item.state);
  if (item.course) {
    const cStr = String(item.course);
    searchParts.push(cStr);
    courseParts.push(cStr);
  }
  if (item.discipline) searchParts.push(String(item.discipline));
  if (item.address) searchParts.push(String(item.address));
  if (item.institutionCategory) searchParts.push(String(item.institutionCategory));
  if (item.typeDetail) searchParts.push(String(item.typeDetail));
  if (item.affiliation) searchParts.push(String(item.affiliation));

  if (typeof item.entranceExam === 'string' && item.entranceExam.trim()) {
    searchParts.push(item.entranceExam);
    examParts.push(item.entranceExam);
  }
  if (Array.isArray(item.entranceExams)) {
    for (const ex of item.entranceExams) {
      if (!ex) continue;
      const chunk = `${ex.exam || ''} ${ex.code || ''}`.trim();
      if (chunk) {
        searchParts.push(chunk);
        examParts.push(chunk);
      }
    }
  }
  if (Array.isArray(item.admissionRoutes)) {
    for (const route of item.admissionRoutes) {
      if (typeof route === 'string' && route.trim()) {
        searchParts.push(route);
        examParts.push(route);
      }
    }
  }
  if (typeof item.routeNote === 'string' && item.routeNote.trim()) {
    searchParts.push(item.routeNote);
    examParts.push(item.routeNote);
  }
  if (Array.isArray(item.courses)) {
    for (const crs of item.courses) {
      if (!crs) continue;
      if (typeof crs.branchCode === 'string' && crs.branchCode.trim()) {
        const codeLower = crs.branchCode.trim().toLowerCase();
        branchCodes.add(codeLower);
        searchParts.push(crs.branchCode);
      }
      if (typeof crs.name === 'string' && crs.name.trim()) {
        searchParts.push(crs.name);
        courseParts.push(crs.name);
      }
    }
  }
  if (Array.isArray(item.coursesOffered)) {
    for (const crs of item.coursesOffered) {
      if (typeof crs === 'string' && crs.trim()) {
        searchParts.push(crs);
        courseParts.push(crs);
      }
    }
  }
  if (Array.isArray(item.streams)) {
    for (const st of item.streams) {
      if (typeof st === 'string' && st.trim()) {
        searchParts.push(st);
      }
    }
  }

  const examHaystack = examParts.join(' ').toLowerCase();
  const courseTextLower = courseParts.join(' ').toLowerCase();
  const nirf = getNirfSortMetrics(item);

  const meta: IndexedMeta = {
    searchHaystack: searchParts.join(' ').toLowerCase(),
    examHaystack,
    examHaystackNorm: normalizeTokenText(examHaystack),
    nameLower: (item.name || '').trim().toLowerCase(),
    nirfTier: nirf.tier,
    nirfRankScore: nirf.score,
    branchCodes,
    courseTextLower,
  };
  itemMetaCache.set(item, meta);
  return meta;
}

function matchesSearch(item: BaseInstitutionRecord, queryLower: string): boolean {
  const haystack = getItemMeta(item).searchHaystack;
  if (haystack.includes(queryLower)) return true;

  const cleanQuery = normalizeTokenText(queryLower);
  if (cleanQuery && haystack.includes(cleanQuery)) return true;

  const words = cleanQuery.split(' ').filter((w) => w.length > 1);
  return words.length > 1 && words.every((w) => haystack.includes(w));
}

function matchesCollegeCategory(item: BaseInstitutionRecord, categoryFilter: string): boolean {
  const cat = categoryFilter.trim().toLowerCase();
  const instCat = (item.institutionCategory || '').toLowerCase();
  const colType = (item.type || item.managementType || item.management || '').toLowerCase();
  const typeDetail = (item.typeDetail || '').toLowerCase();
  const name = (item.name || '').toLowerCase();

  switch (cat) {
    case 'iit':
      return (
        instCat === 'iit' ||
        name.startsWith('iit ') ||
        name.includes('indian institute of technology') ||
        typeDetail.includes('indian institute of technology')
      );
    case 'nit':
      return (
        instCat === 'nit' ||
        instCat === 'nit_new' ||
        instCat.startsWith('nit') ||
        name.startsWith('nit ') ||
        name.includes('national institute of technology') ||
        typeDetail.includes('national institute of technology')
      );
    case 'iiit':
      return (
        instCat.includes('iiit') ||
        name.startsWith('iiit ') ||
        name.includes('indian institute of information technology') ||
        name.includes('international institute of information technology') ||
        typeDetail.includes('iiit')
      );
    case 'gfti':
      return (
        instCat.includes('gfti') ||
        instCat === 'ini_central' ||
        typeDetail.includes('gfti') ||
        typeDetail.includes('centrally funded')
      );
    case 'autonomous':
      return (
        instCat.includes('autonomous') ||
        typeDetail.includes('autonomous') ||
        colType.includes('autonomous') ||
        name.includes('(autonomous)')
      );
    case 'central':
    case 'central univ':
    case 'central university':
      return instCat.includes('central') || instCat === 'ini_central' || typeDetail.includes('central') || colType.includes('central');
    case 'state govt':
    case 'state government':
    case 'state':
    case 'state_univ':
      return (
        instCat.includes('state') ||
        typeDetail.includes('state government') ||
        typeDetail.includes('state university') ||
        (colType.includes('government') && !instCat.includes('iit') && !instCat.includes('nit') && !instCat.includes('central'))
      );
    case 'private':
    case 'private_univ':
      return instCat.includes('private') || instCat.includes('aided') || colType.includes('private') || typeDetail.includes('private');
    case 'aided':
      return instCat.includes('aided') || colType.includes('aided') || typeDetail.includes('aided');
    case 'deemed':
    case 'deemed university':
      return instCat.includes('deemed') || colType.includes('deemed') || typeDetail.includes('deemed');
    default:
      return instCat === cat || instCat.includes(cat) || colType.includes(cat) || typeDetail.includes(cat);
  }
}

function matchesManagementOrType(item: BaseInstitutionRecord, filterValue: string): boolean {
  const q = filterValue.trim().toLowerCase();
  const typeStr = (item.type || '').toLowerCase();
  const mgmtTypeStr = (item.managementType || '').toLowerCase();
  const mgmtStr = (item.management || '').toLowerCase();
  const typeDetailStr = (item.typeDetail || '').toLowerCase();
  const instCatStr = (item.institutionCategory || '').toLowerCase();
  const primaryMgmt = `${typeStr} ${mgmtTypeStr} ${mgmtStr}`.trim();
  const allCombined = `${primaryMgmt} ${typeDetailStr} ${instCatStr}`.trim();

  if (q === 'government' || q === 'govt') {
    if (typeStr === 'government') return true;
    const isPrivateAided = mgmtTypeStr.startsWith('private') || mgmtStr.startsWith('private');
    if (isPrivateAided) return false;
    return (
      /\b(government|govt|central university|state university|municipal)\b/.test(primaryMgmt) ||
      instCatStr === 'iit' ||
      instCatStr.startsWith('nit') ||
      instCatStr === 'ini_central' ||
      instCatStr === 'central_univ' ||
      instCatStr === 'state_univ' ||
      instCatStr === 'state'
    );
  }
  if (q === 'private') {
    return (
      typeStr === 'private' ||
      mgmtTypeStr.includes('private') ||
      mgmtStr.includes('private') ||
      instCatStr === 'private' ||
      instCatStr === 'private_univ'
    );
  }
  if (q === 'aided') {
    return allCombined.includes('aided');
  }
  if (q === 'deemed') {
    return allCombined.includes('deemed');
  }
  return allCombined.includes(q);
}

function matchesExam(item: BaseInstitutionRecord, examQuery: string): boolean {
  const meta = getItemMeta(item);
  const rawLower = examQuery.trim().toLowerCase();
  if (!rawLower) return true;
  if (meta.examHaystack.includes(rawLower)) return true;

  const normQuery = normalizeTokenText(rawLower);
  if (normQuery && meta.examHaystackNorm.includes(normQuery)) return true;

  // Also check courses/course names as fallback if exam wasn't listed separately
  if (meta.courseTextLower.includes(rawLower)) return true;
  return false;
}

function matchesBranch(item: BaseInstitutionRecord, branchQuery: string): boolean {
  const meta = getItemMeta(item);
  const rawLower = branchQuery.trim().toLowerCase();
  if (!rawLower) return true;

  const aliasEntry = BRANCH_ALIAS_LOOKUP.get(rawLower);
  if (aliasEntry) {
    let matchFound = false;
    aliasEntry.codes.forEach((code) => {
      if (meta.branchCodes.has(code)) matchFound = true;
    });
    if (matchFound) return true;
    if (aliasEntry.textTerms.some((term) => meta.courseTextLower.includes(term))) {
      return true;
    }
  }

  if (meta.branchCodes.has(rawLower)) return true;
  if (rawLower.length <= 3 && /^[a-z0-9]+$/.test(rawLower)) {
    const wordRegex = new RegExp(`\\b${rawLower}\\b`, 'i');
    return wordRegex.test(meta.courseTextLower);
  }
  return meta.courseTextLower.includes(rawLower);
}

function compareItems(a: BaseInstitutionRecord, b: BaseInstitutionRecord, sort: InstitutionSortOption): number {
  const metaA = getItemMeta(a);
  const metaB = getItemMeta(b);

  if (sort === 'rating') {
    const ratingCmp = compareNullablePositiveNumber(a.rating, b.rating, 'desc');
    if (ratingCmp !== 0) return ratingCmp;
    if (metaA.nirfTier !== metaB.nirfTier) return metaA.nirfTier - metaB.nirfTier;
    if (metaA.nirfRankScore !== metaB.nirfRankScore) return metaA.nirfRankScore - metaB.nirfRankScore;
    return metaA.nameLower < metaB.nameLower ? -1 : metaA.nameLower > metaB.nameLower ? 1 : 0;
  }

  if (sort === 'fees_asc') {
    const feeCmp = compareNullablePositiveNumber(a.fees, b.fees, 'asc');
    if (feeCmp !== 0) return feeCmp;
    return metaA.nameLower < metaB.nameLower ? -1 : metaA.nameLower > metaB.nameLower ? 1 : 0;
  }

  if (sort === 'fees_desc') {
    const feeCmp = compareNullablePositiveNumber(a.fees, b.fees, 'desc');
    if (feeCmp !== 0) return feeCmp;
    return metaA.nameLower < metaB.nameLower ? -1 : metaA.nameLower > metaB.nameLower ? 1 : 0;
  }

  if (sort === 'name') {
    if (metaA.nameLower !== metaB.nameLower) {
      return metaA.nameLower < metaB.nameLower ? -1 : 1;
    }
    return 0;
  }

  // Default: 'nirf' (exact NIRF rank asc -> NIRF band asc -> unranked by rating desc, then name asc)
  if (metaA.nirfTier !== metaB.nirfTier) {
    return metaA.nirfTier - metaB.nirfTier;
  }
  if (metaA.nirfRankScore !== metaB.nirfRankScore) {
    return metaA.nirfRankScore - metaB.nirfRankScore;
  }
  const ratingCmp = compareNullablePositiveNumber(a.rating, b.rating, 'desc');
  if (ratingCmp !== 0) return ratingCmp;
  return metaA.nameLower < metaB.nameLower ? -1 : metaA.nameLower > metaB.nameLower ? 1 : 0;
}

function collectFilterOptions(scopedItems: BaseInstitutionRecord[]): InstitutionFilterOptions {
  const presentCategories = new Set<string>();
  const examCounts = new Map<string, number>();
  const presentBranchCodes = new Set<string>();

  for (let i = 0; i < scopedItems.length; i++) {
    const item = scopedItems[i];
    const meta = getItemMeta(item);

    for (const cat of CANONICAL_COLLEGE_CATEGORIES) {
      if (!presentCategories.has(cat) && matchesCollegeCategory(item, cat)) {
        presentCategories.add(cat);
      }
    }

    if (meta.examHaystack) {
      for (const ex of CANONICAL_EXAM_PATTERNS) {
        if (ex.pattern.test(meta.examHaystack)) {
          examCounts.set(ex.label, (examCounts.get(ex.label) || 0) + 1);
        }
      }
      if (typeof item.entranceExam === 'string' && item.entranceExam.trim()) {
        const parts = item.entranceExam.split('/').map((s) => s.trim()).filter(Boolean);
        for (const part of parts) {
          if (part.length <= 30 && !/^(merit|institutional|direct)/i.test(part)) {
            const alreadyCanonical = CANONICAL_EXAM_PATTERNS.some((ex) => ex.pattern.test(part));
            if (!alreadyCanonical) {
              examCounts.set(part, (examCounts.get(part) || 0) + 1);
            }
          }
        }
      }
    }

    meta.branchCodes.forEach((code) => {
      presentBranchCodes.add(code);
    });
  }

  const collegeCategories = CANONICAL_COLLEGE_CATEGORIES.filter((c) => presentCategories.has(c));
  const exams = Array.from(examCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 24)
    .map(([label]) => label);

  const branches: InstitutionBranchOption[] = [];
  for (const entry of BRANCH_METADATA) {
    const entryLookup = BRANCH_ALIAS_LOOKUP.get(entry.code.toLowerCase());
    const hasMatch =
      entryLookup &&
      Array.from(entryLookup.codes).some((code) => presentBranchCodes.has(code));
    if (hasMatch) {
      branches.push({ code: entry.code, label: entry.label });
    }
  }

  return {
    collegeCategories,
    exams,
    branches,
  };
}

/**
 * Strips heavy nested prose/raw fields for paginated directory responses while preserving
 * all card, navigation, filter, and provenance fields.
 */
export function toInstitutionSummary(item: BaseInstitutionRecord): BaseInstitutionRecord {
  const summary: BaseInstitutionRecord = {
    id: item.id,
    slug: item.slug,
    name: item.name,
    category: item.category,
    state: item.state,
    stateSlug: item.stateSlug,
    city: item.city,
  };

  if (item.uid !== undefined) summary.uid = item.uid;
  if (item.district !== undefined) summary.district = item.district;
  if (item.code !== undefined) summary.code = item.code;
  if (item.sourceCollection !== undefined) summary.sourceCollection = item.sourceCollection;
  if (item.nirfRank2025 !== undefined) summary.nirfRank2025 = item.nirfRank2025;
  if (item.nirfBand2025 !== undefined) summary.nirfBand2025 = item.nirfBand2025;
  if (item.managementType !== undefined) summary.managementType = item.managementType;
  if (item.management !== undefined) summary.management = item.management;
  if (item.typeDetail !== undefined) summary.typeDetail = item.typeDetail;
  if (item.type !== undefined) summary.type = item.type;
  if (item.institutionCategory !== undefined) summary.institutionCategory = item.institutionCategory;
  if (item.approval !== undefined) summary.approval = item.approval;
  if (item.affiliation !== undefined) summary.affiliation = item.affiliation;
  if (item.discipline !== undefined) summary.discipline = item.discipline;
  if (item.course !== undefined) summary.course = item.course;
  if (item.entranceExam !== undefined) summary.entranceExam = item.entranceExam;
  if (Array.isArray(item.entranceExams)) summary.entranceExams = item.entranceExams;
  if (item.totalApprovedSeats !== undefined) summary.totalApprovedSeats = item.totalApprovedSeats;
  if (item.govQuotaSeats !== undefined) summary.govQuotaSeats = item.govQuotaSeats;
  if (item.seatCountVerified !== undefined) summary.seatCountVerified = item.seatCountVerified;
  if (item.seatSourceUrl !== undefined) summary.seatSourceUrl = item.seatSourceUrl;
  if (item.seatAcademicYear !== undefined) summary.seatAcademicYear = item.seatAcademicYear;
  if (item.fees !== undefined) summary.fees = item.fees;
  if (item.feesDisplay !== undefined) summary.feesDisplay = item.feesDisplay;
  if (item.feesIsEstimate !== undefined) summary.feesIsEstimate = item.feesIsEstimate;
  if (item.rating !== undefined) summary.rating = item.rating;
  if (item.ratingDisplay !== undefined) summary.ratingDisplay = item.ratingDisplay;
  if (item.established !== undefined) summary.established = item.established;
  if (item.establishedYear !== undefined) summary.establishedYear = item.establishedYear;
  if (item.totalBranchesOffered !== undefined) summary.totalBranchesOffered = item.totalBranchesOffered;

  if (Array.isArray(item.streams)) summary.streams = item.streams;
  if (Array.isArray(item.coursesOffered)) summary.coursesOffered = item.coursesOffered;
  if (Array.isArray(item.courses)) {
    summary.courses = item.courses.map((c: Record<string, unknown>) => ({
      ...(c.branchCode ? { branchCode: c.branchCode } : {}),
      ...(c.name ? { name: c.name } : {}),
    }));
  }

  if (item.website !== undefined) summary.website = item.website;
  if (item.officialWebsite !== undefined) summary.officialWebsite = item.officialWebsite;
  if (item.officialUrl !== undefined) summary.officialUrl = item.officialUrl;
  if (Array.isArray(item.sourceUrls)) summary.sourceUrls = item.sourceUrls;
  if (item.source !== undefined) summary.source = item.source;
  if (item.source_url !== undefined) summary.source_url = item.source_url;
  if (item.sourceUrl !== undefined) summary.sourceUrl = item.sourceUrl;
  if (item.dataSource !== undefined) summary.dataSource = item.dataSource;
  if (item.data_year !== undefined) summary.data_year = item.data_year;
  if (item.last_verified_at !== undefined) summary.last_verified_at = item.last_verified_at;
  if (item.lastVerified !== undefined) summary.lastVerified = item.lastVerified;
  if (item.confidence !== undefined) summary.confidence = item.confidence;
  if (item.status !== undefined) summary.status = item.status;
  if (item.verificationStatus !== undefined) summary.verificationStatus = item.verificationStatus;
  if (item.officialEvidence !== undefined) summary.officialEvidence = item.officialEvidence;
  if (item.needsReview !== undefined) summary.needsReview = item.needsReview;

  return summary;
}

export function getInstitutionRegistry(): InstitutionRegistry {
  return INSTITUTION_REGISTRY;
}

/**
 * Returns institutions strictly scoped by category and/or state so datasets never bleed into each other.
 */
export function getInstitutionsByScope(
  categories?: InstitutionCategory | InstitutionCategory[] | 'all',
  state?: string
): BaseInstitutionRecord[] {
  const allowedSet: Set<InstitutionCategory> | null =
    !categories || categories === 'all'
      ? null
      : new Set(Array.isArray(categories) ? categories : [categories]);

  const normalizedState = state ? state.trim().toLowerCase() : null;

  const result: BaseInstitutionRecord[] = [];
  for (const shard of INDEXED_SHARDS) {
    if (allowedSet && !allowedSet.has(shard.category)) continue;
    if (
      normalizedState &&
      normalizedState !== 'all' &&
      shard.stateLower !== normalizedState &&
      shard.stateSlugLower !== normalizedState
    ) {
      continue;
    }
    for (let i = 0; i < shard.items.length; i++) {
      result.push(shard.items[i]);
    }
  }
  return result;
}

export function queryInstitutions(options: InstitutionQueryOptions) {
  const {
    category = 'all',
    state,
    city,
    district,
    discipline,
    management,
    type,
    collegeCategory,
    exam,
    branch,
    minFees,
    maxFees,
    minRating,
    sort = 'nirf',
    stream,
    search,
    page = 1,
    limit = 30,
    detail = 'summary',
  } = options;

  const allowedSet: Set<InstitutionCategory> | null =
    !category || category === 'all'
      ? null
      : new Set(Array.isArray(category) ? category : [category]);

  const normalizedState = state ? state.trim().toLowerCase() : null;
  const cityLower = city && city !== 'All' ? city.trim().toLowerCase() : null;
  const distLower = district && district !== 'All' ? district.trim().toLowerCase() : null;
  const discLower = discipline && discipline !== 'All' ? discipline.trim().toLowerCase() : null;
  const mgmtFilter = management && management !== 'All' ? management.trim() : null;
  const typeFilter = type && type !== 'All' ? type.trim() : null;
  const collegeCatFilter = collegeCategory && collegeCategory !== 'All' ? collegeCategory.trim() : null;
  const examFilter = exam && exam !== 'All' ? exam.trim() : null;
  const branchFilter = branch && branch !== 'All' ? branch.trim() : null;
  const streamLower = stream && stream !== 'All' ? stream.trim().toLowerCase() : null;
  const queryLower = search && search.trim() ? search.trim().slice(0, 200).toLowerCase() : null;

  const hasMinFees = typeof minFees === 'number' && Number.isFinite(minFees);
  const hasMaxFees = typeof maxFees === 'number' && Number.isFinite(maxFees);
  const hasMinRating = typeof minRating === 'number' && Number.isFinite(minRating);

  const safeLimit = Math.min(MAX_INSTITUTIONS_LIMIT, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 30));
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const offset = (safePage - 1) * safeLimit;

  const scopedItems: BaseInstitutionRecord[] = [];
  const filteredItems: BaseInstitutionRecord[] = [];

  for (const shard of INDEXED_SHARDS) {
    if (allowedSet && !allowedSet.has(shard.category)) continue;
    if (
      normalizedState &&
      normalizedState !== 'all' &&
      shard.stateLower !== normalizedState &&
      shard.stateSlugLower !== normalizedState
    ) {
      continue;
    }

    const shardItems = shard.items;
    for (let i = 0; i < shardItems.length; i++) {
      const item = shardItems[i];
      scopedItems.push(item);

      if (cityLower && (item.city || '').toLowerCase() !== cityLower) continue;
      if (distLower && (item.district || item.city || '').toLowerCase() !== distLower) continue;
      if (discLower && (item.discipline || '').toLowerCase() !== discLower) continue;
      if (mgmtFilter && !matchesManagementOrType(item, mgmtFilter)) continue;
      if (typeFilter && !matchesManagementOrType(item, typeFilter)) continue;
      if (collegeCatFilter && !matchesCollegeCategory(item, collegeCatFilter)) continue;
      if (examFilter && !matchesExam(item, examFilter)) continue;
      if (branchFilter && !matchesBranch(item, branchFilter)) continue;
      if (hasMinFees && (!isKnownPositiveNumber(item.fees) || item.fees < minFees!)) continue;
      if (hasMaxFees && (!isKnownPositiveNumber(item.fees) || item.fees > maxFees!)) continue;
      if (hasMinRating && (!isKnownPositiveNumber(item.rating) || item.rating < minRating!)) continue;
      if (
        streamLower &&
        !(Array.isArray(item.streams) && item.streams.some((s: string) => s.toLowerCase() === streamLower))
      ) {
        continue;
      }
      if (queryLower && !matchesSearch(item, queryLower)) continue;

      filteredItems.push(item);
    }
  }

  filteredItems.sort((a, b) => compareItems(a, b, sort));

  const total = filteredItems.length;
  const totalPages = Math.ceil(total / safeLimit) || 1;
  const pageSlice = filteredItems.slice(offset, offset + safeLimit);
  const pageItems = detail === 'full' ? pageSlice : pageSlice.map(toInstitutionSummary);
  const filterOptions = collectFilterOptions(scopedItems);

  return {
    data: pageItems,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
    categories: CATEGORY_SUMMARY_LIST,
    filterOptions,
  };
}
