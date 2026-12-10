'use client';

import { useEffect, useCallback } from 'react';
import { create } from 'zustand';
import { useRouter, usePathname } from 'next/navigation';
import {
  StudentProfile,
  StudentLevel,
  StudentStream,
  JourneyResolution,
} from '@/types/studentProfile';
import {
  getJourneyResolution,
  searchParamsToProfile,
  profileToSearchParams,
} from '@/lib/journey/journeyEngine';
import { findStateSlug } from '@/lib/constants';

export const STUDENT_PROFILE_KEY = 'student_profile';
export const EDUSELECT_PROFILE_KEY = 'eduselect_student_profile';
export const ONBOARDING_DISMISSED_KEY = 'onboarding_dismissed';

export type OnboardingStageId =
  | 'CLASS_10'
  | 'CLASS_12'
  | 'ITI'
  | 'DIPLOMA'
  | 'UG_ENGG'
  | 'UG_OTHER'
  | 'PROFESSIONAL'
  | 'PG';

export interface OnboardingProfile {
  level: string;
  stream: string;
  subjects: string[];
  primaryGoal: string;
  state?: string;
  completedAt: string;
}

export const DEFAULT_PROFILE: StudentProfile = {
  level: '12th',
  stream: 'PCM',
  state: 'Karnataka',
  board: 'Karnataka',
  category: 'GM',
};

export const STAGE_TO_LEVEL: Record<string, StudentLevel> = {
  CLASS_10: '10th',
  CLASS_12: '12th',
  ITI: 'iti',
  DIPLOMA: 'diploma',
  UG_ENGG: 'btech',
  UG_OTHER: 'degree',
  PROFESSIONAL: 'professional',
  PG: 'pg',
  '10th': '10th',
  '12th': '12th',
  iti: 'iti',
  diploma: 'diploma',
  btech: 'btech',
  degree: 'degree',
  professional: 'professional',
  pg: 'pg',
};

export const LEVEL_TO_STAGE: Record<StudentLevel, OnboardingStageId> = {
  '10th': 'CLASS_10',
  '12th': 'CLASS_12',
  iti: 'ITI',
  diploma: 'DIPLOMA',
  btech: 'UG_ENGG',
  degree: 'UG_OTHER',
  professional: 'PROFESSIONAL',
  pg: 'PG',
};

export const STAGE_LABELS: Record<string, string> = {
  CLASS_10: 'Class 10th (Matric / SSLC)',
  CLASS_12: 'Class 12th / 2nd PU',
  DIPLOMA: 'Polytechnic Diploma',
  ITI: 'ITI Trade Student',
  UG_ENGG: 'B.Tech / B.E.',
  UG_OTHER: 'Degree Graduate / Student',
  PROFESSIONAL: 'Professional Degree',
  PG: 'Postgraduate / Master',
  '10th': 'Class 10th (Matric / SSLC)',
  '12th': 'Class 12th / 2nd PU',
  diploma: 'Polytechnic Diploma',
  iti: 'ITI Trade Student',
  btech: 'B.Tech / B.E.',
  degree: 'Degree Graduate / Student',
  professional: 'Professional Degree',
  pg: 'Postgraduate / Master',
};

export const STREAM_LABELS: Record<string, string> = {
  SCIENCE: 'Science (11th / PUC)',
  PCM: 'Science — PCM',
  PCB: 'Science — PCB',
  PCMB: 'Science — PCMB',
  PCMC: 'Science — PCMC',
  COMMERCE: 'Commerce',
  COMMERCE_MATHS: 'Commerce + Maths',
  COMMERCE_NO_MATHS: 'Commerce',
  Commerce: 'Commerce',
  ARTS: 'Arts / Humanities',
  Arts: 'Arts / Humanities',
  DIPLOMA: 'Polytechnic Diploma',
  ITI: 'ITI Trade',
  EXPLORING: 'Exploring All Options',
  CSE: 'Computer Science (CSE)',
  MECH: 'Mechanical Engineering',
  ME: 'Mechanical Engineering',
  ECE: 'Electronics & Comm (ECE)',
  CIVIL: 'Civil Engineering',
  CE: 'Civil Engineering',
  EEE: 'Electrical & Electronics',
  AI: 'AI & Data Science',
  SOFTWARE: 'Software / IT / AI',
  CORE: 'Core Engineering / PSUs',
  HIGHER_STUDIES: 'Higher Studies (M.Tech / MS)',
  MANAGEMENT: 'Product & Management (MBA)',
  GOVT_EXAMS: 'Government & Banking Exams',
  CORPORATE: 'Corporate & Finance Roles',
  POST_GRAD: 'Postgraduate Degree',
  MBA: 'Management (MBA / PGDM)',
  MTECH: 'M.Tech / M.E.',
  MSC: 'M.Sc / Pure Sciences',
  MCA: 'MCA (Computer Applications)',
  BSC: 'B.Sc',
  BCOM: 'B.Com',
  BCA: 'BCA',
  BBA: 'BBA',
  BA: 'B.A.',
  MBBS: 'MBBS / BDS',
  LAW: 'Law (LLB)',
  PHARMACY: 'Pharmacy',
  ARCHITECTURE: 'Architecture (B.Arch)',
  CA: 'CA / CS / CMA',
  ELECTRICIAN: 'Electrician',
  FITTER: 'Fitter',
  COPA: 'COPA',
  ELECTRONICS: 'Electronics Mechanic',
  OTHER: 'Other Specialization',
  Other: 'General / Other',
};

