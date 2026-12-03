'use client';

import { OfflineShortlist } from '@/components/features/OfflineShortlist';
import React, { useState, useEffect } from 'react';
import React, { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { OfflineShortlist } from '@/components/features/OfflineShortlist';
import { CollegeCard, CollegeCardData } from '@/components/features/CollegeCard';
import { useCompareStore } from '@/lib/store/useCompareStore';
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

const fetcher = (url: string) => fetch(url).then((res) => res.json());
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

interface StudentProfile {
  level: string;
  stream: string;
  subjects: string[];
  primaryGoal?: string;
  state?: string;
  completedAt?: string;
}

export default function SavedDashboardPage() {
  const { data: session } = useSession();
  const { selectedColleges, removeCollege, clearColleges } = useCompareStore();
  const { data: session, status: sessionStatus } = useSession();
  const isSignedIn = Boolean(session?.user);
  const userName = session?.user?.name ? session.user.name.split(' ')[0] : 'there';

  const { data: collegesData, mutate: mutateColleges, isLoading: loadingColleges } = useSWR(
    '/api/saved/colleges',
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

  const { data: comparisonsData, mutate: mutateComparisons, isLoading: loadingComparisons } = useSWR(
    '/api/saved/comparisons',
    fetcher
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

  const savedColleges: CollegeCardData[] = collegesData?.data || [];
  const savedComparisons: SavedComparison[] = comparisonsData?.data || [];
  const [offlineSnapshot, setOfflineSnapshot] = useState<OfflineShortlistSnapshot | null>(null);
  const [savedCareerCount, setSavedCareerCount] = useState<number>(0);
  const [savingId, setSavingId] = useState<string | null>(null);

  // Student Profile State from localStorage
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('student_profile');
      if (stored) {
        setProfile(JSON.parse(stored));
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
      const dismissed = localStorage.getItem('onboarding_dismissed');
      if (dismissed === 'true') {
        setIsBannerDismissed(true);
    };

    syncLocal();
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === OFFLINE_SHORTLIST_KEY || e.key === 'saved_careers') {
        syncLocal();
      }
    } catch {
      // ignore localStorage errors
    }
    };
    window.addEventListener(OFFLINE_SHORTLIST_EVENT, syncLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(OFFLINE_SHORTLIST_EVENT, syncLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const handleResetProfile = () => {
    setProfile(null);
  const handleRemoveCollege = async (collegeId: string) => {
    try {
      localStorage.removeItem('student_profile');
      localStorage.removeItem('eduselect_student_profile');
      localStorage.removeItem('onboarding_dismissed');
      toast.success('Profile preferences cleared');
    } catch {
      // ignore
    }
  };
      const res = await fetch('/api/saved/colleges', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId }),
      });

  const handleDismissBanner = () => {
    setIsBannerDismissed(true);
    try {
      localStorage.setItem('onboarding_dismissed', 'true');
      if (res.ok) {
        toast.success('Removed college from account list');
        mutateColleges();
      } else {
        toast.error('Failed to remove college');
      }
    } catch {
      // ignore
      toast.error('An error occurred');
    }
  };

  const handleRemoveCollege = async (collegeId: string) => {
  const handleSaveCompareToAccount = async (collegeId: string, name: string) => {
    if (!isSignedIn) return;
    setSavingId(collegeId);
    try {
      const res = await fetch('/api/saved/colleges', {
        method: 'DELETE',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeId }),
      });

      if (res.ok) {
        toast.success('Removed college from saved list');
        toast.success(`Saved ${name} to your account!`);
        mutateColleges();
      } else {
        toast.error('Failed to remove college');
        toast.error('Could not save college to account');
      }
    } catch {
      toast.error('An error occurred');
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

  // Compute profile labels
  const stageLabels: Record<string, string> = {
    CLASS_10: 'Class 10th (Matric / SSLC)',
    CLASS_12: 'Class 12th / 2nd PU',
    DIPLOMA: 'Polytechnic Diploma',
    ITI: 'ITI Trade Student',
    UG_ENGG: 'B.Tech / B.E.',
    UG_OTHER: 'Degree Graduate',
  const handleClearProfile = () => {
    resetProfile();
    toast.success('Saved student profile cleared from this browser.');
  };

  const streamLabels: Record<string, string> = {
    SCIENCE: 'Science (11th/PUC)',
    PCM: 'Science — PCM',
    PCB: 'Science — PCB',
    PCMB: 'Science — PCMB',
    COMMERCE: 'Commerce',
    COMMERCE_MATHS: 'Commerce + Maths',
    COMMERCE_NO_MATHS: 'Commerce',
    ARTS: 'Arts / Humanities',
    CSE: 'Computer Science',
    MECH: 'Mechanical',
    ECE: 'Electronics',
    CIVIL: 'Civil',
  };
  // Deduplicated colleges across DB-saved and local Compare tray
  const savedIdSet = useMemo(() => new Set(savedColleges.map((c) => c.id)), [savedColleges]);
  const compareIdSet = useMemo(() => new Set(selectedColleges.map((c) => c.id)), [selectedColleges]);

  const counsellorUrl = profile
    ? `/ai-counsellor?level=${profile.level}&stream=${encodeURIComponent(profile.stream)}${
        profile.subjects?.length ? `&subjects=${encodeURIComponent(profile.subjects.join(','))}` : ''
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

  const collegesUrl = activeState ? `/colleges?state=${encodeURIComponent(activeState)}` : '/colleges';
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

  const careersUrl = profile
    ? `/careers?level=${profile.level === 'CLASS_10' ? '10th' : profile.level === 'CLASS_12' ? '12th' : profile.level.toLowerCase()}`
    : '/careers';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-10">
      <OfflineShortlist colleges={savedColleges} ready={Boolean(session?.user && Array.isArray(collegesData?.data) && !loadingColleges)} />
      
      {/* 1. TOP HEADER & GREETING */}
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* 1. TOP HEADER */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, {userName}!
            {isSignedIn ? `Welcome back, ${userName}!` : 'My Plan & Shortlist'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your personal study planner, shortlisted institutions, saved comparisons, and quick links to tools.
          <p className="text-sm text-slate-600 mt-1">
            Your saved profile, shortlisted colleges, comparison tray, and next admissions steps—all in one place.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link href="/onboarding">
            <Button variant="outline" size="sm" className="gap-1.5 font-bold text-xs">
            <Button variant="outline" size="sm" className="gap-1.5 font-bold text-xs cursor-pointer">
              <SparklesIcon className="w-3.5 h-3.5 text-blue-600" />
              <span>{profile ? 'Edit Profile Details' : 'Personalize Profile'}</span>
              <span>{hasSavedProfile ? 'Edit Profile' : 'Personalize Profile'}</span>
            </Button>
          </Link>
          <Link href="/colleges">
            <Button variant="primary" size="sm" className="font-bold text-xs">
              + Discover Colleges
          <Link href={collegesUrl}>
            <Button variant="primary" size="sm" className="font-bold text-xs cursor-pointer">
              + Explore Colleges
            </Button>
          </Link>
        </div>
      </div>

      {/* 2. PERSONALIZATION HERO BANNER (If not completed or dismissed) */}
      {!profile && !isBannerDismissed && (
      {/* Guest Info Banner (never force login to explore/compare) */}
      {sessionStatus !== 'loading' && !isSignedIn && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="text-slate-900">No login required:</strong> Your profile, Compare tray, and offline device shortlist stay in this browser. Sign in only if you want to sync saved lists across devices.{' '}
            <Link href="/privacy" className="font-semibold text-blue-700 underline hover:text-blue-900">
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
              Personalize Your Academic & Career Journey
              Set Your Stage, Stream, and Home State
            </h2>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Tell us your stage (Class 10th, 12th, Diploma, or Degree) and home state to pre-fill college filters, state guides, scholarship rules, and career roadmaps.
              Takes under a minute. Your state guides, document checklist, exam calendar, and college recommendations will pre-fill automatically.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDismissBanner}
              onClick={dismissBanner}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/20 text-center cursor-pointer"
            >
              Later / Dismiss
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

      {/* 3. ACTIVE STUDENT PROFILE CARD (If profile was filled) */}
      {profile && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      {/* 3. ACTIVE STUDENT PROFILE CARD */}
      {profileLoaded && hasSavedProfile && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckIcon className="w-4 h-4 text-emerald-600" />
                <span>Your Customized Profile</span>
                <span>Active Student Profile</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold">
                {stageLabels[profile.level] || profile.level}
                {STAGE_LABELS[activeStageKey] || activeStageKey}
              </span>
              {profile.stream && (
              {activeStreamKey && (
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold border border-indigo-200">
                  {streamLabels[profile.stream] || profile.stream}
                  {STREAM_LABELS[activeStreamKey] || activeStreamKey}
                </span>
              )}
              {profile.state && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold border border-emerald-200">
                  {profile.state}
                </span>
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

            {profile.subjects && profile.subjects.length > 0 && (
            {onboardingProfile?.subjects && onboardingProfile.subjects.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-600">
                <span className="font-semibold text-slate-500">Liked Subjects:</span>
                {profile.subjects.map((subj) => (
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
              href={counsellorUrl}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-colors flex items-center gap-1.5"
              href={careersUrl}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-colors"
            >
              <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
              <span>Ask AI Counsellor</span>
              Matching Careers →
            </Link>
            <Link
              href={careersUrl}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-200 transition-colors"
              href={counsellorUrl}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-200 transition-colors flex items-center gap-1.5"
            >
              Matching Careers →
              <SparklesIcon className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Counsellor</span>
            </Link>
            <Link
              href="/onboarding"
              className="px-3 py-2 text-xs font-semibold text-blue-600 hover:underline"
              className="px-3 py-2 text-xs font-semibold text-blue-700 hover:underline"
            >
              Edit
            </Link>
            <button
              type="button"
              onClick={handleResetProfile}
              className="px-2.5 py-2 text-xs font-semibold text-slate-600 hover:text-red-700 hover:underline cursor-pointer"
              onClick={handleClearProfile}
              className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
            >
              Reset
              Clear Profile
            </button>
          </div>
        </div>
      )}

      {/* 3b. LOCAL COMPARISON SHORTLIST (Works without login) */}
      {selectedColleges.length > 0 && (
        <div className="bg-white border border-indigo-200 rounded-3xl p-5 sm:p-6 flex flex-col gap-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ScaleIcon className="w-5 h-5 text-indigo-600" />
              <h2 className="text-base font-black text-slate-900">
                Current Comparison Tray ({selectedColleges.length}/4)
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {selectedColleges.length >= 2 && (
                <Link
                  href={`/compare?ids=${encodeURIComponent(selectedColleges.map((c) => c.id).join(','))}`}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
                >
                  Compare Now →
                </Link>
              )}
              <button
                type="button"
                onClick={clearColleges}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Clear Tray
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {selectedColleges.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-800"
              >
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={() => removeCollege(c.id)}
                  className="text-slate-400 hover:text-red-600 font-bold cursor-pointer"
                  aria-label={`Remove ${c.name} from comparison tray`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* 4. EXPLORATION LAUNCHPADS (Never leave the user in a boring empty state) */}
      {/* 4. NEXT-STEP PLANNING LAUNCHPADS */}
      <section className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <CompassIcon className="w-5 h-5 text-blue-600" />
            <span>Interactive Guidance Tools</span>
            <span>Your Next Steps</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">Quick Launchpads</span>
          {savedCareerCount > 0 && (
            <Link
              href="/careers"
              className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full hover:bg-emerald-100"
            >
              {savedCareerCount} saved career {savedCareerCount === 1 ? 'path' : 'paths'} →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: AI Counsellor */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <Link
            href={counsellorUrl}
            className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
            href={collegesUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <SparklesIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                AI Powered
              </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <GraduationCapIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                AI Career Counsellor
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Colleges{activeState ? ` (${activeState})` : ''}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Grounded Q&amp;A across state portals, exams, scholarships, careers, and institution records.
              </p>
              <p className="text-xs text-slate-500 mt-1">Browse fees, branches, and official listings.</p>
            </div>
            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:underline">
              Launch Counsellor →
            </span>
            <span className="text-xs font-bold text-blue-600">Open Colleges →</span>
          </Link>

          {/* Card 2: Careers Catalogue */}
          <Link
            href={careersUrl}
            className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
            href={compareUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <BookOpenIcon className="w-5 h-5" />
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <ScaleIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                8 Journeys
              </span>
              {selectedColleges.length > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedColleges.length}/4 ready
                </span>
              )}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                Career Roadmaps
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Compare Colleges
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Step-by-step pathways across Class 10th, 12th, Diploma, ITI, and Engineering.
              </p>
              <p className="text-xs text-slate-500 mt-1">Compare up to 4 colleges side-by-side.</p>
            </div>
            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:underline">
              Explore Roadmaps →
            </span>
            <span className="text-xs font-bold text-blue-600">Open Compare →</span>
          </Link>

          {/* Card 3: Cutoff Predictor */}
          <Link
            href="/kcet-2026-predictor"
            className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
            href={predictorUrl}
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <CpuIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                KCET 2026
              </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <CpuIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                Cutoff Predictor
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Exam Predictors
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Historical KEA cutoff lookup across 242 Karnataka engineering colleges (reference estimates only).
              </p>
              <p className="text-xs text-slate-500 mt-1">Check rank &amp; cutoff bands for your state.</p>
            </div>
            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:underline">
              Check Cutoffs →
            </span>
            <span className="text-xs font-bold text-blue-600">Check Predictors →</span>
          </Link>

          {/* Card 4: Verified Colleges */}
          <Link
            href="/colleges"
            className="p-5 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
            href="/documents"
            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm transition-all flex flex-col justify-between gap-3 group"
          >
            <div className="flex items-start justify-between">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <GraduationCapIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                28 States
              </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <BookOpenIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                College Directory
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-blue-600">
                Document Checklist
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Compare NIRF standings, accepted exams, listed fees where available, and branches.
              </p>
              <p className="text-xs text-slate-500 mt-1">Prepare certificates and issuing offices early.</p>
            </div>
            <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:underline">
              Browse Directory →
            </span>
            <span className="text-xs font-bold text-blue-600">Prepare Documents →</span>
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
              <p className="text-xs text-slate-500 mt-1">Track verified exam &amp; counselling dates.</p>
            </div>
            <span className="text-xs font-bold text-blue-600">View Dates →</span>
          </Link>
        </div>
      </section>

      {/* 5. SECTION: SAVED COLLEGES */}
      {/* 5. UNIFIED SHORTLISTED COLLEGES (Account Saved + Compare Tray) */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <HeartIcon className="w-5 h-5 text-rose-500 fill-rose-500 shrink-0" />
            <span>Saved Colleges</span>
            <span>Your Shortlisted Colleges</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
              {savedColleges.length}
              {unifiedColleges.length}
            </span>
          </h2>
          <Link href="/colleges" className="text-xs font-bold text-blue-600 hover:underline">
            Browse All Colleges →
          </Link>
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

        {loadingColleges ? (
          <div className="p-8 text-center text-slate-400">Loading saved colleges...</div>
        ) : savedColleges.length === 0 ? (
        {(isSignedIn && loadingColleges) || (compareIds && loadingCompareDetails) ? (
          <div className="p-8 text-center text-slate-500 text-sm">Loading your shortlist...</div>
        ) : unifiedColleges.length === 0 ? (
          <Card className="p-8 sm:p-10 text-center flex flex-col items-center gap-4 bg-white border border-slate-200 rounded-3xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
              <HeartIcon className="w-6 h-6" />
            </div>
            <div className="max-w-md">
              <h3 className="font-bold text-base text-slate-900">No saved colleges yet</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Bookmark top colleges while exploring to build your personal comparison shortlist and compare cutoffs side-by-side.
              <h3 className="font-bold text-base text-slate-900">No colleges shortlisted yet</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Click &ldquo;+ Add to Compare&rdquo; on any college card while exploring—no account needed—or save colleges to your account to build your shortlist here.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-center pt-1">
              <Link href="/colleges">
                <Button variant="primary" size="sm" className="font-bold text-xs">
            <div className="flex items-center gap-2.5 flex-wrap justify-center pt-1">
              <Link href={collegesUrl}>
                <Button variant="primary" size="sm" className="font-bold text-xs cursor-pointer">
                  Explore Engineering Colleges
                </Button>
              </Link>
              <Link href="/careers">
                <Button variant="outline" size="sm" className="font-bold text-xs">
                  Explore Career Pathways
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
            {savedColleges.map((college) => (
              <div key={college.id} className="relative group">
                <CollegeCard college={college} />
                <button
                  onClick={() => handleRemoveCollege(college.id)}
                  className="absolute top-3 right-3 z-20 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow transition-transform group-hover:scale-105 cursor-pointer"
                  title="Remove from saved list"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
            {unifiedColleges.map((college) => {
              const isInAccount = savedIdSet.has(college.id);
              const isInCompare = compareIdSet.has(college.id);

      {/* 6. SECTION: SAVED COMPARISONS */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ScaleIcon className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Saved Comparisons</span>
            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {savedComparisons.length}
            </span>
          </h2>
          <Link href="/compare" className="text-xs font-bold text-blue-600 hover:underline">
            Launch Compare Tool →
          </Link>
        </div>

        {loadingComparisons ? (
          <div className="p-8 text-center text-slate-400">Loading saved comparisons...</div>
        ) : savedComparisons.length === 0 ? (
          <Card className="p-8 sm:p-10 text-center flex flex-col items-center gap-4 bg-white border border-slate-200 rounded-3xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ScaleIcon className="w-6 h-6" />
            </div>
            <div className="max-w-md">
              <h3 className="font-bold text-base text-slate-900">No saved comparisons</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Compare 2–4 colleges side-by-side on KCET cutoffs, annual tuition fees, and campus placement packages.
              </p>
            </div>
            <Link href="/compare">
              <Button variant="outline" size="sm" className="font-bold text-xs">
                Compare Colleges Side-by-Side
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedComparisons.map((comp) => {
              const compareUrl = `/compare?ids=${comp.collegeIds.join(',')}`;
              return (
                <Card
                  key={comp.id}
                  className="p-5 flex items-center justify-between gap-4 hover:border-blue-300 transition-colors bg-white rounded-2xl border border-slate-200"
                >
                  <div className="flex flex-col gap-1">
                    <h3 className="font-bold text-base text-slate-900">{comp.name}</h3>
                    <span className="text-xs text-slate-500">
                      Comparing {comp.collegeIds.length} Colleges • Saved on{' '}
                      {new Date(comp.createdAt).toLocaleDateString()}
                    </span>
                  </div>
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

                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={compareUrl}>
                      <Button variant="primary" size="sm" className="font-bold text-xs">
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
                </Card>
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
