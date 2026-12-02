import {
  BaseInstitutionRecord,
  CATEGORY_DEFINITIONS,
  INSTITUTION_CATEGORIES,
  InstitutionCategory,
  InstitutionRegistry,
} from '@/types/institution';
import { INSTITUTION_REGISTRY, INSTITUTION_SHARDS } from './generatedIndex';

export interface InstitutionQueryOptions {
  category?: InstitutionCategory | InstitutionCategory[] | 'all';
  state?: string;
  city?: string;
  district?: string;
  discipline?: string;
  management?: string;
  stream?: string;
  search?: string;
  page?: number;
  limit?: number;
  detail?: 'summary' | 'full';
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

const searchTextCache = new WeakMap<BaseInstitutionRecord, string>();

function getSearchHaystack(item: BaseInstitutionRecord): string {
  let cached = searchTextCache.get(item);
  if (cached !== undefined) return cached;

  const parts: string[] = [];
  if (item.name) parts.push(item.name);
  if (item.code) parts.push(item.code);
  if (item.city) parts.push(item.city);
  if (item.district) parts.push(item.district);
  if (item.state) parts.push(item.state);
  if (item.course) parts.push(String(item.course));
  if (item.discipline) parts.push(String(item.discipline));
  if (item.address) parts.push(String(item.address));

  cached = parts.join(' ').toLowerCase();
  searchTextCache.set(item, cached);
  return cached;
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
  if (item.data_year !== undefined) summary.data_year = item.data_year;
  if (item.last_verified_at !== undefined) summary.last_verified_at = item.last_verified_at;
  if (item.lastVerified !== undefined) summary.lastVerified = item.lastVerified;
  if (item.confidence !== undefined) summary.confidence = item.confidence;
  if (item.status !== undefined) summary.status = item.status;
  if (item.verificationStatus !== undefined) summary.verificationStatus = item.verificationStatus;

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
  const mgmtLower = management && management !== 'All' ? management.trim().toLowerCase() : null;
  const streamLower = stream && stream !== 'All' ? stream.trim().toLowerCase() : null;
  const queryLower = search && search.trim() ? search.trim().slice(0, 200).toLowerCase() : null;

  const safeLimit = Math.min(MAX_INSTITUTIONS_LIMIT, Math.max(1, Number.isFinite(limit) ? Math.floor(limit) : 30));
  const safePage = Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1);
  const offset = (safePage - 1) * safeLimit;
  const pageEnd = offset + safeLimit;

  let total = 0;
  const pageItems: BaseInstitutionRecord[] = [];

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

      if (cityLower && (item.city || '').toLowerCase() !== cityLower) continue;
      if (distLower && (item.district || item.city || '').toLowerCase() !== distLower) continue;
      if (discLower && (item.discipline || '').toLowerCase() !== discLower) continue;
      if (
        mgmtLower &&
        !(item.managementType || item.management || item.type || '').toLowerCase().includes(mgmtLower)
      ) {
        continue;
      }
      if (
        streamLower &&
        !(Array.isArray(item.streams) && item.streams.some((s: string) => s.toLowerCase() === streamLower))
      ) {
        continue;
      }
      if (queryLower && !getSearchHaystack(item).includes(queryLower)) continue;

      if (total >= offset && total < pageEnd) {
        pageItems.push(detail === 'full' ? item : toInstitutionSummary(item));
      }
      total++;
    }
  }

  const totalPages = Math.ceil(total / safeLimit) || 1;

  return {
    data: pageItems,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
    categories: CATEGORY_SUMMARY_LIST,
  };
}
