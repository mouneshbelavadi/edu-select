'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import useSWR from 'swr';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { T } from '@/components/providers/LanguageProvider';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  CompassIcon,
  GraduationCapIcon,
  MapPinIcon,
  MicroscopeIcon,
  SearchIcon,
  SparklesIcon,
  TrophyIcon,
} from '@/components/ui/Icons';
import type { SearchDomain, SearchItem, SearchMatch, SearchResponse } from '@/lib/search/types';
import {
  useStudentProfile,
  STAGE_LABELS,
  STREAM_LABELS,
  getPredictorUrlForState,
  getStateGuideUrl,
} from '@/lib/store/useStudentProfile';

type SearchApiPayload = SearchResponse & {
  facets?: Partial<Record<SearchDomain, number>> & {
    byDomain?: Partial<Record<SearchDomain, number>>;
  };
};

const fetcher = async (url: string): Promise<SearchApiPayload> => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Failed to fetch search results');
  }
  return res.json();
};

const DOMAIN_TABS: Array<{ id: SearchDomain; label: string }> = [
  { id: 'all', label: 'All Results' },
  { id: 'colleges', label: 'Engineering Colleges' },
  { id: 'puc', label: 'PUC Colleges' },
  { id: 'medical', label: 'Medical & Allied' },
  { id: 'careers', label: 'Careers & Exams' },
];

const POPULAR_SEARCHES = ['CSE', 'MBBS', 'Bengaluru', 'KCET', 'IISc', 'Commerce'];

function isValidDomain(value: string | null): value is SearchDomain {
  return value === 'all' || value === 'colleges' || value === 'puc' || value === 'medical' || value === 'careers';
}

function getResultHref(item: SearchItem): string {
  if (item.domain === 'colleges') {
    const category = item.metadata?.category;
    if (category && category !== 'engineering') {
      return `/institutions?category=${encodeURIComponent(String(category))}&search=${encodeURIComponent(item.title)}`;
    }
    const target = item.metadata?.slug || item.id;
    return `/colleges/${encodeURIComponent(String(target))}`;
  }

  if (item.domain === 'puc') {
    const params = new URLSearchParams({ search: item.title });
    if (item.metadata?.state) params.set('state', String(item.metadata.state));
    return `/puc-colleges?${params.toString()}`;
  }

  if (item.domain === 'medical') {
    const params = new URLSearchParams({ search: item.title });
    if (item.metadata?.discipline) params.set('discipline', String(item.metadata.discipline));
    if (item.metadata?.state) params.set('state', String(item.metadata.state));
    return `/medical-allied-health?${params.toString()}`;
  }

  if (item.id.startsWith('branch-') || item.category === 'Engineering Specialization') {
    return `/careers/branch/${encodeURIComponent(item.id)}`;
  }

  if (item.metadata?.level || item.subtitle?.includes('Pathway')) {
    return `/careers/pathway/${encodeURIComponent(item.id)}`;
  }

  return `/exams/${encodeURIComponent(item.id)}`;
}

