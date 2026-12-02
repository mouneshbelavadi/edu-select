import { getInstitutionsByScope } from './institutions/repository';
import { CollegeQueryInput } from './validation/college';
import { db } from './db';
import { PlacementStats } from '@/types/careerData';

import type { ProvenanceInput } from '@/types/provenance';
import { compareNullablePositiveNumber, isKnownPositiveNumber } from '@/lib/provenance';

export interface CollegeDetail extends ProvenanceInput {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  type: string | null;
  rating: number | null;
  ratingDisplay?: string | null;
  fees: number | null;
  feesDisplay?: string | null;
  overview?: string | null;
  placementText?: string | null;
  reviewsText?: string | null;
  entranceExams: { exam: string; code: string }[];
  courses: {
    id: string;
    name: string;
    branchCode: string;
    duration: string;
    feesDisplay?: string | null;
    seats?: number | null;
  }[];
  totalBranchesOffered?: number;
  affiliation?: string | null;
  approval?: string | null;
  dataSource?: string | null;
  lastVerified?: string | null;
  imageUrl?: string | null;

  // RealCollegeExtras optional fields
  typeDetail?: string | null;
  institutionCategory?: string | null;
  ratingBasis?: string | null;
  nirfRank2025?: number | null;
  nirfBand2025?: string | null;
  nirfNote?: string | null;
  feesMax?: number | null;
  feesIsEstimate?: boolean | null;
  placementStats?: PlacementStats | null;
  admissionRoutes?: string[];
  routeNote?: string | null;
  coursesNote?: string | null;
  established?: number | null;
  verificationStatus?: string | null;
  sourceUrls?: string[];
  isRealData?: boolean;
}

// In-memory overrides cache for development or when DB is unreachable
const devOverrides = new Map<string, Partial<CollegeDetail>>();
let cachedOverridesMap: Map<string, Partial<CollegeDetail>> | null = null;
let lastOverridesFetchTime = 0;
const OVERRIDES_CACHE_TTL_MS = 60 * 1000; // 1 minute cache

async function getOverridesMap(): Promise<Map<string, Partial<CollegeDetail>>> {
  const now = Date.now();
  if (cachedOverridesMap && now - lastOverridesFetchTime < OVERRIDES_CACHE_TTL_MS) {
    return cachedOverridesMap;
  }

  const map = new Map<string, Partial<CollegeDetail>>(devOverrides);
  if (!process.env.DATABASE_URL) {
    cachedOverridesMap = map;
    lastOverridesFetchTime = now;
    return map;
  }

  try {
    // 1.5s timeout protection so Neon cold starts or pool timeouts never block UI
    const queryPromise = db.collegeOverride.findMany();
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('CollegeOverride query timeout')), 1500)
    );
    const overrides = (await Promise.race([queryPromise, timeoutPromise])) as any[];

    for (const ov of overrides) {
      map.set(ov.collegeId, ov.data as Partial<CollegeDetail>);
    }
  } catch {
    // Database unreachable or timeout, gracefully fall back to verified static data
  }

  cachedOverridesMap = map;
  lastOverridesFetchTime = now;
  return map;
}

async function getMergedDataset(): Promise<CollegeDetail[]> {
  const staticDataset = getInstitutionsByScope('engineering') as unknown as CollegeDetail[];
  const overridesMap = await getOverridesMap();
  if (overridesMap.size === 0) {
    return staticDataset;
  }
  return staticDataset.map((c) => {
    const override = overridesMap.get(c.id);
    return override ? { ...c, ...override } : c;
  });
}