export function normalizeLevel(raw?: string): StudentLevel {
  if (!raw) return '12th';
  const direct = STAGE_TO_LEVEL[raw] || STAGE_TO_LEVEL[raw.toUpperCase()] || STAGE_TO_LEVEL[raw.toLowerCase()];
  return direct || '12th';
}

export function normalizeStreamToProfileStream(rawStream?: string, level?: StudentLevel): StudentStream {
  if (!rawStream) {
    return level === '12th' ? 'PCM' : 'Other';
  }
  const upper = rawStream.trim().toUpperCase();
  if (upper === 'PCM' || upper === 'SCIENCE') return 'PCM';
  if (upper === 'PCB') return 'PCB';
  if (upper === 'PCMB') return 'PCMB';
  if (upper === 'PCMC') return 'PCMC';
  if (upper === 'COMMERCE' || upper === 'COMMERCE_MATHS' || upper === 'COMMERCE_NO_MATHS') {
    return 'Commerce';
  }
  if (upper === 'ARTS') return 'Arts';
  return 'Other';
}

export function mapOnboardingToStudentProfile(raw: Partial<OnboardingProfile>): StudentProfile {
  const level = normalizeLevel(raw.level);
  const stream = normalizeStreamToProfileStream(raw.stream, level);
  const cleanState = typeof raw.state === 'string' && raw.state.trim() ? raw.state.trim() : undefined;
  return {
    level,
    stream,
    state: cleanState,
    board: cleanState === 'Karnataka' ? 'Karnataka' : 'Other',
    category: 'GM',
    interests: Array.isArray(raw.subjects) ? raw.subjects : undefined,
  };
}

export function mapStudentProfileToOnboarding(
  profile: StudentProfile,
  existing?: OnboardingProfile | null
): OnboardingProfile {
  const stage = LEVEL_TO_STAGE[profile.level] || 'CLASS_12';
  let stream = existing?.stream || 'PCM';
  if (profile.level === '12th') {
    if (profile.stream === 'Commerce') {
      stream = existing?.stream?.startsWith('COMMERCE') ? existing.stream : 'COMMERCE_NO_MATHS';
    } else if (profile.stream === 'Arts') {
      stream = 'ARTS';
    } else if (profile.stream && ['PCM', 'PCB', 'PCMB', 'PCMC'].includes(profile.stream)) {
      stream = profile.stream;
    }
  } else if (profile.level === '10th') {
    if (profile.stream === 'Commerce') stream = 'COMMERCE';
    else if (profile.stream === 'Arts') stream = 'ARTS';
    else if (profile.stream === 'PCM' || profile.stream === 'PCB' || profile.stream === 'PCMB') stream = 'SCIENCE';
    else stream = existing?.stream || 'EXPLORING';
  } else if (!existing?.stream) {
    stream = 'OTHER';
  }

  return {
    level: stage,
    stream,
    subjects: existing?.subjects || profile.interests || [],
    primaryGoal: existing?.primaryGoal || 'careers',
    state: profile.state || '',
    completedAt: new Date().toISOString(),
  };
}

