'use client';

import React, { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { OfflineShortlist } from '@/components/features/OfflineShortlist';
import { CollegeCard, CollegeCardData } from '@/components/features/CollegeCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  ScaleIcon,
  HeartIcon,
  SparklesIcon,
  GraduationCapIcon,
  CompassIcon,
  CpuIcon,
  BookOpenIcon,
  ArrowRightIcon,
  CheckIcon,
  MapPinIcon,
} from '@/components/ui/Icons';
import toast from 'react-hot-toast';
import {
  useStudentProfile,
  STAGE_LABELS,
  STREAM_LABELS,
  getCareersUrlForProfile,
  getInstitutionsUrlForState,
  getPredictorUrlForState,
  getCalendarUrlForProfile,
  getStateGuideUrl,
} from '@/lib/store/useStudentProfile';
import { useCompareStore } from '@/lib/store/useCompareStore';
import {
  readOfflineShortlist,
  OFFLINE_SHORTLIST_EVENT,
  OFFLINE_SHORTLIST_KEY,
  type OfflineShortlistSnapshot,
} from '@/lib/offlineShortlist';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Request failed');
  return res.json();
};

interface SavedComparison {
  id: string;
  name: string;
  collegeIds: string[];
  createdAt: string;
}

export default function SavedDashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const isSignedIn = Boolean(session?.user);
  const userName = session?.user?.name ? session.user.name.split(' ')[0] : 'there';

  const {
    profile,
    onboardingProfile,
    hasSavedProfile,
    isBannerDismissed,
    isLoaded: profileLoaded,
    resetProfile,
    dismissBanner,
  } = useStudentProfile();

  const { selectedColleges, removeCollege, clearColleges } = useCompareStore();

  // Only call authenticated endpoints when signed in (no 401 errors for guests)
  const {
    data: collegesData,
    mutate: mutateColleges,
    isLoading: loadingColleges,
  } = useSWR(isSignedIn ? '/api/saved/colleges' : null, fetcher);

  const {
    data: comparisonsData,
    mutate: mutateComparisons,
    isLoading: loadingComparisons,
  } = useSWR(isSignedIn ? '/api/saved/comparisons' : null, fetcher);

  const compareIds = selectedColleges.map((c) => c.id).filter(Boolean).join(',');
  const { data: compareDetailsData, isLoading: loadingCompareDetails } = useSWR(
    compareIds ? `/api/colleges/compare?ids=${encodeURIComponent(compareIds)}` : null,
    fetcher
  );

  const savedColleges: CollegeCardData[] = useMemo(
    () => (Array.isArray(collegesData?.data) ? collegesData.data : []),
    [collegesData]
  );
  const savedComparisons: SavedComparison[] = useMemo(
    () => (Array.isArray(comparisonsData?.data) ? comparisonsData.data : []),
    [comparisonsData]
  );
  const compareColleges: CollegeCardData[] = useMemo(
    () => (Array.isArray(compareDetailsData?.data) ? compareDetailsData.data : []),
    [compareDetailsData]
  );

  const [offlineSnapshot, setOfflineSnapshot] = useState<OfflineShortlistSnapshot | null>(null);
  const [savedCareerCount, setSavedCareerCount] = useState<number>(0);
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    const syncLocal = () => {
      setOfflineSnapshot(readOfflineShortlist());
      try {
        const rawCareers = localStorage.getItem('saved_careers');
        if (rawCareers) {
          const parsed = JSON.parse(rawCareers);
          setSavedCareerCount(Array.isArray(parsed) ? parsed.length : 0);
        } else {
          setSavedCareerCount(0);
        }
      } catch {
        setSavedCareerCount(0);
      }
    };

    syncLocal();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === OFFLINE_SHORTLIST_KEY || e.key === 'saved_careers') {
        syncLocal();
      }
    };
    window.addEventListener(OFFLINE_SHORTLIST_EVENT, syncLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(OFFLINE_SHORTLIST_EVENT, syncLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleRemoveCollege = async (collegeId: string) => {
    try {
      const res = await fetch('/api/saved/colleges', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId }),
      });

      if (res.ok) {
        toast.success('Removed college from account list');
        mutateColleges();
      } else {
        toast.error('Failed to remove college');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  const handleSaveCompareToAccount = async (collegeId: string, name: string) => {
    if (!isSignedIn) return;
    setSavingId(collegeId);
    try {
      const res = await fetch('/api/saved/colleges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId }),
      });
      if (res.ok) {
        toast.success(`Saved ${name} to your account!`);
        mutateColleges();
      } else {
        toast.error('Could not save college to account');
      }
    } catch {
      toast.error('Network error while saving');
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteComparison = async (id: string) => {
    try {
      const res = await fetch('/api/saved/comparisons', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        toast.success('Comparison deleted');
        mutateComparisons();
      } else {
        toast.error('Failed to delete comparison');
      }
    } catch {
      toast.error('An error occurred');
    }
  };

  const handleClearProfile = () => {
    resetProfile();
    toast.success('Saved student profile cleared from this browser.');
  };

  // Deduplicated colleges across DB-saved and local Compare tray
  const savedIdSet = useMemo(() => new Set(savedColleges.map((c) => c.id)), [savedColleges]);
  const compareIdSet = useMemo(() => new Set(selectedColleges.map((c) => c.id)), [selectedColleges]);

  const unifiedColleges = useMemo(() => {
    const byId = new Map<string, CollegeCardData>();
    for (const c of savedColleges) byId.set(c.id, c);
    for (const c of compareColleges) {
      if (!byId.has(c.id)) byId.set(c.id, c);
    }
    return Array.from(byId.values());
  }, [savedColleges, compareColleges]);

  // Fallback for compare items that didn't resolve via /api/colleges/compare (e.g. slugs)
  const offlineReadyColleges = useMemo(() => {
    const list: { name: string; slug: string; city: string }[] = unifiedColleges.map((c) => ({
      name: c.name,
      slug: c.slug || c.id,
      city: c.city || c.state || '',
    }));
    const seen = new Set(list.map((c) => c.slug));
    for (const sel of selectedColleges) {
      const candidateSlug = sel.slug || sel.id;
      if (!seen.has(candidateSlug) && /^[a-z0-9-]+$/i.test(candidateSlug)) {
        seen.add(candidateSlug);
        list.push({
          name: sel.name,
          slug: candidateSlug,
          city: sel.city || sel.state || '',
        });
      }
    }
    return list;
  }, [unifiedColleges, selectedColleges]);

  const activeState = hasSavedProfile ? (onboardingProfile?.state || profile.state || '').trim() : '';
  const activeStageKey = onboardingProfile?.level || profile.level;
  const activeStreamKey = onboardingProfile?.stream || profile.stream || '';

  const collegesUrl = getInstitutionsUrlForState(activeState);
  const engineeringCollegesUrl = getInstitutionsUrlForState(activeState, 'engineering');
  const careersUrl = hasSavedProfile
    ? getCareersUrlForProfile(profile, onboardingProfile)
    : '/careers';
  const predictorUrl = getPredictorUrlForState(activeState);
  const calendarUrl = hasSavedProfile
    ? getCalendarUrlForProfile(profile, onboardingProfile)
    : '/calendar';
  const stateGuideUrl = getStateGuideUrl(activeState);
  const compareUrl = selectedColleges.length >= 2
    ? `/compare?ids=${selectedColleges.map((c) => c.id).join(',')}`
    : '/compare';
  const counsellorUrl = hasSavedProfile
    ? `/ai-counsellor?level=${encodeURIComponent(profile.level)}&stream=${encodeURIComponent(activeStreamKey)}${
        activeState ? `&state=${encodeURIComponent(activeState)}` : ''
      }`
    : '/ai-counsellor';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* 1. TOP HEADER */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {isSignedIn ? `Welcome back, ${userName}!` : 'My Plan & Shortlist'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Your saved profile, shortlisted colleges, comparison tray, and next admissions steps—all in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link href="/onboarding">
            <Button variant="outline" size="sm" className="gap-1.5 font-bold text-xs cursor-pointer">
              <SparklesIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>{hasSavedProfile ? 'Edit Profile' : 'Personalize Profile'}</span>
            </Button>
          </Link>
          <Link href={collegesUrl}>
            <Button variant="primary" size="sm" className="font-bold text-xs cursor-pointer">
              + Explore Colleges
            </Button>
          </Link>
        </div>
      </div>

      {/* Guest Info Banner (never force login to explore/compare) */}
      {sessionStatus !== 'loading' && !isSignedIn && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="text-slate-900">No login required:</strong> Your profile, Compare tray, and offline device shortlist stay in this browser. Sign in only if you want to sync saved lists across devices.{' '}
            <Link href="/about-data#privacy" className="font-semibold text-blue-700 underline hover:text-blue-900">
              Privacy &amp; device data
            </Link>
            .
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login?callbackUrl=/saved"
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors"
            >
              Sign in (optional)
            </Link>
          </div>
        </div>
      )}

      {/* 2. PERSONALIZATION HERO BANNER (if no profile saved and not dismissed) */}
      {profileLoaded && !hasSavedProfile && !isBannerDismissed && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-7 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/10">
          <div className="flex flex-col gap-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold w-fit border border-blue-400/30">
              <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
              <span>Tailor Your Experience</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Set Your Stage, Stream, and Home State
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Takes under a minute. Your state guides, document checklist, exam calendar, and college recommendations will pre-fill automatically.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={dismissBanner}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/20 text-center cursor-pointer"
            >
              Dismiss
            </button>
            <Link
              href="/onboarding"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <span>Personalize in 1 Min</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* 3. ACTIVE STUDENT PROFILE CARD */}
      {profileLoaded && hasSavedProfile && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckIcon className="w-4 h-4 text-emerald-600" />
                <span>Active Student Profile</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold">
                {STAGE_LABELS[activeStageKey] || activeStageKey}
              </span>
              {activeStreamKey && (
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold border border-indigo-200">
                  {STREAM_LABELS[activeStreamKey] || activeStreamKey}
                </span>
              )}
              {activeState && (
                <Link
                  href={stateGuideUrl}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-slate-800 text-[11px] font-bold border border-blue-200 hover:border-blue-400"
                >
                  <MapPinIcon className="w-3 h-3 text-blue-600" />
                  <span>{activeState}</span>
                </Link>
              )}
            </div>

            {onboardingProfile?.subjects && onboardingProfile.subjects.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-600">
                <span className="font-semibold text-slate-500">Liked Subjects:</span>
                {onboardingProfile.subjects.map((subj) => (
                  <span key={subj} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-medium text-[11px]">
                    {subj}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href={careersUrl}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-colors"
            >
              Matching Careers →
            </Link>
            <Link
              href={counsellorUrl}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-200 transition-colors flex items-center gap-1.5"
            >
              <SparklesIcon className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Counsellor</span>
            </Link>
            <Link
              href="/onboarding"
              className="px-3 py-2 text-xs font-semibold text-blue-700 hover:underline"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={handleClearProfile}
              className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              Clear Profile
            </button>
          </div>
        </div>
      )}

      {/* 4. NEXT-STEP PLANNING LAUNCHPADS */}
      <section className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <CompassIcon className="w-5 h-5 text-blue-600" />
            <span>Your Next Steps</span>
          </h2>
          {savedCareerCount > 0 && (
            <Link
              href="/careers"
              className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full hover:bg-emerald-100"
            >
              {savedCareerCount} saved career {savedCareerCount === 1 ? 'path' : 'paths'} →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <Link
            href={collegesUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <GraduationCapIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Colleges{activeState ? ` (${activeState})` : ''}
              </h3>
              <p className="text-xs text-slate-500 mt-1">Browse fees, branches, and official listings.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">Open Colleges →</span>
          </Link>

          <Link
            href={compareUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <ScaleIcon className="w-5 h-5" />
              </div>
              {selectedColleges.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedColleges.length}/4 ready
                </span>
              )}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Compare Colleges
              </h3>
              <p className="text-xs text-slate-500 mt-1">Compare up to 4 colleges side-by-side.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">Open Compare →</span>
          </Link>

          <Link
            href={predictorUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <CpuIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Exam Predictors
              </h3>
              <p className="text-xs text-slate-500 mt-1">Check rank &amp; cutoff bands for your state.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">Check Predictors →</span>
          </Link>

          <Link
            href="/scholarships"
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <BookOpenIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Scholarships
              </h3>
              <p className="text-xs text-slate-500 mt-1">Explore central &amp; state scholarship schemes.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">Explore Scholarships →</span>
          </Link>

          <Link
            href={calendarUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <MapPinIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Admissions Calendar
              </h3>
              <p className="text-xs text-slate-500 mt-1">Track verified &amp; pending exam dates.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">View Dates →</span>
          </Link>
        </div>
      </section>

      {/* 5. UNIFIED SHORTLISTED COLLEGES (Account Saved + Compare Tray) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <HeartIcon className="w-5 h-5 text-rose-500 fill-rose-500 shrink-0" />
            <span>Your Shortlisted Colleges</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
              {unifiedColleges.length}
            </span>
          </h2>
          <div className="flex items-center gap-3">
            {selectedColleges.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearColleges();
                  toast.success('Cleared Compare tray');
                }}
                className="text-xs font-semibold text-slate-600 hover:text-rose-600 cursor-pointer"
              >
                Clear Compare Tray ({selectedColleges.length})
              </button>
            )}
            <Link href={collegesUrl} className="text-xs font-bold text-blue-600 hover:underline">
              Browse Colleges →
            </Link>
          </div>
        </div>

        {(isSignedIn && loadingColleges) || (compareIds && loadingCompareDetails) ? (
          <div className="p-8 text-center text-slate-500 text-sm">Loading your shortlist...</div>
        ) : unifiedColleges.length === 0 ? (
          <Card className="p-8 sm:p-10 text-center flex flex-col items-center gap-4 bg-white border border-slate-200 rounded-3xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
              <HeartIcon className="w-6 h-6" />
            </div>
            <div className="max-w-md">
              <h3 className="font-bold text-base text-slate-900">No colleges shortlisted yet</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Click &ldquo;+ Add to Compare&rdquo; on any college card while exploring—no account needed—or save colleges to your account to build your shortlist here.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap justify-center pt-1">
              <Link href={engineeringCollegesUrl}>
                <Button variant="primary" size="sm" className="font-bold text-xs cursor-pointer">
                  Explore Engineering Colleges
                </Button>
              </Link>
              <Link href="/institutions">
                <Button variant="outline" size="sm" className="font-bold text-xs cursor-pointer">
                  All Institutions Explorer
                </Button>
              </Link>
              <Link href={stateGuideUrl}>
                <Button variant="outline" size="sm" className="font-bold text-xs cursor-pointer">
                  {activeState ? `${activeState} Guide` : 'State Guides'}
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {unifiedColleges.map((college) => {
              const isInAccount = savedIdSet.has(college.id);
              const isInCompare = compareIdSet.has(college.id);

              return (
                <div key={college.id} className="relative flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isInAccount && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[11px] font-bold">
                          Saved to Account
                        </span>
                      )}
                      {isInCompare && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
                          In Compare Tray
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {isSignedIn && !isInAccount && (
                        <button
                          type="button"
                          disabled={savingId === college.id}
                          onClick={() => handleSaveCompareToAccount(college.id, college.name)}
                          className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {savingId === college.id ? 'Saving...' : 'Save to Account'}
                        </button>
                      )}
                      {isInAccount && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCollege(college.id)}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove Saved
                        </button>
                      )}
                      {isInCompare && (
                        <button
                          type="button"
                          onClick={() => removeCollege(college.id)}
                          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                        >
                          Remove Compare
                        </button>
                      )}
                    </div>
                  </div>
                  <CollegeCard college={college} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. OFFLINE DEVICE SHORTLIST (Single unified control block) */}
      <div className="flex flex-col gap-4">
        <OfflineShortlist
          colleges={offlineReadyColleges}
          ready={offlineReadyColleges.length > 0}
        />

        {/* If offline device snapshot has colleges while unified online list is empty (e.g. offline/cleared compare), show a concise preview */}
        {offlineSnapshot && offlineSnapshot.colleges.length > 0 && unifiedColleges.length === 0 && (
          <Card className="p-5 bg-white border border-slate-200 rounded-2xl">
            <h3 className="text-sm font-bold text-slate-900 mb-2">
              Colleges stored in your offline device copy ({offlineSnapshot.colleges.length})
            </h3>
            <ul className="divide-y divide-slate-100 text-sm">
              {offlineSnapshot.colleges.slice(0, 10).map((col) => (
                <li key={col.slug} className="py-2 flex items-center justify-between gap-3">
                  <Link href={`/colleges/${encodeURIComponent(col.slug)}`} className="font-semibold text-blue-700 hover:underline">
                    {col.name}
                  </Link>
                  {col.city && <span className="text-xs text-slate-500 shrink-0">{col.city}</span>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      {/* 7. SAVED ACCOUNT COMPARISONS (Shown clearly for signed-in users, or non-blocking note for guests) */}
      {isSignedIn && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <ScaleIcon className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Saved Comparison Sets</span>
              <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {savedComparisons.length}
              </span>
            </h2>
            <Link href={compareUrl} className="text-xs font-bold text-blue-600 hover:underline">
              Launch Compare Tool →
            </Link>
          </div>

          {loadingComparisons ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading saved comparisons...</div>
          ) : savedComparisons.length === 0 ? (
            <Card className="p-8 text-center flex flex-col items-center gap-3 bg-white border border-slate-200 rounded-3xl">
              <h3 className="font-bold text-base text-slate-900">No saved comparison sets yet</h3>
              <p className="text-xs text-slate-600 max-w-md">
                Compare 2–4 colleges side-by-side and save the comparison table to revisit later.
              </p>
              <Link href={compareUrl}>
                <Button variant="outline" size="sm" className="font-bold text-xs cursor-pointer">
                  Open Compare Tool
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedComparisons.map((comp) => {
                const targetUrl = `/compare?ids=${comp.collegeIds.join(',')}`;
                return (
                  <Card
                    key={comp.id}
                    className="p-5 flex items-center justify-between gap-4 hover:border-blue-300 transition-colors bg-white rounded-2xl border border-slate-200"
                  >
                    <div className="flex flex-col gap-1">
                      <h3 className="font-bold text-base text-slate-900">{comp.name}</h3>
                      <span className="text-xs text-slate-500">
                        {comp.collegeIds.length} colleges • Saved on{' '}
                        {new Date(comp.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={targetUrl}>
                        <Button variant="primary" size="sm" className="font-bold text-xs cursor-pointer">
                          View Table →
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteComparison(comp.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                      >
                        Delete
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