function matchesCategory(college: CollegeDetail, categoryFilter: string): boolean {
  const cat = categoryFilter.trim().toLowerCase();
  const instCat = (college.institutionCategory || '').toLowerCase();
  const colType = (college.type || '').toLowerCase();
  const typeDetail = (college.typeDetail || '').toLowerCase();
  const name = college.name.toLowerCase();

  switch (cat) {
    case 'iit':
      return instCat === 'iit' || name.startsWith('iit ') || name.includes('indian institute of technology');
    case 'nit':
      return instCat.includes('nit') || name.startsWith('nit ') || name.includes('national institute of technology');
    case 'iiit':
      return instCat.includes('iiit') || name.startsWith('iiit ') || name.includes('information technology') || typeDetail.includes('iiit');
    case 'central':
      return instCat.includes('central') || instCat === 'ini_central' || typeDetail.includes('central');
    case 'state govt':
    case 'state government':
    case 'state':
      return (
        instCat.includes('state') ||
        typeDetail.includes('state government') ||
        (colType === 'government' && !instCat.includes('iit') && !instCat.includes('nit') && !instCat.includes('central'))
      );
    case 'private':
      return instCat.includes('private') || instCat.includes('aided') || colType === 'private' || typeDetail.includes('private');
    case 'deemed':
      return instCat.includes('deemed') || colType === 'deemed' || typeDetail.includes('deemed');
    default:
      return instCat.includes(cat) || colType.includes(cat) || typeDetail.includes(cat);
  }
}

function getNirfSortScore(college: CollegeDetail): number {
  if (college.nirfRank2025 !== null && college.nirfRank2025 !== undefined && !isNaN(college.nirfRank2025)) {
    return college.nirfRank2025;
  }
  if (college.nirfBand2025 === '101-150') return 125;
  if (college.nirfBand2025 === '151-200') return 175;
  return 999999;
}

export function filterAndSortColleges(
  dataset: readonly CollegeDetail[],
  params: Partial<CollegeQueryInput>
): CollegeDetail[] {
  const {
    search,
    city,
    state,
    type,
    category,
    exam,
    branch,
    minFees,
    maxFees,
    minRating,
    sortBy = 'nirf',
    sortOrder = 'asc',
  } = params;

  let filtered = [...dataset];

  if (search) {
    const rawQ = search.toLowerCase().trim();
    const cleanQ = rawQ.replace(/[/(),.-]/g, ' ').replace(/\s+/g, ' ').trim();
    const words = cleanQ.split(' ').filter((w) => w.length > 1);

    filtered = filtered.filter((c) => {
      const searchableParts = [
        c.name,
        c.city,
        c.state,
        c.type,
        c.typeDetail,
        c.affiliation,
        c.overview,
        ...(c.entranceExams?.map((e) => `${e.exam} ${e.code}`) || []),
        ...(c.admissionRoutes || []),
        ...(c.courses?.map((crs) => `${crs.name} ${crs.branchCode}`) || []),
      ];
      const searchableText = searchableParts.filter(Boolean).join(' ').toLowerCase();

      // 1. Direct match on raw query or cleaned query
      if (searchableText.includes(rawQ) || searchableText.includes(cleanQ)) {
        return true;
      }

      // 2. Generic B.E. / B.Tech / Engineering matches all engineering colleges
      if (
        (rawQ.includes('b.e.') || rawQ.includes('b.tech') || rawQ.includes('bachelor of technology') || rawQ === 'engineering') &&
        !rawQ.includes('computer') &&
        !rawQ.includes('mechanical') &&
        !rawQ.includes('civil') &&
        !rawQ.includes('electrical') &&
        !rawQ.includes('electronics')
      ) {
        return Boolean(c.courses && c.courses.length > 0);
      }

      // 3. Multi-word token match (e.g. "Computer Science", "Artificial Intelligence")
      if (words.length > 0 && words.every((w) => searchableText.includes(w))) {
        return true;
      }

      return false;
    });
  }

  if (city) {
    const cityLower = city.toLowerCase();
    filtered = filtered.filter((c) => (c.city || '').toLowerCase() === cityLower);
  }

  if (state) {
    const stateLower = state.toLowerCase();
    filtered = filtered.filter((c) => (c.state || '').toLowerCase() === stateLower);
  }

  if (type) {
    filtered = filtered.filter((c) => c.type === type);
  }

  if (category) {
    filtered = filtered.filter((c) => matchesCategory(c, category));
  }

  if (exam) {
    const examQ = exam.toLowerCase();
    filtered = filtered.filter(
      (c) =>
        (c.entranceExams && c.entranceExams.some((e) => e.exam?.toLowerCase().includes(examQ) || e.code?.toLowerCase().includes(examQ))) ||
        (c.admissionRoutes && c.admissionRoutes.some((r) => r.toLowerCase().includes(examQ)))
    );
  }

  if (branch) {
    const branchQ = branch.toLowerCase();
    filtered = filtered.filter(
      (c) =>
        c.courses &&
        c.courses.some(
          (crs) =>
            (crs.branchCode || '').toLowerCase() === branchQ ||
            (crs.branchCode || '').toLowerCase().includes(branchQ) ||
            (crs.name || '').toLowerCase().includes(branchQ)
        )
    );
  }

  // Fee filters require a known positive fee so null/unknown fees are excluded (never coerced to 0).
  if (minFees !== undefined) {
    filtered = filtered.filter((c) => isKnownPositiveNumber(c.fees) && c.fees >= minFees);
  }

  if (maxFees !== undefined) {
    filtered = filtered.filter((c) => isKnownPositiveNumber(c.fees) && c.fees <= maxFees);
  }

  // minRating ignores null/non-positive ratings
  if (minRating !== undefined) {
    filtered = filtered.filter((c) => isKnownPositiveNumber(c.rating) && c.rating >= minRating);
  }

  filtered.sort((a, b) => {
    if (sortBy === 'nirf') {
      const scoreA = getNirfSortScore(a);
      const scoreB = getNirfSortScore(b);
      return sortOrder === 'desc' ? scoreB - scoreA : scoreA - scoreB;
    }

    if (sortBy === 'rating') {
      return compareNullablePositiveNumber(a.rating, b.rating, sortOrder);
    }

    if (sortBy === 'fees') {
      return compareNullablePositiveNumber(a.fees, b.fees, sortOrder);
    }

    return sortOrder === 'asc'
      ? (a.name || '').localeCompare(b.name || '')
      : (b.name || '').localeCompare(a.name || '');
  });

  return filtered;
}