export function getCareersStreamSlug(level: StudentLevel, rawStream?: string): string {
  if (!rawStream) return '';
  const upper = rawStream.trim().toUpperCase();
  if (level === '10th') {
    if (upper === 'SCIENCE' || upper === 'PCM' || upper === 'PCB' || upper === 'PCMB') return 'science';
    if (upper === 'COMMERCE') return 'commerce';
    if (upper === 'ARTS') return 'arts';
    if (upper === 'DIPLOMA') return 'diploma';
    if (upper === 'ITI') return 'iti';
    if (upper === 'EXPLORING' || upper === 'NOT_SURE' || upper === 'OTHER') return 'not_sure';
  }
  if (level === '12th') {
    if (['PCM', 'PCB', 'PCMB', 'PCMC', 'COMMERCE_MATHS', 'COMMERCE_NO_MATHS', 'ARTS', 'VOCATIONAL'].includes(upper)) {
      return upper.toLowerCase();
    }
    if (upper === 'COMMERCE') return 'commerce_no_maths';
  }
  if (level === 'diploma') {
    if (upper === 'MECH') return 'me';
    if (upper === 'CIVIL') return 'ce';
    return upper.toLowerCase();
  }
  if (level === 'btech') {
    if (upper === 'SOFTWARE') return 'cse';
    if (upper === 'CORE') return 'me';
    if (['CSE', 'ECE', 'ME', 'CE', 'EEE', 'AI', 'OTHER'].includes(upper)) return upper.toLowerCase();
    return '';
  }
  if (level === 'degree') {
    if (['BSC', 'BCOM', 'BCA', 'BBA', 'BA', 'OTHER'].includes(upper)) return upper.toLowerCase();
    return '';
  }
  if (level === 'professional') {
    if (['MBBS', 'LAW', 'PHARMACY', 'ARCHITECTURE', 'CA', 'OTHER'].includes(upper)) return upper.toLowerCase();
    return '';
  }
  if (level === 'pg') {
    if (['MTECH', 'MBA', 'MSC', 'MCA', 'OTHER'].includes(upper)) return upper.toLowerCase();
    return '';
  }
  if (level === 'iti') {
    if (['ELECTRICIAN', 'FITTER', 'WELDER', 'MACHINIST', 'COPA', 'ELECTRONICS', 'OTHER'].includes(upper)) {
      return upper.toLowerCase();
    }
  }
  return '';
}

export function getCareersUrlForProfile(
  profile: Partial<StudentProfile>,
  onboardingProfile?: OnboardingProfile | null
): string {
  const level = normalizeLevel(onboardingProfile?.level || profile.level);
  const streamSlug = getCareersStreamSlug(level, onboardingProfile?.stream || profile.stream);
  const params = new URLSearchParams();
  params.set('level', level);
  if (streamSlug) params.set('stream', streamSlug);
  const subjects = onboardingProfile?.subjects || profile.interests;
  if (Array.isArray(subjects) && subjects.length > 0) {
    params.set('subjects', subjects.join(','));
  }
  return `/careers?${params.toString()}`;
}

export function getPredictorUrlForState(state?: string): string {
  const clean = (state || '').trim();
  if (!clean) return '/predictors';
  if (clean.toLowerCase() === 'karnataka') return '/kcet-2026-predictor';
  return `/predictors?state=${encodeURIComponent(clean)}`;
}

export function getCalendarStreamForProfile(profile?: Partial<StudentProfile>, onboardingProfile?: OnboardingProfile | null): string {
  const level = normalizeLevel(onboardingProfile?.level || profile?.level);
  const rawStream = (onboardingProfile?.stream || profile?.stream || '').toUpperCase();
  if (level === '12th') {
    if (rawStream === 'PCB' || rawStream === 'MBBS') return 'medical';
    if (rawStream === 'PCM' || rawStream === 'PCMC') return 'engineering';
    if (rawStream.startsWith('COMMERCE') || rawStream === 'ARTS') return 'degree';
  }
  if (level === 'btech') return 'engineering';
  if (level === 'degree') return 'degree';
  return '';
}

export function getCalendarUrlForProfile(
  profile?: Partial<StudentProfile>,
  onboardingProfile?: OnboardingProfile | null
): string {
  const params = new URLSearchParams();
  const state = (onboardingProfile?.state || profile?.state || '').trim();
  if (state) params.set('state', findStateSlug(state));
  const stream = getCalendarStreamForProfile(profile, onboardingProfile);
  if (stream) params.set('stream', stream);
  const qs = params.toString();
  return qs ? `/calendar?${qs}` : '/calendar';
}

export function getStateGuideUrl(state?: string): string {
  const clean = (state || '').trim();
  if (!clean) return '/states';
  return `/states/${findStateSlug(clean)}`;
}

/**
 * Build a unified /institutions explorer URL with optional state and category filters.
 */
