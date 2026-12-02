'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { StudentProfile, StudentLevel, StudentStream, JourneyResolution } from '@/types/studentProfile';
import { getJourneyResolution, searchParamsToProfile, profileToSearchParams } from '@/lib/journey/journeyEngine';

const STORAGE_KEY = 'eduselect_student_profile';

const DEFAULT_PROFILE: StudentProfile = {
  level: '12th',
  stream: 'PCM',
  state: 'Karnataka',
  board: 'Karnataka',
  category: 'GM',
};

export function useStudentProfile() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [profile, setProfileState] = useState<StudentProfile>(DEFAULT_PROFILE);
  const [isLoaded, setIsLoaded] = useState(false);

  // Initialize from URL params or localStorage
  useEffect(() => {
    let initial: Partial<StudentProfile> = {};

    // 1. Check URL search params
    if (searchParams) {
      const fromUrl = searchParamsToProfile(searchParams);
      if (fromUrl.level) {
        initial = { ...initial, ...fromUrl };
      }
    }

    // 2. Fall back to localStorage ('eduselect_student_profile' or onboarding 'student_profile')
    if (!initial.level && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.level) {
            initial = { ...initial, ...parsed };
          }
        } else {
          const legacyStored = localStorage.getItem('student_profile');
          if (legacyStored) {
            const parsed = JSON.parse(legacyStored);
            const lvlMap: Record<string, StudentLevel> = {
              CLASS_10: '10th',
              CLASS_12: '12th',
              ITI: 'iti',
              DIPLOMA: 'diploma',
              UG_ENGG: 'btech',
              UG_OTHER: 'degree',
            };
            const strmMap: Record<string, StudentStream> = {
              PCM: 'PCM',
              PCB: 'PCB',
              PCMB: 'PCMB',
              COMMERCE: 'Commerce',
              COMMERCE_MATHS: 'Commerce',
              COMMERCE_NO_MATHS: 'Commerce',
              ARTS: 'Arts',
              SCIENCE: 'PCMB',
            };
            if (parsed?.level && lvlMap[parsed.level]) {
              initial.level = lvlMap[parsed.level];
            }
            if (parsed?.stream && strmMap[parsed.stream]) {
              initial.stream = strmMap[parsed.stream];
            }
            if (typeof parsed?.state === 'string' && parsed.state.trim()) {
              initial.state = parsed.state.trim();
            }
          }
        }
      } catch (e) {
        console.warn('Could not read student profile from localStorage', e);
      }
    }

    setProfileState((prev) => ({
      ...prev,
      ...initial,
    }));
    setIsLoaded(true);
  }, [searchParams]);

  const updateProfile = useCallback(
    (updates: Partial<StudentProfile>, syncToUrl: boolean = false) => {
      setProfileState((prev) => {
        const next: StudentProfile = { ...prev, ...updates };
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            // Keep onboarding 'student_profile' state in sync when edited from banner tools
            const existingRaw = localStorage.getItem('student_profile');
            if (existingRaw) {
              const existing = JSON.parse(existingRaw);
              if (existing && typeof existing === 'object') {
                localStorage.setItem(
                  'student_profile',
                  JSON.stringify({ ...existing, state: next.state ?? existing.state })
                );
              }
            }
          } catch (e) {
            console.warn('Could not write student profile to localStorage', e);
          }
        }

        if (syncToUrl && pathname) {
          const params = profileToSearchParams(next);
          router.replace(`${pathname}?${params.toString()}`, { scroll: false });
        }

        return next;
      });
    },
    [router, pathname]
  );

  const setLevel = useCallback(
    (level: StudentLevel, stream?: StudentStream) => {
      const defaultStream: StudentStream =
        stream ||
        (level === '12th' ? 'PCM' : level === '10th' ? 'Other' : 'Other');
      updateProfile({ level, stream: defaultStream }, true);
    },
    [updateProfile]
  );

  const resolution: JourneyResolution = getJourneyResolution(profile);

  return {
    profile,
    resolution,
    isLoaded,
    updateProfile,
    setLevel,
  };
}
