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
  for (const shard of INSTITUTION_SHARDS) {
    if (allowedSet && !allowedSet.has(shard.category)) continue;
    if (
      normalizedState &&
      normalizedState !== 'all' &&
      shard.state.toLowerCase() !== normalizedState &&
      shard.stateSlug !== normalizedState
    ) {
      continue;
    }
    result.push(...shard.items);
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
  } = options;

  let filtered = getInstitutionsByScope(category, state);

  if (city && city !== 'All') {
    const cityLower = city.trim().toLowerCase();
    filtered = filtered.filter((item) => (item.city || '').toLowerCase() === cityLower);
  }

  if (district && district !== 'All') {
    const distLower = district.trim().toLowerCase();
    filtered = filtered.filter(
      (item) => (item.district || item.city || '').toLowerCase() === distLower
    );
  }

  if (discipline && discipline !== 'All') {
    const discLower = discipline.trim().toLowerCase();
    filtered = filtered.filter((item) => (item.discipline || '').toLowerCase() === discLower);
  }

  if (management && management !== 'All') {
    const mgmtLower = management.trim().toLowerCase();
    filtered = filtered.filter((item) =>
      (item.managementType || item.management || item.type || '').toLowerCase().includes(mgmtLower)
    );
  }

  if (stream && stream !== 'All') {
    const streamLower = stream.trim().toLowerCase();
    filtered = filtered.filter(
      (item) => Array.isArray(item.streams) && item.streams.some((s: string) => s.toLowerCase() === streamLower)
    );
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter((item) => {
      const hay = [
        item.name,
        item.code,
        item.city,
        item.district,
        item.state,
        item.course,
        item.discipline,
        item.address,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  const safeLimit = Math.min(500, Math.max(1, limit));
  const safePage = Math.max(1, page);
  const total = filtered.length;
  const totalPages = Math.ceil(total / safeLimit) || 1;
  const offset = (safePage - 1) * safeLimit;
  const items = filtered.slice(offset, offset + safeLimit);

  return {
    data: items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
    categories: INSTITUTION_CATEGORIES.map((id) => ({
      id,
      label: CATEGORY_DEFINITIONS[id].label,
      totalCount: INSTITUTION_REGISTRY.categories[id]?.totalCount || 0,
      statesCount: INSTITUTION_REGISTRY.categories[id]?.statesCount || 0,
    })),
  };
}
