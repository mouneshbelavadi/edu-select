'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import useSWR from 'swr';
import toast from 'react-hot-toast';
import { InstitutionExplorerCard } from '@/components/features/InstitutionExplorerCard';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { T } from '@/components/providers/LanguageProvider';
import { ALL_INDIAN_STATES, findStateSlug } from '@/lib/constants';
import { useCompareStore } from '@/lib/store/useCompareStore';
import { useStudentProfile } from '@/lib/store/useStudentProfile';
import engineeringBranchesData from '@/data/careers/engineeringBranches.json';
import {
  CATEGORY_DEFINITIONS,
  INSTITUTION_CATEGORIES,
  type BaseInstitutionRecord,
  type InstitutionCategory,
} from '@/types/institution';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  CompassIcon,
  SearchIcon,
} from '@/components/ui/Icons';

type SortOption = 'nirf' | 'rating' | 'fees_asc' | 'fees_desc' | 'name';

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
  filterOptions?: {
    collegeCategories?: string[];
    exams?: string[];
    branches?: Array<string | { code: string; label: string }>;
  };
  registry?: {
    version: string;
    generatedAt: string;
    totalInstitutions: number;
    countsByCategory?: Partial<Record<InstitutionCategory, number>>;
  };
}

const LOCAL_SAVED_KEY = 'eduselect_saved_institutions';

const DEFAULT_COLLEGE_CATEGORIES = [
  'IIT',
  'NIT',
  'IIIT',
  'GFTI',
  'Central',
  'State Govt',
  'Autonomous',
  'Private',
  'Deemed',
];

const DEFAULT_EXAMS = [
  'JEE Main',
  'JEE Advanced',
  'KCET',
  'COMEDK',
  'NEET',
  'WBJEE',
  'MHT CET',
  'GATE',
  'CAT',
  'CLAT',
  'NATA',
  'CUET',
];

const POPULAR_BRANCHES = [
  { label: 'Computer Science (CSE)', code: 'CSE' },
  { label: 'Information Science (ISE)', code: 'ISE' },
  { label: 'Information Technology (IT)', code: 'IT' },
  { label: 'AI & Machine Learning (AI)', code: 'AI' },
  { label: 'Data Science (DS)', code: 'DS' },
  { label: 'Electronics & Comm (ECE)', code: 'ECE' },
  { label: 'Electrical & Electronics (EEE)', code: 'EEE' },
  { label: 'Mechanical Engg (ME)', code: 'ME' },
  { label: 'Civil Engg (CIVIL)', code: 'CIVIL' },
  { label: 'Chemical Engg (CHE)', code: 'CHE' },
  { label: 'Biotechnology (BT)', code: 'BT' },
];

const OWNERSHIP_TYPES = [
  { value: 'GOVERNMENT', label: 'Government' },
  { value: 'PRIVATE', label: 'Private' },
  { value: 'AIDED', label: 'Aided' },
  { value: 'DEEMED', label: 'Deemed' },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'nirf', label: 'Best NIRF Rank' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'fees_asc', label: 'Fees: Low to High' },
  { value: 'fees_desc', label: 'Fees: High to Low' },
  { value: 'name', label: 'Name: A-Z' },
];

const fetcher = async (url: string): Promise<InstitutionsApiResponse> => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Failed to load institutions');
  }
  return res.json();
};

const savedCollegesFetcher = async (url: string): Promise<{ data?: Array<{ id: string }> }> => {
  const res = await fetch(url);
  if (!res.ok) return { data: [] };
  return res.json();
};

function isValidCategoryParam(value: string | null): value is InstitutionCategory | 'all' {
  if (!value || value === 'all') return true;
  return INSTITUTION_CATEGORIES.includes(value as InstitutionCategory);
}

function normalizeSortParam(
  rawSort: string | null,
  legacySortBy: string | null,
  legacySortOrder: string | null
): SortOption {
  const validSorts: SortOption[] = ['nirf', 'rating', 'fees_asc', 'fees_desc', 'name'];
  if (rawSort && validSorts.includes(rawSort as SortOption)) {
    return rawSort as SortOption;
  }
  if (legacySortBy === 'fees') {
    return legacySortOrder === 'desc' ? 'fees_desc' : 'fees_asc';
  }
  if (legacySortBy === 'rating') return 'rating';
  if (legacySortBy === 'name') return 'name';
  return 'nirf';
}

function readLocalSavedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(LOCAL_SAVED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((id): id is string => typeof id === 'string'));
    }
  } catch {
    // Ignore malformed localStorage
  }
  return new Set();
}

function writeLocalSavedIds(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore quota errors
  }
}

function InstitutionsExplorerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const isSignedIn = Boolean(session?.user);
  const { selectedColleges } = useCompareStore();
  const { profile, onboardingProfile, hasSavedProfile, isLoaded: profileLoaded } = useStudentProfile();

  const rawCategory = (searchParams.get('category') || 'all').toLowerCase();
  const activeCategory: InstitutionCategory | 'all' = isValidCategoryParam(rawCategory)
    ? rawCategory
    : 'all';
  const paramState = searchParams.get('state') || '';
  const paramCity = searchParams.get('city') || '';
  const paramCollegeCategory = searchParams.get('collegeCategory') || '';
  const paramExam = searchParams.get('exam') || '';
  const paramBranch = searchParams.get('branch') || '';
  const paramType = (searchParams.get('type') || searchParams.get('management') || '').toUpperCase();
  const paramMinFees = searchParams.get('minFees') || '';
  const paramMaxFees = searchParams.get('maxFees') || '';
  const paramMinRating = searchParams.get('minRating') || '';
  const activeSort = normalizeSortParam(
    searchParams.get('sort'),
    searchParams.get('sortBy'),
    searchParams.get('sortOrder')
  );
  const paramSearch = searchParams.get('search') || '';
  const rawPage = parseInt(searchParams.get('page') || '1', 10);
  const activePage = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  // Local text/number inputs with debounced URL sync
  const [searchInput, setSearchInput] = useState(paramSearch);
  const [cityInput, setCityInput] = useState(paramCity);
  const [minFeesInput, setMinFeesInput] = useState(paramMinFees);
  const [maxFeesInput, setMaxFeesInput] = useState(paramMaxFees);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [dismissedProfileBanner, setDismissedProfileBanner] = useState(false);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    if (feesTimerRef.current) {
      clearTimeout(feesTimerRef.current);
      feesTimerRef.current = null;
    }
    setMinFeesInput(paramMinFees);
    setMaxFeesInput(paramMaxFees);
  }, [paramMinFees, paramMaxFees]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
      if (feesTimerRef.current) clearTimeout(feesTimerRef.current);
    };
  }, []);

  // Saved institutions state: account-backed when signed in + browser shortlist fallback
  const [localSavedIds, setLocalSavedIds] = useState<Set<string>>(() => new Set());
  useEffect(() => {
    setLocalSavedIds(readLocalSavedIds());
  }, []);

  const { data: accountSavedData, mutate: mutateAccountSaved } = useSWR(
    isSignedIn ? '/api/saved/colleges' : null,
    savedCollegesFetcher
  );

  const accountSavedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const col of accountSavedData?.data || []) {
      if (col?.id) ids.add(col.id);
    }
    return ids;
  }, [accountSavedData]);

  const handleToggleSave = useCallback(
    async (item: BaseInstitutionRecord) => {
      const isEngineering =
        item.category === 'engineering' || item.sourceCollection === 'engineering';
      const currentlySavedInAccount = accountSavedIds.has(item.id);
      const currentlySavedLocally = localSavedIds.has(item.id);

      if (isSignedIn && isEngineering) {
        try {
          const res = await fetch('/api/saved/colleges', {
            method: currentlySavedInAccount ? 'DELETE' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ collegeId: item.id }),
          });

          if (res.ok) {
            await mutateAccountSaved();
            if (currentlySavedInAccount && currentlySavedLocally) {
              const next = new Set(localSavedIds);
              next.delete(item.id);
              setLocalSavedIds(next);
              writeLocalSavedIds(next);
            }
            toast.success(
              currentlySavedInAccount
                ? `Removed ${item.name} from saved colleges`
                : 'College saved to your dashboard!'
            );
            return;
          }

          // Graceful fallback if DB is not configured in current environment (503)
          if (res.status !== 503) {
            const errJson = await res.json().catch(() => ({}));
            toast.error(errJson.error?.message || errJson.error || 'Failed to save college');
            return;
          }
        } catch {
          toast.error('An error occurred while saving');
          return;
        }
      }

      // Guest or non-engineering local shortlist toggle (never triggers 401)
      const next = new Set(localSavedIds);
      if (currentlySavedLocally) {
        next.delete(item.id);
        setLocalSavedIds(next);
        writeLocalSavedIds(next);
        toast(`Removed ${item.name} from shortlist`);
      } else {
        next.add(item.id);
        setLocalSavedIds(next);
        writeLocalSavedIds(next);
        toast.success(
          isSignedIn
            ? `Saved ${item.name} to your browser shortlist`
            : `Saved ${item.name} in this browser (sign in to sync across devices)`
        );
      }
    },
    [accountSavedIds, localSavedIds, isSignedIn, mutateAccountSaved]
  );

  const updateUrl = useCallback(
    (
      updates: Partial<{
        category: InstitutionCategory | 'all';
        state: string;
        city: string;
        collegeCategory: string;
        exam: string;
        branch: string;
        type: string;
        minFees: string;
        maxFees: string;
        minRating: string;
        sort: SortOption;
        search: string;
        page: number;
      }>,
      replace = false
    ) => {
      const nextCategory = updates.category !== undefined ? updates.category : activeCategory;
      const nextState = updates.state !== undefined ? updates.state : paramState;
      const nextCity = updates.city !== undefined ? updates.city : paramCity;
      const nextCollegeCategory =
        updates.collegeCategory !== undefined ? updates.collegeCategory : paramCollegeCategory;
      const nextExam = updates.exam !== undefined ? updates.exam : paramExam;
      const nextBranch = updates.branch !== undefined ? updates.branch : paramBranch;
      const nextType = updates.type !== undefined ? updates.type : paramType;
      const nextMinFees = updates.minFees !== undefined ? updates.minFees : paramMinFees;
      const nextMaxFees = updates.maxFees !== undefined ? updates.maxFees : paramMaxFees;
      const nextMinRating = updates.minRating !== undefined ? updates.minRating : paramMinRating;
      const nextSort = updates.sort !== undefined ? updates.sort : activeSort;
      const nextSearch = updates.search !== undefined ? updates.search : paramSearch;
      const nextPage = updates.page !== undefined ? updates.page : activePage;

      const params = new URLSearchParams();
      if (nextCategory && nextCategory !== 'all') params.set('category', nextCategory);
      if (nextState.trim()) params.set('state', nextState.trim());
      if (nextCity.trim()) params.set('city', nextCity.trim());
      if (nextCollegeCategory.trim()) params.set('collegeCategory', nextCollegeCategory.trim());
      if (nextExam.trim()) params.set('exam', nextExam.trim());
      if (nextBranch.trim()) params.set('branch', nextBranch.trim());
      if (nextType.trim()) params.set('type', nextType.trim());
      if (nextMinFees.trim()) params.set('minFees', nextMinFees.trim());
      if (nextMaxFees.trim()) params.set('maxFees', nextMaxFees.trim());
      if (nextMinRating.trim()) params.set('minRating', nextMinRating.trim());
      if (nextSort && nextSort !== 'nirf') params.set('sort', nextSort);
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
    [
      activeCategory,
      paramState,
      paramCity,
      paramCollegeCategory,
      paramExam,
      paramBranch,
      paramType,
      paramMinFees,
      paramMaxFees,
      paramMinRating,
      activeSort,
      paramSearch,
      activePage,
      router,
    ]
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

  const handleFeesChange = (field: 'minFees' | 'maxFees', value: string) => {
    if (field === 'minFees') {
      setMinFeesInput(value);
    } else {
      setMaxFeesInput(value);
    }
    if (feesTimerRef.current) clearTimeout(feesTimerRef.current);
    feesTimerRef.current = setTimeout(() => {
      updateUrl({ [field]: value, page: 1 }, true);
    }, 400);
  };

  const handleResetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
    if (feesTimerRef.current) clearTimeout(feesTimerRef.current);
    setSearchInput('');
    setCityInput('');
    setMinFeesInput('');
    setMaxFeesInput('');
    router.push('/institutions');
  };

  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({
      category: activeCategory,
      sort: activeSort,
      page: String(activePage),
      limit: '24',
    });
    if (paramState.trim()) params.set('state', paramState.trim());
    if (paramCity.trim()) params.set('city', paramCity.trim());
    if (paramCollegeCategory.trim()) params.set('collegeCategory', paramCollegeCategory.trim());
    if (paramExam.trim()) params.set('exam', paramExam.trim());
    if (paramBranch.trim()) params.set('branch', paramBranch.trim());
    if (paramType.trim()) params.set('type', paramType.trim());
    if (paramMinFees.trim()) params.set('minFees', paramMinFees.trim());
    if (paramMaxFees.trim()) params.set('maxFees', paramMaxFees.trim());
    if (paramMinRating.trim()) params.set('minRating', paramMinRating.trim());
    if (paramSearch.trim()) params.set('search', paramSearch.trim());
    return `/api/institutions?${params.toString()}`;
  }, [
    activeCategory,
    activeSort,
    activePage,
    paramState,
    paramCity,
    paramCollegeCategory,
    paramExam,
    paramBranch,
    paramType,
    paramMinFees,
    paramMaxFees,
    paramMinRating,
    paramSearch,
  ]);

  const { data, error, isLoading } = useSWR<InstitutionsApiResponse>(apiUrl, fetcher, {
    keepPreviousData: true,
  });

  const items = data?.data || [];
  const pagination = data?.pagination || { page: 1, limit: 24, total: 0, totalPages: 1 };

  const collegeCategoryOptions = useMemo(() => {
    const dynamicCats = data?.filterOptions?.collegeCategories;
    const base =
      Array.isArray(dynamicCats) && dynamicCats.length > 0
        ? dynamicCats
        : DEFAULT_COLLEGE_CATEGORIES;
    const set = new Set(base.map((opt) => opt.trim()).filter(Boolean));
    if (paramCollegeCategory.trim()) set.add(paramCollegeCategory.trim());
    return Array.from(set);
  }, [data?.filterOptions?.collegeCategories, paramCollegeCategory]);

  const examOptions = useMemo(() => {
    const dynamicExams = data?.filterOptions?.exams;
    const base =
      Array.isArray(dynamicExams) && dynamicExams.length > 0 ? dynamicExams : DEFAULT_EXAMS;
    const set = new Set(base.map((opt) => opt.trim()).filter(Boolean));
    if (paramExam.trim()) set.add(paramExam.trim());
    return Array.from(set);
  }, [data?.filterOptions?.exams, paramExam]);

  const branchOptions = useMemo(() => {
    const dynamicBranches = data?.filterOptions?.branches;
    const byCode = new Map<string, { code: string; label: string }>();

    if (Array.isArray(dynamicBranches) && dynamicBranches.length > 0) {
      for (const entry of dynamicBranches) {
        if (typeof entry === 'string') {
          const upper = entry.trim().toUpperCase();
          if (upper) byCode.set(upper, { code: upper, label: upper });
        } else if (entry && typeof entry.code === 'string') {
          const upper = entry.code.trim().toUpperCase();
          if (upper) {
            byCode.set(upper, {
              code: upper,
              label: entry.label?.trim() || upper,
            });
          }
        }
      }
    } else {
      for (const b of POPULAR_BRANCHES) {
        byCode.set(b.code.toUpperCase(), b);
      }
    }

    if (paramBranch.trim()) {
      const upper = paramBranch.trim().toUpperCase();
      if (!byCode.has(upper)) {
        const known = POPULAR_BRANCHES.find((b) => b.code.toUpperCase() === upper);
        byCode.set(upper, known || { code: upper, label: upper });
      }
    }

    return Array.from(byCode.values());
  }, [data?.filterOptions?.branches, paramBranch]);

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

  // Match search or branch filter to engineering branches career guide
  const matchedBranch = useMemo(() => {
    const query = (paramBranch || paramSearch || '').trim().toUpperCase();
    if (query.length < 2) return null;
    const branchList = (
      engineeringBranchesData as {
        items: Array<{ code: string; name: string; aliases?: string[] }>;
      }
    ).items;
    return (
      branchList.find(
        (b) =>
          b.code.toUpperCase() === query ||
          b.name.toUpperCase().includes(query) ||
          b.aliases?.some((a) => a.toUpperCase() === query)
      ) || null
    );
  }, [paramBranch, paramSearch]);

  const profileState = hasSavedProfile
    ? (onboardingProfile?.state || profile.state || '').trim()
    : '';
  const showProfileStateBanner =
    profileLoaded &&
    Boolean(profileState) &&
    profileState.toLowerCase() !== 'all-india' &&
    !paramState &&
    !dismissedProfileBanner;

  const activeFilters = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (paramState) {
      chips.push({
        key: 'state',
        label: `State: ${paramState}`,
        onRemove: () => updateUrl({ state: '', page: 1 }),
      });
    }
    if (paramCollegeCategory) {
      chips.push({
        key: 'collegeCategory',
        label: `Sub-Type: ${paramCollegeCategory}`,
        onRemove: () => updateUrl({ collegeCategory: '', page: 1 }),
      });
    }
    if (paramExam) {
      chips.push({
        key: 'exam',
        label: `Exam: ${paramExam}`,
        onRemove: () => updateUrl({ exam: '', page: 1 }),
      });
    }
    if (paramBranch) {
      chips.push({
        key: 'branch',
        label: `Branch: ${paramBranch}`,
        onRemove: () => updateUrl({ branch: '', page: 1 }),
      });
    }
    if (paramType) {
      chips.push({
        key: 'type',
        label: `Ownership: ${paramType}`,
        onRemove: () => updateUrl({ type: '', page: 1 }),
      });
    }
    if (paramMinFees) {
      chips.push({
        key: 'minFees',
        label: `Min Fee: ₹${Number(paramMinFees).toLocaleString('en-IN')}`,
        onRemove: () => {
          setMinFeesInput('');
          updateUrl({ minFees: '', page: 1 });
        },
      });
    }
    if (paramMaxFees) {
      chips.push({
        key: 'maxFees',
        label: `Max Fee: ₹${Number(paramMaxFees).toLocaleString('en-IN')}`,
        onRemove: () => {
          setMaxFeesInput('');
          updateUrl({ maxFees: '', page: 1 });
        },
      });
    }
    if (paramMinRating) {
      chips.push({
        key: 'minRating',
        label: `Rating: ${paramMinRating}+`,
        onRemove: () => updateUrl({ minRating: '', page: 1 }),
      });
    }
    if (paramCity) {
      chips.push({
        key: 'city',
        label: `City: ${paramCity}`,
        onRemove: () => {
          setCityInput('');
          updateUrl({ city: '', page: 1 });
        },
      });
    }
    if (paramSearch) {
      chips.push({
        key: 'search',
        label: `Search: "${paramSearch}"`,
        onRemove: () => {
          setSearchInput('');
          updateUrl({ search: '', page: 1 });
        },
      });
    }
    return chips;
  }, [
    paramState,
    paramCollegeCategory,
    paramExam,
    paramBranch,
    paramType,
    paramMinFees,
    paramMaxFees,
    paramMinRating,
    paramCity,
    paramSearch,
    updateUrl,
  ]);

  const sidebarFilterCount = activeFilters.filter((c) => c.key !== 'search').length;

  return (
    <div
      className={`min-h-screen bg-slate-50 py-6 sm:py-8 px-4 sm:px-6 lg:px-8 ${
        selectedColleges.length > 0 ? 'pb-24' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-5 min-w-0">
        {/* Top Header */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-3xl flex flex-col gap-2 min-w-0">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-ink text-xs font-bold w-fit border border-blue-200">
              <BuildingLibraryIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span><T>{"Unified Institutions Explorer"}</T></span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              <T>{"Explore All Institutions Across India"}</T>
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              <T>{"Search, filter, shortlist, and compare institutions across Engineering, Medical, PU Colleges, BBA, MBA, Architecture, Agriculture, Degree, Polytechnic, and Law across 28 Indian states."}</T>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Indexed Records
              </div>
              <div className="text-xl font-extrabold text-ink tabular-nums">
                {totalRegistryCount > 0 ? totalRegistryCount.toLocaleString('en-IN') : '—'}
              </div>
            </div>
            <Link
              href="/search"
              className="px-4 py-3 rounded-xl bg-ink hover:bg-ink-900 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2"
            >
              <SearchIcon className="w-4 h-4" aria-hidden="true" />
              <span><T>{"Universal Search"}</T></span>
            </Link>
          </div>
        </section>

        {/* Accessible 10-Category Pill Tabs (+ All) */}
        <section
          aria-label="Institution Categories"
          className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs flex flex-col gap-2.5 min-w-0"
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
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-ink text-white border-ink shadow-xs'
                  : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <span>All Categories</span>
              {totalRegistryCount > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                    activeCategory === 'all'
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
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
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors inline-flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-ink text-white border-ink shadow-xs'
                      : 'bg-slate-50/70 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  <span>{cat.shortLabel}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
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

        {/* Mobile Collapsible Filter Toggle */}
        <div className="lg:hidden flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            aria-controls="institutions-filter-sidebar"
            className="flex-1 h-11 px-4 rounded-xl bg-white border border-slate-200 shadow-xs text-sm font-semibold text-slate-800 flex items-center justify-between cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span>Filters</span>
              {sidebarFilterCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-ink text-white text-xs font-bold tabular-nums">
                  {sidebarFilterCount}
                </span>
              )}
            </span>
            <span className="text-xs font-semibold text-[#1D4ED8]">
              {mobileFiltersOpen ? 'Hide Filters' : 'Show Filters'}
            </span>
          </button>

          {activeFilters.length > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Main 2-Column Layout: Left Filter Sidebar + Right Explorer Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
          {/* Left Filter Sidebar */}
          <aside
            id="institutions-filter-sidebar"
            aria-label="Institution Filters"
            className={`lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex-col gap-5 ${
              mobileFiltersOpen ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base text-slate-900">Filters</h2>
                {sidebarFilterCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-ink border border-blue-200 text-[11px] font-bold tabular-nums">
                    {sidebarFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Clear All Filters
              </button>
            </div>

            {/* State */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-state"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                State
              </label>
              <select
                id="filter-state"
                value={paramState}
                onChange={(e) => updateUrl({ state: e.target.value, page: 1 })}
                className="w-full h-10 px-3 text-base sm:text-sm font-medium text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All 28 States</option>
                {ALL_INDIAN_STATES.map((stateName) => (
                  <option key={stateName} value={stateName}>
                    {stateName}
                  </option>
                ))}
              </select>
            </div>

            {/* College Category */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-college-category"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                College Category
              </label>
              <select
                id="filter-college-category"
                value={paramCollegeCategory}
                onChange={(e) => updateUrl({ collegeCategory: e.target.value, page: 1 })}
                className="w-full h-10 px-3 text-base sm:text-sm font-medium text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All College Categories</option>
                {collegeCategoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Exam Accepted */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-exam"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Exam Accepted
              </label>
              <select
                id="filter-exam"
                value={paramExam}
                onChange={(e) => updateUrl({ exam: e.target.value, page: 1 })}
                className="w-full h-10 px-3 text-base sm:text-sm font-medium text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All Entrance Exams</option>
                {examOptions.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            {/* Engineering Branch */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-branch"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Engineering Branch
              </label>
              <select
                id="filter-branch"
                value={paramBranch}
                onChange={(e) => updateUrl({ branch: e.target.value, page: 1 })}
                className="w-full h-10 px-3 text-base sm:text-sm font-medium text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">All Branches</option>
                {branchOptions.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Institution Type / Ownership */}
            <fieldset className="flex flex-col gap-2">
              <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Institution Type / Ownership
              </legend>
              <div className="flex flex-col gap-1.5 text-sm text-slate-700 pt-1">
                {OWNERSHIP_TYPES.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 py-0.5 cursor-pointer select-none"
                  >
                    <input
                      type="radio"
                      name="institutionType"
                      value={opt.value}
                      checked={paramType === opt.value}
                      onChange={() => updateUrl({ type: opt.value, page: 1 })}
                      className="w-4 h-4 accent-[#1E2A78]"
                    />
                    <span className="font-medium">{opt.label}</span>
                  </label>
                ))}
                {paramType && (
                  <button
                    type="button"
                    onClick={() => updateUrl({ type: '', page: 1 })}
                    className="text-xs text-left font-semibold text-[#1D4ED8] hover:underline mt-1 cursor-pointer w-fit"
                  >
                    Reset Type
                  </button>
                )}
              </div>
            </fieldset>

            {/* Annual Fees (₹) */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Annual Fees (₹)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="filter-min-fees" className="sr-only">
                    Minimum Annual Fees in Rupees
                  </label>
                  <input
                    id="filter-min-fees"
                    type="number"
                    min={0}
                    step={10000}
                    inputMode="numeric"
                    placeholder="Min ₹"
                    value={minFeesInput}
                    onChange={(e) => handleFeesChange('minFees', e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (feesTimerRef.current) clearTimeout(feesTimerRef.current);
                        updateUrl({ minFees: minFeesInput, maxFees: maxFeesInput, page: 1 });
                      }
                    }}
                    className="w-full h-10 px-3 text-base sm:text-sm rounded-xl border border-slate-300 bg-white tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label htmlFor="filter-max-fees" className="sr-only">
                    Maximum Annual Fees in Rupees
                  </label>
                  <input
                    id="filter-max-fees"
                    type="number"
                    min={0}
                    step={10000}
                    inputMode="numeric"
                    placeholder="Max ₹"
                    value={maxFeesInput}
                    onChange={(e) => handleFeesChange('maxFees', e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (feesTimerRef.current) clearTimeout(feesTimerRef.current);
                        updateUrl({ minFees: minFeesInput, maxFees: maxFeesInput, page: 1 });
                      }
                    }}
                    className="w-full h-10 px-3 text-base sm:text-sm rounded-xl border border-slate-300 bg-white tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            </div>

            {/* Min Rating */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-min-rating"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Min Rating
              </label>
              <select
                id="filter-min-rating"
                value={paramMinRating}
                onChange={(e) => updateUrl({ minRating: e.target.value, page: 1 })}
                className="w-full h-10 px-3 text-base sm:text-sm font-medium text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="">Any Rating</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.0">4.0+ Stars</option>
                <option value="3.5">3.5+ Stars</option>
                <option value="3.0">3.0+ Stars</option>
              </select>
            </div>

            {/* City (Exact Match) */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="filter-city"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                City (Exact Match)
              </label>
              <input
                id="filter-city"
                type="text"
                value={cityInput}
                onChange={(e) => handleCityChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (cityTimerRef.current) clearTimeout(cityTimerRef.current);
                    updateUrl({ city: cityInput, page: 1 });
                  }
                }}
                placeholder="e.g. Bengaluru, Chennai"
                className="w-full h-10 px-3 text-base sm:text-sm rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {activeFilters.length > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="w-full h-10 px-4 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                Clear All Filters
              </button>
            )}
          </aside>

          {/* Right Main Explorer Column */}
          <main className="lg:col-span-9 min-w-0 flex flex-col gap-4">
            {/* Personalized Home State Quick Banner (if profile state saved and no state in URL) */}
            {showProfileStateBanner && (
              <div className="bg-blue-50/80 border border-blue-200 px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-slate-700">
                  <span>
                    Your profile state: <strong className="text-slate-900">{profileState}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateUrl({ state: profileState, page: 1 })}
                    className="px-3 py-1.5 rounded-lg bg-ink hover:bg-ink-900 text-white font-semibold transition-colors cursor-pointer"
                  >
                    Filter institutions in {profileState}
                  </button>
                  <Link
                    href={`/states/${findStateSlug(profileState)}`}
                    className="text-[#1D4ED8] hover:underline font-medium"
                  >
                    View {profileState} guide →
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedProfileBanner(true)}
                  aria-label="Dismiss profile state suggestion"
                  className="text-slate-400 hover:text-slate-700 font-bold px-2 py-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Matched Branch Career Banner */}
            {matchedBranch && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CompassIcon className="w-5 h-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                  <span className="text-slate-800 font-medium">
                    Looking into <strong>{matchedBranch.name}</strong>? Explore curated industry roles, estimated CTC ranges, and GATE PSUs.
                  </span>
                </div>
                <Link
                  href={`/careers/branch/branch-${matchedBranch.code.toLowerCase()}`}
                  className="font-bold text-[#1D4ED8] hover:text-white hover:bg-[#1D4ED8] bg-white px-3.5 py-1.5 rounded-xl border border-blue-300 shrink-0 transition-colors text-center"
                >
                  Explore careers after {matchedBranch.code} →
                </Link>
              </div>
            )}

            {/* Search & Sort Bar */}
            <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1 min-w-0">
                  <label htmlFor="inst-search" className="sr-only">
                    Search by institution, city, branch, exam, or code
                  </label>
                  <SearchIcon
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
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
                    placeholder="Search by institution, city, branch, exam, code..."
                    className="w-full h-11 pl-10 pr-3 text-base sm:text-sm rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label
                    htmlFor="inst-sort"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap"
                  >
                    Sort By:
                  </label>
                  <select
                    id="inst-sort"
                    value={activeSort}
                    onChange={(e) => updateUrl({ sort: e.target.value as SortOption, page: 1 })}
                    className="h-11 px-3 text-base sm:text-sm font-semibold text-slate-800 rounded-xl border border-slate-300 bg-white focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Active Filter Chips */}
              {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">Active:</span>
                  {activeFilters.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-ink border border-blue-200 text-xs font-medium hover:bg-blue-100 transition-colors cursor-pointer"
                    >
                      <span>{chip.label}</span>
                      <span aria-hidden="true" className="font-bold">
                        ×
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline ml-1 cursor-pointer"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </section>

            {/* Results Status Bar */}
            {!isUpcomingEmptyCategory && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm">
                <div role="status" className="text-slate-700 font-medium tabular-nums">
                  Showing <strong className="text-slate-900">{items.length}</strong> of{' '}
                  <strong className="text-slate-900">
                    {pagination.total.toLocaleString('en-IN')}
                  </strong>{' '}
                  institutions
                  {paramState ? ` in ${paramState}` : ''}
                </div>
                {paramState && (
                  <Link
                    href={`/states/${findStateSlug(paramState)}`}
                    className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>View {paramState} Admissions Guide</span>
                    <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}

            {/* Main Results Area */}
            {isLoading && !data ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-3"
                  >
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
              <section className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 flex flex-col gap-5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-ink flex items-center justify-center shrink-0 border border-blue-200">
                    <BookOpenIcon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink">
                      {activeCategoryInfo.label}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">
                      Category ready for upcoming state datasets
                    </h2>
                    <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                      The partitioned institution schema for{' '}
                      <strong>{activeCategoryInfo.label}</strong> is active and category-isolated.
                      State-wise records will appear here automatically as verified datasets are added
                      and synced.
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
              <section className="bg-white rounded-2xl border border-slate-200 p-10 text-center flex flex-col items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <SearchIcon className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    No institutions match your filters
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 max-w-lg mx-auto">
                    {paramState
                      ? `No ${activeCategory === 'all' ? 'indexed' : activeCategory} records matched in ${paramState} for your current filters. Try widening your fee, exam, or branch filters.`
                      : 'Try clearing your search, fee range, exam, or state filters to see more institutions.'}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-ink-900 transition-colors cursor-pointer"
                  >
                    Clear All Filters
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
              /* Institution Cards Grid (RootLayout mounts <CompareBar /> at bottom) */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {items.map((item) => {
                  const isSaved = accountSavedIds.has(item.id) || localSavedIds.has(item.id);
                  return (
                    <InstitutionExplorerCard
                      key={item.uid || `${item.category}-${item.id}`}
                      item={item}
                      isSaved={isSaved}
                      onToggleSave={handleToggleSave}
                    />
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
          </main>
        </div>
      </div>
    </div>
  );
}

export default function InstitutionsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-slate-600">
          Loading institutions explorer…
        </div>
      }
    >
      <InstitutionsExplorerContent />
    </Suspense>
  );
}