function getResultBadge(item: SearchItem): { label: string; className: string } {
  if (item.domain === 'colleges') {
    const cat = item.metadata?.category;
    if (cat && cat !== 'engineering') {
      return {
        label: String(cat).toUpperCase(),
        className: 'bg-blue-50 text-blue-800 border-blue-200',
      };
    }
    return { label: 'Engineering', className: 'bg-blue-50 text-blue-800 border-blue-200' };
  }
  if (item.domain === 'puc') {
    return { label: 'PUC / 11th–12th', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  if (item.domain === 'medical') {
    return {
      label: String(item.metadata?.discipline || 'Medical & Allied'),
      className: 'bg-rose-50 text-rose-800 border-rose-200',
    };
  }
  if (item.id.startsWith('branch-') || item.category === 'Engineering Specialization') {
    return { label: 'Branch Roadmap', className: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
  }
  if (item.metadata?.level || item.subtitle?.includes('Pathway')) {
    return { label: 'Career Pathway', className: 'bg-amber-50 text-amber-900 border-amber-200' };
  }
  return { label: 'Entrance Exam', className: 'bg-purple-50 text-purple-800 border-purple-200' };
}

function renderDomainIcon(domain: SearchDomain) {
  switch (domain) {
    case 'colleges':
      return <BuildingLibraryIcon className="w-4 h-4 text-blue-700 shrink-0" />;
    case 'puc':
      return <BookOpenIcon className="w-4 h-4 text-emerald-700 shrink-0" />;
    case 'medical':
      return <MicroscopeIcon className="w-4 h-4 text-rose-700 shrink-0" />;
    case 'careers':
      return <CompassIcon className="w-4 h-4 text-indigo-700 shrink-0" />;
    default:
      return <GraduationCapIcon className="w-4 h-4 text-slate-700 shrink-0" />;
  }
}

function formatAnnualFee(fee?: number): string | null {
  if (typeof fee !== 'number' || !Number.isFinite(fee) || fee <= 0) return null;
  if (fee >= 100000) {
    return `₹${(fee / 100000).toFixed(1).replace(/\.0$/, '')}L/yr`;
  }
  return `₹${fee.toLocaleString('en-IN')}/yr`;
}

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { profile, onboardingProfile, hasSavedProfile } = useStudentProfile();

  const savedState = hasSavedProfile ? (onboardingProfile?.state || profile.state || '').trim() : '';
  const savedStream = hasSavedProfile ? (onboardingProfile?.stream || profile.stream || '').trim() : '';
  const savedStage = hasSavedProfile ? (onboardingProfile?.level || profile.level) : '';

  const dynamicSuggestions = React.useMemo(() => {
    const base = [...POPULAR_SEARCHES];
    if (savedState && !base.some((b) => b.toLowerCase() === savedState.toLowerCase())) {
      base.unshift(savedState);
    }
    if (savedStream === 'PCB' && !base.includes('NEET')) base.splice(1, 0, 'NEET');
    if (savedStream.startsWith('COMMERCE') && !base.includes('B.Com')) base.splice(1, 0, 'B.Com');
    if (profile.level === '10th' && !base.includes('Diploma')) base.splice(1, 0, 'Diploma');
    return base.slice(0, 7);
  }, [savedState, savedStream, profile.level]);

  const paramQuery = searchParams.get('q') || '';
  const rawDomain = searchParams.get('domain');
  const activeDomain: SearchDomain = isValidDomain(rawDomain) ? rawDomain : 'all';
  const rawPage = parseInt(searchParams.get('page') || '1', 10);
  const activePage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [inputValue, setInputValue] = useState(paramQuery);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setInputValue(paramQuery);
  }, [paramQuery]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const navigateWithParams = useCallback(
    (updates: { q?: string; domain?: SearchDomain; page?: number }, replace = false) => {
      const nextQ = updates.q !== undefined ? updates.q : paramQuery;
      const nextDomain = updates.domain !== undefined ? updates.domain : activeDomain;
      const nextPage = updates.page !== undefined ? updates.page : activePage;

      const params = new URLSearchParams();
      if (nextQ.trim()) params.set('q', nextQ.trim());
      if (nextDomain !== 'all') params.set('domain', nextDomain);
      if (nextPage > 1) params.set('page', String(nextPage));

      const qs = params.toString();
      const target = qs ? `/search?${qs}` : '/search';
      if (replace) {
        router.replace(target, { scroll: false });
      } else {
        router.push(target);
      }
    },
    [paramQuery, activeDomain, activePage, router]
  );

  const handleInputChange = (value: string) => {
    setInputValue(value);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      navigateWithParams({ q: value, page: 1 }, true);
    }, 350);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    navigateWithParams({ q: inputValue, page: 1 });
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setInputValue(suggestion);
    navigateWithParams({ q: suggestion, domain: 'all', page: 1 });
  };

  const trimmedQuery = paramQuery.trim();
  const apiUrl = trimmedQuery
    ? `/api/search?${new URLSearchParams({
        q: trimmedQuery,
        domain: activeDomain,
        page: String(activePage),
        limit: '20',
      }).toString()}`
    : null;

  const { data, error, isLoading } = useSWR<SearchApiPayload>(apiUrl, fetcher, {
    keepPreviousData: true,
  });

  const results: SearchMatch[] = data?.results || [];
  const totalMatches = data?.totalMatches || 0;
  const totalPages = data?.totalPages || 0;
  const facets = data?.facets?.byDomain || data?.facets;

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        {/* Search Hero Header */}
        <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col gap-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-ink text-xs font-bold w-fit border border-blue-200">
              <SparklesIcon className="w-3.5 h-3.5 text-marigold-text" />
              <span><T>{"Universal Search"}</T></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              <T>{"Search Colleges, PUC, Medical, Careers & Exams"}</T>
            </h1>
            <p className="text-sm text-slate-600">
              <T>{"Search across 26,900+ state-partitioned institutions, career roadmaps, engineering branches, and entrance exams in one place."}</T>
            </p>
          </div>

          {/* Search Input Form */}
          <form onSubmit={handleFormSubmit} role="search" className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={inputValue}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Search RVCE, MBBS, Bengaluru, KCET, CSE, Commerce..."
                aria-label="Search EduSelect"
                className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-ink focus:border-ink transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-ink hover:bg-ink-900 text-white font-semibold text-sm transition-colors shadow-xs shrink-0 cursor-pointer"
            >
              <T>{"Search"}</T>
            </button>
          </form>

          {/* Personalized Profile Shortcuts */}
          {hasSavedProfile && (
            <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-700">
                <span className="font-bold text-blue-900">Your profile:</span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-semibold text-slate-800">
                  {STAGE_LABELS[savedStage] || savedStage}
                </span>
                {savedStream && (
                  <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-semibold text-slate-800">
                    {STREAM_LABELS[savedStream] || savedStream}
                  </span>
                )}
                {savedState && (
                  <span className="px-2 py-0.5 rounded-full bg-white border border-blue-200 font-semibold text-slate-800">
                    {savedState}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 font-semibold">
                {savedState && (
                  <>
                    <Link
                      href={`/colleges?state=${encodeURIComponent(savedState)}`}
                      className="text-blue-700 hover:underline"
                    >
                      Colleges in {savedState}
                    </Link>
                    <Link
                      href={getStateGuideUrl(savedState)}
                      className="text-blue-700 hover:underline"
                    >
                      {savedState} Guide
                    </Link>
                    <Link
                      href={getPredictorUrlForState(savedState)}
                      className="text-blue-700 hover:underline"
                    >
                      Predictors
                    </Link>
                  </>
                )}
                <Link href="/onboarding" className="text-slate-700 hover:underline">
                  Edit profile
                </Link>
              </div>
            </div>
          )}

          {/* Popular Suggestions */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">
              <T>{"Popular:"}</T>
            </span>
            {POPULAR_SEARCHES.map((term) => (
            {dynamicSuggestions.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleSuggestionClick(term)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  trimmedQuery.toLowerCase() === term.toLowerCase()
                    ? 'bg-ink text-white border-ink'
                    : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-ink border-slate-200 hover:border-blue-200'
                }`}
              >
                {term}
              </button>
            ))}
          </div>
        </section>

        {/* Domain Filter Tabs */}
        <div
          role="tablist"
          aria-label="Search result categories"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {DOMAIN_TABS.map((tab) => {
            const isActive = activeDomain === tab.id;
            const facetCount =
              typeof facets?.[tab.id] === 'number'
                ? facets[tab.id]
                : isActive && trimmedQuery && data
                ? totalMatches
                : undefined;

            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => navigateWithParams({ domain: tab.id, page: 1 })}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-ink text-white border-ink shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span><T>{tab.label}</T></span>
                {typeof facetCount === 'number' && trimmedQuery && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {facetCount.toLocaleString('en-IN')}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Empty Initial State (No Query) */}
        {!trimmedQuery ? (
          <section className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col gap-6">
            <div className="max-w-2xl flex flex-col gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                <T>{"Start typing or pick a discovery topic"}</T>
              </h2>
              <p className="text-sm text-slate-600">
                <T>{"Try searching by college name, acronym (like IITB or RVCE), city, entrance exam, or stream. You can also jump directly into a structured directory below."}</T>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {POPULAR_SEARCHES.map((term) => (
              {dynamicSuggestions.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleSuggestionClick(term)}
                  className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 bg-slate-50/70 hover:bg-blue-50/50 text-left transition-all flex items-center justify-between group cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 group-hover:text-ink">{term}</div>
                    <div className="text-xs text-slate-500 mt-0.5">Search across colleges, courses & exams</div>
                  </div>
                  <ArrowRightIcon className="w-4 h-4 text-slate-400 group-hover:text-ink shrink-0" />
                </button>
              ))}
            </div>
          </section>
        ) : isLoading && !data ? (
          /* Loading Skeletons */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3">
                <Skeleton className="h-5 w-28" />
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-full mt-2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-8 rounded-2xl border border-red-200 bg-red-50 text-red-800 text-sm">
            Unable to complete your search right now. Please try again.
          </div>
        ) : (
          <>
            {/* Status & Intent Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm">
              <div role="status" className="text-slate-700 font-medium flex flex-wrap items-center gap-2">
                <span>
                  Found <strong className="text-slate-900">{totalMatches.toLocaleString('en-IN')}</strong>{' '}
                  {totalMatches === 1 ? 'result' : 'results'} for{' '}
                  <strong className="text-slate-900">&ldquo;{trimmedQuery}&rdquo;</strong>
                </span>
                {typeof data?.tookMs === 'number' && (
                  <span className="text-xs text-slate-400">({data.tookMs} ms)</span>
                )}
              </div>

              {data?.intent && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {data.intent.cityOrDistrict && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                      Location: {data.intent.cityOrDistrict}
                    </span>
                  )}
                  {data.intent.management && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                      {data.intent.management}
                    </span>
                  )}
                  {data.intent.discipline && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-medium">
                      {data.intent.discipline}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Did You Mean Suggestion */}
            {data?.didYouMean && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-950 flex items-center gap-2">
                <span>Did you mean:</span>
                <button
                  type="button"
                  onClick={() => handleSuggestionClick(data.didYouMean!)}
                  className="font-bold text-ink underline hover:text-ink-900 cursor-pointer"
                >
                  {data.didYouMean}
                </button>
              </div>
            )}

            {/* Empty Results State */}
            {results.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <SearchIcon className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    No matching results in {DOMAIN_TABS.find((t) => t.id === activeDomain)?.label}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                    Try switching to &ldquo;All Results&rdquo;, using a shorter keyword, or browsing institutions by category and state.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {activeDomain !== 'all' && (
                    <button
                      type="button"
                      onClick={() => navigateWithParams({ domain: 'all', page: 1 })}
                      className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-ink-900 transition-colors cursor-pointer"
                    >
                      Search All Categories
                    </button>
                  )}
                  <Link
                    href="/institutions"
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                  >
                    Open Institutions Explorer
                  </Link>
                </div>
              </div>
            ) : (
              /* Results Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.map(({ item }) => {
                  const href = getResultHref(item);
                  const badge = getResultBadge(item);
                  const formattedFee = formatAnnualFee(item.fee);
                  const tags = (item.tags || []).filter(Boolean).slice(0, 4);

                  return (
                    <Link
                      key={`${item.domain}-${item.id}`}
                      href={href}
                      className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md p-5 flex flex-col justify-between gap-3 transition-all group"
                    >
                      <div className="flex flex-col gap-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}
                            >
                              {renderDomainIcon(item.domain)}
                              <span>{badge.label}</span>
                            </span>
                            {item.code && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">
                                {item.code}
                              </span>
                            )}
                          </div>

                          {typeof item.rank === 'number' && item.rank > 0 && item.rank < 9999 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-bold shrink-0">
                              <TrophyIcon className="w-3 h-3 text-amber-600" />
                              NIRF #{item.rank}
                            </span>
                          )}
                        </div>

                        <h2 className="text-base font-bold text-slate-900 group-hover:text-ink leading-snug">
                          {item.title}
                        </h2>

                        {item.subtitle && (
                          <p className="text-xs text-slate-600 flex items-center gap-1.5">
                            {item.location && <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                            <span>{item.subtitle}</span>
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.management && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                              {item.management}
                            </span>
                          )}
                          {formattedFee && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium">
                              Est. {formattedFee}
                            </span>
                          )}
                          {typeof item.seats === 'number' && item.seats > 0 && (
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-medium">
                              {item.seats} seats
                            </span>
                          )}
                          {tags.slice(0, 2).map((tag, idx) => (
                            <span
                              key={`${item.id}-tag-${idx}`}
                              className="px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200 truncate max-w-[140px]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <span className="font-semibold text-ink group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1 shrink-0">
                          <span>View details</span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <Pagination
                currentPage={activePage}
                totalPages={totalPages}
                onPageChange={(nextPage) => navigateWithParams({ page: nextPage })}
              />
            )}
          </>
        )}

        {/* Directory Cross-Navigation CTA */}
        <section className="bg-gradient-to-r from-blue-950 via-ink to-slate-900 text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-col gap-1">
            <h2 className="text-base sm:text-lg font-bold">
              <T>{"Want to browse by category or state admissions rules?"}</T>
            </h2>
            <p className="text-xs sm:text-sm text-blue-100">
              <T>{"Explore all 10 institution categories or verify official portals across all 28 states and 8 UTs."}</T>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link
              href="/institutions"
              className="px-4 py-2.5 rounded-xl bg-white text-ink font-bold text-xs sm:text-sm hover:bg-blue-50 transition-colors"
            >
              <T>{"All Institutions Explorer"}</T>
            </Link>
            <Link
              href="/states"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-sm transition-colors"
            >
              <T>{"State Admissions Guides"}</T>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-12 text-center text-sm text-slate-600">
          Loading universal search...
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