export async function getColleges(params: CollegeQueryInput) {
  const { page = 1, limit = 12 } = params;

  const dataset = await getMergedDataset();
  const filtered = filterAndSortColleges(dataset, params);

  const total = filtered.length;
  const skip = (page - 1) * limit;
  const paginated = filtered.slice(skip, skip + limit);

  return {
    data: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getCollegeByIdOrSlug(identifier: string): Promise<CollegeDetail | null> {
  const cleanId = decodeURIComponent(identifier).trim().toLowerCase();
  const dataset = await getMergedDataset();

  const found = dataset.find(
    (c) =>
      c.slug.toLowerCase() === cleanId ||
      c.id.toLowerCase() === cleanId ||
      c.name.toLowerCase() === cleanId
  );

  if (found) {
    return found;
  }

  // Fallback by ID index
  const num = parseInt(identifier.replace(/[^0-9]/g, ''), 10);
  if (!isNaN(num) && num >= 1 && num <= dataset.length) {
    return dataset[num - 1];
  }

  return null;
}

export async function updateCollege(identifier: string, updates: Partial<CollegeDetail>): Promise<CollegeDetail> {
  const cleanId = decodeURIComponent(identifier).trim().toLowerCase();
  const staticDataset = getInstitutionsByScope('engineering') as unknown as CollegeDetail[];

  const existing = staticDataset.find(
    (c) =>
      c.slug.toLowerCase() === cleanId ||
      c.id.toLowerCase() === cleanId ||
      c.name.toLowerCase() === cleanId
  );

  if (!existing) {
    throw new Error('College not found');
  }

  const updated: CollegeDetail = {
    ...existing,
    ...updates,
    id: existing.id,
    slug: existing.slug,
    totalBranchesOffered: updates.courses ? updates.courses.length : existing.totalBranchesOffered,
    lastVerified: updates.lastVerified || `Edited on ${new Date().toLocaleDateString('en-IN')}`,
  };

  // Upsert into CollegeOverride in PostgreSQL
  if (process.env.DATABASE_URL) {
    try {
      await db.collegeOverride.upsert({
        where: { collegeId: existing.id },
        create: {
          collegeId: existing.id,
          data: updated as any,
        },
        update: {
          data: updated as any,
        },
      });
    } catch (err) {
      console.warn('Failed to upsert CollegeOverride in DB, saving in-memory:', err);
      devOverrides.set(existing.id, updated);
    }
  } else {
    devOverrides.set(existing.id, updated);
  }

  return updated;
}
