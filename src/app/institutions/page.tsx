'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { T } from '@/components/providers/LanguageProvider';
import { ALL_INDIAN_STATES, findStateSlug } from '@/lib/constants';
import {
  CATEGORY_DEFINITIONS,
  INSTITUTION_CATEGORIES,
  type BaseInstitutionRecord,
  type InstitutionCategory,
} from '@/types/institution';
import { buildInstitutionProvenance, getTrustTier } from '@/lib/provenance';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  LinkIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  TrophyIcon,
} from '@/components/ui/Icons';

interface CategoryApiSummary {
  id: InstitutionCategory;
  label: string;
  totalCount: number;
  statesCount: number;
}

interface InstitutionsApiResponse {
  data: BaseInstitutionRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  categories: CategoryApiSummary[];
  registry?: {
    version: string;
    generatedAt: string;
    totalInstitutions: number;
    countsByCategory?: Partial<Record<InstitutionCategory, number>>;
  };
}

const fetcher = async (url: string): Promise<InstitutionsApiResponse> => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Failed to load institutions');
  }
  return res.json();
};

function isValidCategoryParam(value: string | null): value is InstitutionCategory | 'all' {
  if (!value || value === 'all') return true;
  return INSTITUTION_CATEGORIES.includes(value as InstitutionCategory);
}

function getSafeExternalUrl(item: BaseInstitutionRecord): string | null {
  const candidates = [
    item.website,
    item.officialWebsite,
    item.officialUrl,
    ...(Array.isArray(item.sourceUrls) ? item.sourceUrls : []),
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && /^https?:\/\//i.test(candidate.trim())) {
      return candidate.trim();
    }
  }
  return null;
}

function getPrimaryLink(item: BaseInstitutionRecord): { href: string; label: string } {
  if (item.sourceCollection === 'engineering' || item.category === 'engineering') {
    return {
      href: `/colleges/${encodeURIComponent(item.slug || item.id)}`,
      label: 'View College Profile',
    };
  }
  if (item.category === 'puc') {
    const params = new URLSearchParams({ search: item.name });
    if (item.state) params.set('state', item.state);
    return {
      href: `/puc-colleges?${params.toString()}`,
      label: 'Open in PUC Directory',
    };
  }
  if (
    item.category === 'medical' ||
    item.category === 'architecture' ||
    item.category === 'agriculture-veterinary'
  ) {
    const params = new URLSearchParams();
    if (item.discipline) params.set('discipline', String(item.discipline));
    if (item.state) params.set('state', item.state);
    const qs = params.toString();
    return {
      href: qs ? `/medical-allied-health?${qs}` : '/medical-allied-health',
      label: 'View Seat Matrix Directory',
    };
  }
  return {
    href: `/states/${findStateSlug(item.state)}`,
    label: 'State Admissions Guide',
  };
}

function extractProgramsList(item: BaseInstitutionRecord): string[] {
  if (Array.isArray(item.streams) && item.streams.length > 0) {
    return item.streams.map(String);
  }
  if (Array.isArray(item.courses) && item.courses.length > 0) {
    return item.courses
      .map((c: Record<string, unknown>) => String(c.branchCode || c.name || ''))
      .filter(Boolean);
  }
  if (Array.isArray(item.coursesOffered) && item.coursesOffered.length > 0) {
    return Array.from(new Set(item.coursesOffered.map(String)));
  }
  if (typeof item.course === 'string' && item.course.trim()) {
    return [item.course.trim()];
  }
  return [];
}

function InstitutionsExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawCategory = (searchParams.get('category') || 'all').toLowerCase();
  const activeCategory: InstitutionCategory | 'all' = isValidCategoryParam(rawCategory)
    ? rawCategory
    : 'all';
  const paramState = searchParams.get('state') || '';
  const paramCity = searchParams.get('city') || '';
  const paramSearch = searchParams.get('search') || '';
  const rawPage = parseInt(searchParams.get('page') || '1', 10);
  const activePage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [searchInput, setSearchInput] = useState(paramSearch);
  const [cityInput, setCityInput] = useState(paramCity);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setSearchInput(paramSearch);
  }, [paramSearch]);

  useEffect(() => {
    if (cityTimerRef.current) {
      clearTimeout(cityTimerRef.current);
      cityTimerRef.current = null;
    }
    setCityInput(paramCity);
  }, [paramCity]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
    };
  }, []);

  const updateUrl = useCallback(
    (
      updates: {
        category?: InstitutionCategory | 'all';
        state?: string;
        city?: string;
        search?: string;
        page?: number;
      },
      replace = false
    ) => {
      const nextCategory = updates.category !== undefined ? updates.category : activeCategory;
      const nextState = updates.state !== undefined ? updates.state : paramState;
      const nextCity = updates.city !== undefined ? updates.city : paramCity;
      const nextSearch = updates.search !== undefined ? updates.search : paramSearch;
      const nextPage = updates.page !== undefined ? updates.page : activePage;

      const params = new URLSearchParams();
      if (nextCategory && nextCategory !== 'all') params.set('category', nextCategory);
      if (nextState.trim()) params.set('state', nextState.trim());
      if (nextCity.trim()) params.set('city', nextCity.trim());
      if (nextSearch.trim()) params.set('search', nextSearch.trim());
      if (nextPage > 1) params.set('page', String(nextPage));

      const qs = params.toString();
      const target = qs ? `/institutions?${qs}` : '/institutions';
      if (replace) {
        router.replace(target, { scroll: false });
      } else {
        router.push(target);
      }
    },
    [activeCategory, paramState, paramCity, paramSearch, activePage, router]
  );

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      updateUrl({ search: value, page: 1 }, true);
    }, 350);
  };

  const handleCityChange = (value: string) => {
    setCityInput(value);
    if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
    cityTimerRef.current = setTimeout(() => {
      updateUrl({ city: value, page: 1 }, true);
    }, 350);
  };

  const handleResetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
    setSearchInput('');
    setCityInput('');
    router.push('/institutions');
  };

  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({
      category: activeCategory,
      page: String(activePage),
      limit: '24',
    });
    if (paramState.trim()) params.set('state', paramState.trim());
    if (paramCity.trim()) params.set('city', paramCity.trim());
    if (paramSearch.trim()) params.set('search', paramSearch.trim());
    return `/api/institutions?${params.toString()}`;
  }, [activeCategory, activePage, paramState, paramCity, paramSearch]);

  const { data, error, isLoading } = useSWR<InstitutionsApiResponse>(apiUrl, fetcher, {
    keepPreviousData: true,
  });

  const items = data?.data || [];
  const pagination = data?.pagination || { page: 1, limit: 24, total: 0, totalPages: 1 };

  const categoryTabs = useMemo(() => {
    const apiMap = new Map<InstitutionCategory, CategoryApiSummary>();
    for (const entry of data?.categories || []) {
      apiMap.set(entry.id, entry);
    }

    return INSTITUTION_CATEGORIES.map((id) => {
      const apiEntry = apiMap.get(id);
      const countFromRegistry = data?.registry?.countsByCategory?.[id];
      const count =
        typeof countFromRegistry === 'number'
          ? countFromRegistry
          : apiEntry?.totalCount ?? 0;

      return {
        id,
        label: apiEntry?.label || CATEGORY_DEFINITIONS[id].label,
        shortLabel: CATEGORY_DEFINITIONS[id].shortLabel,
        description: CATEGORY_DEFINITIONS[id].description,
        totalCount: count,
        statesCount: apiEntry?.statesCount ?? 0,
      };
    });
  }, [data]);

  const totalRegistryCount = useMemo(() => {
    if (typeof data?.registry?.totalInstitutions === 'number') {
      return data.registry.totalInstitutions;
    }
    return categoryTabs.reduce((sum, c) => sum + c.totalCount, 0);
  }, [data?.registry?.totalInstitutions, categoryTabs]);

  const activeCategoryInfo =
    activeCategory === 'all'
      ? null
      : categoryTabs.find((c) => c.id === activeCategory) || null;

  const isUpcomingEmptyCategory =
    Boolean(data) &&
    activeCategory !== 'all' &&
    activeCategoryInfo !== null &&
    activeCategoryInfo.totalCount === 0;

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-3xl flex flex-col gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-ink text-xs font-bold w-fit border border-blue-200">
              <BuildingLibraryIcon className="w-3.5 h-3.5" />
              <span><T>{"Unified Institutions Explorer"}</T></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              <T>{"Explore All Institutions Across India"}</T>
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              <T>{"Browse category-isolated directories across Engineering, Medical & Allied Health, PU Colleges, Architecture, Agriculture, Law, BBA, MBA, Polytechnic, and Degree colleges across 28 Indian states (verify current cycle rules via source links)."}</T>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-left">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Indexed Records
              </div>
              <div className="text-xl font-extrabold text-ink">
                {totalRegistryCount > 0 ? totalRegistryCount.toLocaleString('en-IN') : '—'}
              </div>
            </div>
            <Link
              href="/search"
              className="px-4 py-3 rounded-xl bg-ink hover:bg-ink-900 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2"
            >
              <SearchIcon className="w-4 h-4" />
              <span><T>{"Universal Search"}</T></span>
            </Link>
          </div>
        </section>

        {/* Accessible 10-Category Filter Tabs (+ All) */}
        <section
          aria-label="Institution Categories"
          className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs flex flex-col gap-2.5"
        >
          <div
            role="tablist"
            aria-label="Filter institutions by category"
            className="flex items-center gap-2 overflow-x-auto sm:flex-wrap pb-1 sm:pb-0"
          >
            <button
              role="tab"
              type="button"
              aria-selected={activeCategory === 'all'}
              onClick={() => updateUrl({ category: 'all', page: 1 })}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-ink text-white border-ink shadow-xs'
                  : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <span>All Categories</span>
              {totalRegistryCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                    activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {totalRegistryCount.toLocaleString('en-IN')}
                </span>
              )}
            </button>

            {categoryTabs.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => updateUrl({ category: cat.id, page: 1 })}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all inline-flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-ink text-white border-ink shadow-xs'
                      : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  <span>{cat.shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : cat.totalCount > 0
                        ? 'bg-white text-slate-700 border border-slate-200'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {cat.totalCount.toLocaleString('en-IN')}
                  </span>
                </button>
              );
            })}
          </div>

          {activeCategoryInfo && (
            <p className="text-xs text-slate-600 px-1 pt-1 border-t border-slate-100">
              <strong className="text-slate-800">{activeCategoryInfo.label}:</strong>{' '}
              {activeCategoryInfo.description}
            </p>
          )}
        </section>

        {/* Search & Location Filter Bar */}
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
              <label htmlFor="inst-search" className="text-xs font-semibold text-slate-600">
                Search Institution / Course / Code
              </label>
              <div className="relative">
                <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="inst-search"
                  type="search"
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
                      updateUrl({ search: searchInput, page: 1 });
                    }
                  }}
                  placeholder="Name, exam code, branch, discipline..."
                  className="w-full h-[42px] pl-9 pr-3 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 lg:col-span-3">
              <label htmlFor="inst-state" className="text-xs font-semibold text-slate-600">
                State
              </label>
              <select
                id="inst-state"
                value={paramState}
                onChange={(e) => updateUrl({ state: e.target.value, page: 1 })}
                className="w-full h-[42px] px-3 text-sm font-medium text-slate-800 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
              >
                <option value="">All 28 States</option>
                {ALL_INDIAN_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 lg:col-span-3">
              <label htmlFor="inst-city" className="text-xs font-semibold text-slate-600">
                City (Exact Match)
              </label>
              <input
                id="inst-city"
                type="text"
                value={cityInput}
                onChange={(e) => handleCityChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
                    updateUrl({ city: cityInput, page: 1 });
                  }
                }}
                placeholder="e.g. Bengaluru, Mumbai, Chennai"
                className="w-full h-[42px] px-3 text-sm rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
              />
            </div>

            <div className="flex items-center sm:col-span-2 lg:col-span-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full h-[42px] px-4 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </section>

        {/* Results Status Bar */}
        {!isUpcomingEmptyCategory && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm">
            <div role="status" className="text-slate-700 font-medium">
              Showing <strong className="text-slate-900">{items.length}</strong> of{' '}
              <strong className="text-slate-900">{pagination.total.toLocaleString('en-IN')}</strong>{' '}
              institutions
              {paramState ? ` in ${paramState}` : ''}
            </div>
            {paramState && (
              <Link
                href={`/states/${findStateSlug(paramState)}`}
                className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>View {paramState} Admissions Guide</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}

        {/* Main Results Area */}
        {isLoading && !data ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-6 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-16 w-full mt-2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
            Failed to load institutions. Please refresh and try again.
          </div>
        ) : isUpcomingEmptyCategory && activeCategoryInfo ? (
          /* Honest Empty State for Upcoming State-Wise Categories */
          <section className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col gap-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-ink flex items-center justify-center shrink-0 border border-blue-200">
                <BookOpenIcon className="w-5 h-5" />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold uppercase tracking-wider text-ink">
                  {activeCategoryInfo.label}
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Category ready for upcoming state datasets
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                  The partitioned institution schema for <strong>{activeCategoryInfo.label}</strong> is active and category-isolated. State-wise records will appear here automatically as verified datasets are added and synced.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => updateUrl({ category: 'engineering', page: 1 })}
                className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-ink-900 transition-colors cursor-pointer"
              >
                Browse Engineering Colleges
              </button>
              <button
                type="button"
                onClick={() => updateUrl({ category: 'medical', page: 1 })}
                className="px-4 py-2 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition-colors cursor-pointer"
              >
                Browse Medical &amp; Allied
              </button>
              <button
                type="button"
                onClick={() => updateUrl({ category: 'puc', page: 1 })}
                className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                Browse PU Colleges
              </button>
              <Link
                href="/states"
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
              >
                State Admissions Guides
              </Link>
            </div>
          </section>
        ) : items.length === 0 ? (
          /* Filter Empty State */
          <section className="bg-white rounded-2xl border border-slate-200 p-10 text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
              <SearchIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">No institutions match your filters</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-lg mx-auto">
                {paramState
                  ? `No ${activeCategory === 'all' ? 'indexed' : activeCategory} records matched in ${paramState} for your current filters. State coverage varies by category as verified datasets expand.`
                  : 'Try clearing your search, city, or state filters to see more institutions.'}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-ink-900 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
              {paramState && (
                <Link
                  href={`/states/${findStateSlug(paramState)}`}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Open {paramState} Admissions Guide
                </Link>
              )}
            </div>
          </section>
        ) : (
          /* Institution Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => {
              const categoryMeta = CATEGORY_DEFINITIONS[item.category];
              const managementLabel =
                item.managementType || item.management || item.typeDetail || item.type || '';
              const programs = extractProgramsList(item);
              const primaryLink = getPrimaryLink(item);
              const externalUrl = getSafeExternalUrl(item);
              const trust = getTrustTier(buildInstitutionProvenance(item));
              const locationParts = [
                item.city,
                item.district && item.district !== item.city ? item.district : null,
                item.state,
              ].filter(Boolean);

              return (
                <article
                  key={item.uid || `${item.category}-${item.id}`}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md p-5 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-ink border border-blue-200">
                          {categoryMeta?.shortLabel || item.category}
                        </span>
                        {item.code && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">
                            {item.code}
                          </span>
                        )}
                      </div>

                      {typeof item.nirfRank2025 === 'number' && item.nirfRank2025 > 0 && item.nirfRank2025 < 9999 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold shrink-0">
                          <TrophyIcon className="w-3 h-3 text-amber-600" />
                          NIRF #{item.nirfRank2025}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {item.name}
                    </h2>

                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{locationParts.join(', ')}</span>
                    </p>

                    {/* Management / Provenance / Approval / Intake */}
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium border ${
                          trust.tier === 'official_verified'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : trust.tier === 'secondary'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                        title={trust.description}
                      >
                        {trust.label}
                      </span>
                      {managementLabel ? (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {managementLabel}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200">
                          Ownership not specified
                        </span>
                      )}
                      {item.approval && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium">
                          <ShieldCheckIcon className="w-3 h-3" />
                          {item.approval}
                        </span>
                      )}
                      {typeof item.totalApprovedSeats === 'number' && item.totalApprovedSeats > 0 && (
                        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 font-medium">
                          {item.totalApprovedSeats} seats{item.seatAcademicYear ? ` (${item.seatAcademicYear})` : ''}
                        </span>
                      )}
                      {item.entranceExam && (
                        <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-800 font-medium">
                          {item.entranceExam}
                        </span>
                      )}
                    </div>

                    {/* Streams / Courses / Branches */}
                    {programs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {programs.slice(0, 5).map((prog, idx) => (
                          <span
                            key={`${item.id}-prog-${idx}`}
                            className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-600 text-[11px]"
                          >
                            {prog}
                          </span>
                        ))}
                        {programs.length > 5 && (
                          <span className="px-2 py-0.5 rounded bg-slate-50 text-slate-500 text-[11px]">
                            +{programs.length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <Link
                      href={primaryLink.href}
                      className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>{primaryLink.label}</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" />
                    </Link>

                    {externalUrl && (
                      <a
                        href={externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>Official Source</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!isUpcomingEmptyCategory && pagination.totalPages > 1 && (
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(nextPage) => updateUrl({ page: nextPage })}
          />
        )}
      </div>
    </div>
  );
}

export default function InstitutionsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-slate-600">
          Loading institutions explorer...
        </div>
      }
    >
      <InstitutionsExplorerContent />
    </Suspense>
  );
}