export function getInstitutionsUrlForState(state?: string, category?: string): string {
  const params = new URLSearchParams();
  const cleanCategory = (category || '').trim();
  if (cleanCategory && cleanCategory !== 'all') {
    params.set('category', cleanCategory);
  }
  const cleanState = (state || '').trim();
  if (cleanState && cleanState !== 'All-India') {
    params.set('state', cleanState);
  }
  const qs = params.toString();
  return qs ? `/institutions?${qs}` : '/institutions';
}

interface StudentProfileStoreState {
  profile: StudentProfile;
  onboardingProfile: OnboardingProfile | null;
  hasSavedProfile: boolean;
  isBannerDismissed: boolean;
  isLoaded: boolean;
  syncFromStorageAndUrl: () => void;
  saveOnboardingProfile: (nextOnboarding: OnboardingProfile) => void;
  updateProfile: (updates: Partial<StudentProfile>) => StudentProfile;
  resetProfile: () => void;
  dismissBanner: () => void;
}

function readLocalProfileState(): {
  profile: StudentProfile;
  onboardingProfile: OnboardingProfile | null;
  hasSavedProfile: boolean;
  isBannerDismissed: boolean;
} {
  if (typeof window === 'undefined') {
    return {
      profile: DEFAULT_PROFILE,
      onboardingProfile: null,
      hasSavedProfile: false,
      isBannerDismissed: false,
    };
  }

  let onboardingProfile: OnboardingProfile | null = null;
  let storedEduProfile: Partial<StudentProfile> | null = null;
  let isBannerDismissed = false;

  try {
    const rawOnboarding = localStorage.getItem(STUDENT_PROFILE_KEY);
    if (rawOnboarding) {
      const parsed = JSON.parse(rawOnboarding);
      if (parsed && typeof parsed === 'object' && parsed.level) {
        onboardingProfile = {
          level: String(parsed.level),
          stream: typeof parsed.stream === 'string' ? parsed.stream : '',
          subjects: Array.isArray(parsed.subjects) ? parsed.subjects.filter((s: unknown) => typeof s === 'string') : [],
          primaryGoal: typeof parsed.primaryGoal === 'string' ? parsed.primaryGoal : 'careers',
          state: typeof parsed.state === 'string' ? parsed.state : '',
          completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    // Ignore malformed student_profile JSON
  }

  try {
    const rawEdu = localStorage.getItem(EDUSELECT_PROFILE_KEY);
    if (rawEdu) {
      const parsed = JSON.parse(rawEdu);
      if (parsed && typeof parsed === 'object' && parsed.level) {
        storedEduProfile = parsed;
      }
    }
  } catch {
    // Ignore malformed eduselect_student_profile JSON
  }

  try {
    isBannerDismissed = localStorage.getItem(ONBOARDING_DISMISSED_KEY) === 'true';
  } catch {
    // Ignore
  }

  let urlOverrides: Partial<StudentProfile> = {};
  try {
    const search = new URLSearchParams(window.location.search);
    urlOverrides = searchParamsToProfile(search);
  } catch {
    // Ignore
  }

  const hasSavedProfile = Boolean(onboardingProfile || storedEduProfile);

  let baseProfile: StudentProfile = { ...DEFAULT_PROFILE };
  if (onboardingProfile) {
    baseProfile = {
      ...baseProfile,
      ...mapOnboardingToStudentProfile(onboardingProfile),
      ...(storedEduProfile || {}),
    };
    // Ensure onboarding state wins if set on onboardingProfile
    if (typeof onboardingProfile.state === 'string') {
      baseProfile.state = onboardingProfile.state.trim() || undefined;
    }
  } else if (storedEduProfile) {
    baseProfile = {
      ...baseProfile,
      ...storedEduProfile,
    };
  }

  if (urlOverrides.level || urlOverrides.stream || urlOverrides.state) {
    baseProfile = {
      ...baseProfile,
      ...urlOverrides,
    };
  }

  return {
    profile: baseProfile,
    onboardingProfile,
    hasSavedProfile,
    isBannerDismissed,
  };
}

let storageListenerAttached = false;

export const useStudentProfileStore = create<StudentProfileStoreState>((set, get) => ({
  profile: DEFAULT_PROFILE,
  onboardingProfile: null,
  hasSavedProfile: false,
  isBannerDismissed: false,
  isLoaded: false,

  syncFromStorageAndUrl: () => {
    const next = readLocalProfileState();
    set({
      ...next,
      isLoaded: true,
    });
  },

  saveOnboardingProfile: (nextOnboarding) => {
    const mapped = mapOnboardingToStudentProfile(nextOnboarding);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(nextOnboarding));
        localStorage.setItem(EDUSELECT_PROFILE_KEY, JSON.stringify(mapped));
        localStorage.setItem(ONBOARDING_DISMISSED_KEY, 'false');
      } catch (e) {
        console.warn('Could not persist student profile to localStorage', e);
      }
    }
    set({
      profile: mapped,
      onboardingProfile: nextOnboarding,
      hasSavedProfile: true,
      isBannerDismissed: false,
      isLoaded: true,
    });
  },

  updateProfile: (updates) => {
    const prev = get().profile;
    const prevOnboarding = get().onboardingProfile;
    const nextProfile: StudentProfile = {
      ...prev,
      ...updates,
    };
    const nextOnboarding = mapStudentProfileToOnboarding(nextProfile, prevOnboarding);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(EDUSELECT_PROFILE_KEY, JSON.stringify(nextProfile));
        localStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(nextOnboarding));
        localStorage.setItem(ONBOARDING_DISMISSED_KEY, 'false');
      } catch (e) {
        console.warn('Could not write student profile to localStorage', e);
      }
    }
    set({
      profile: nextProfile,
      onboardingProfile: nextOnboarding,
      hasSavedProfile: true,
      isBannerDismissed: false,
      isLoaded: true,
    });
    return nextProfile;
  },

  resetProfile: () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(STUDENT_PROFILE_KEY);
        localStorage.removeItem(EDUSELECT_PROFILE_KEY);
        localStorage.removeItem(ONBOARDING_DISMISSED_KEY);
      } catch (e) {
        console.warn('Could not clear student profile from localStorage', e);
      }
    }
    set({
      profile: DEFAULT_PROFILE,
      onboardingProfile: null,
      hasSavedProfile: false,
      isBannerDismissed: false,
      isLoaded: true,
    });
  },

  dismissBanner: () => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(ONBOARDING_DISMISSED_KEY, 'true');
      } catch {
        // Ignore
      }
    }
    set({ isBannerDismissed: true });
  },
}));

export function useStudentProfile() {
  const router = useRouter();
  const pathname = usePathname();

  const profile = useStudentProfileStore((s) => s.profile);
  const onboardingProfile = useStudentProfileStore((s) => s.onboardingProfile);
  const hasSavedProfile = useStudentProfileStore((s) => s.hasSavedProfile);
  const isBannerDismissed = useStudentProfileStore((s) => s.isBannerDismissed);
  const isLoaded = useStudentProfileStore((s) => s.isLoaded);
  const syncFromStorageAndUrl = useStudentProfileStore((s) => s.syncFromStorageAndUrl);
  const saveOnboardingProfile = useStudentProfileStore((s) => s.saveOnboardingProfile);
  const storeUpdateProfile = useStudentProfileStore((s) => s.updateProfile);
  const resetProfile = useStudentProfileStore((s) => s.resetProfile);
  const dismissBanner = useStudentProfileStore((s) => s.dismissBanner);

  useEffect(() => {
    syncFromStorageAndUrl();

    if (typeof window !== 'undefined' && !storageListenerAttached) {
      storageListenerAttached = true;
      window.addEventListener('storage', (event) => {
        if (
          event.key === null ||
          event.key === STUDENT_PROFILE_KEY ||
          event.key === EDUSELECT_PROFILE_KEY ||
          event.key === ONBOARDING_DISMISSED_KEY
        ) {
          useStudentProfileStore.getState().syncFromStorageAndUrl();
        }
      });
    }
  }, [pathname, syncFromStorageAndUrl]);

  const updateProfile = useCallback(
    (updates: Partial<StudentProfile>, syncToUrl: boolean = false) => {
      const next = storeUpdateProfile(updates);
      if (syncToUrl && pathname) {
        const params = profileToSearchParams(next);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      }
    },
    [storeUpdateProfile, router, pathname]
  );

  const setLevel = useCallback(
    (level: StudentLevel, stream?: StudentStream) => {
      const defaultStream: StudentStream =
        stream || (level === '12th' ? 'PCM' : 'Other');
      updateProfile({ level, stream: defaultStream }, true);
    },
    [updateProfile]
  );

  const resolution: JourneyResolution = getJourneyResolution(profile);

  return {
    profile,
    onboardingProfile,
    hasSavedProfile,
    isBannerDismissed,
    resolution,
    isLoaded,
    updateProfile,
    setLevel,
    saveOnboardingProfile,
    resetProfile,
    dismissBanner,
  };
}
