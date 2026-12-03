'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CALENDAR_ENTRIES } from '@/lib/studentToolData';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { filterCalendar } from '@/lib/calendar';
import { findStateSlug } from '@/lib/constants';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { ReportWrongData } from '@/components/features/ReportWrongData';
import { T } from '@/components/providers/LanguageProvider';
  import {
    useStudentProfile,
    getCalendarStreamForProfile,
    STAGE_LABELS,
  } from '@/lib/store/useStudentProfile';

  function CalendarPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { profile, onboardingProfile, hasSavedProfile, isLoaded } = useStudentProfile();

    const urlState = searchParams.get('state') || '';
    const urlStream = searchParams.get('stream') || '';
    const urlExam = searchParams.get('exam') || '';

    const [stateFilter, setStateFilter] = useState(urlState);
    const [streamFilter, setStreamFilter] = useState(urlStream);
    const [examFilter, setExamFilter] = useState(urlExam);
    const [appliedFromProfile, setAppliedFromProfile] = useState(false);
    const didAutoApplyRef = useRef(false);

    useEffect(() => {
      document.title = 'Admissions calendar | EduSelect';
    }, []);

    // Sync URL query params into state if URL changes externally
    useEffect(() => {
      setStateFilter(urlState);
      setStreamFilter(urlStream);
      setExamFilter(urlExam);
    }, [urlState, urlStream, urlExam]);

    const availableStreams = useMemo(
      () => Array.from(new Set(CALENDAR_ENTRIES.map((e) => e.stream))),
      []
    );
    const availableExams = useMemo(
      () => Array.from(new Set(CALENDAR_ENTRIES.map((e) => e.exam))),
      []
    );

    // Auto-apply saved student profile once if no explicit query filters were passed
    useEffect(() => {
      if (!isLoaded || didAutoApplyRef.current) return;
      didAutoApplyRef.current = true;
      if (urlState || urlStream || urlExam || !hasSavedProfile) return;

      const rawState = (onboardingProfile?.state || profile.state || '').trim();
      const matchedProfile = rawState
        ? STATE_PROFILES.find(
          (p) =>
            p.slug.toLowerCase() === findStateSlug(rawState) ||
            p.name.toLowerCase() === rawState.toLowerCase()
        )
        : undefined;

      const suggestedStream = getCalendarStreamForProfile(profile, onboardingProfile);
      const validStream = availableStreams.includes(suggestedStream) ? suggestedStream : '';

      if (matchedProfile || validStream) {
        if (matchedProfile) setStateFilter(matchedProfile.slug);
        if (validStream) setStreamFilter(validStream);
        setAppliedFromProfile(true);
      }
    }, [
      isLoaded,
      hasSavedProfile,
      urlState,
      urlStream,
      urlExam,
      onboardingProfile,
      profile,
      availableStreams,
    ]);

    const updateUrl = useCallback(
      (next: { state: string; stream: string; exam: string }) => {
        const params = new URLSearchParams();
        if (next.state) params.set('state', next.state);
        if (next.stream) params.set('stream', next.stream);
        if (next.exam) params.set('exam', next.exam);
        const qs = params.toString();
        router.replace(qs ? `/calendar?${qs}` : '/calendar', { scroll: false });
      },
      [router]
    );

    const handleFilterChange = (field: 'state' | 'stream' | 'exam', value: string) => {
      setAppliedFromProfile(false);
      const next = {
        state: field === 'state' ? value : stateFilter,
        stream: field === 'stream' ? value : streamFilter,
        exam: field === 'exam' ? value : examFilter,
      };
      setStateFilter(next.state);
      setStreamFilter(next.stream);
      setExamFilter(next.exam);
      updateUrl(next);
    };

    const handleReset = () => {
      setAppliedFromProfile(false);
      setStateFilter('');
      setStreamFilter('');
      setExamFilter('');
      router.replace('/calendar', { scroll: false });
    };

    const filters = { state: stateFilter, stream: streamFilter, exam: examFilter };
    const entries = filterCalendar(CALENDAR_ENTRIES, filters);

    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    const exportParams = new URLSearchParams();
    if (filters.state) exportParams.set('state', filters.state);
    if (filters.stream) exportParams.set('stream', filters.stream);
    if (filters.exam) exportParams.set('exam', filters.exam);
    const exportHref = exportParams.toString()
      ? `/calendar/export?${exportParams.toString()}`
      : '/calendar/export';

    const activeStateName =
      STATE_PROFILES.find((p) => p.slug === stateFilter)?.name || '';
    const hasAnyFilter = Boolean(stateFilter || streamFilter || examFilter);

    return (
      <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
        <section className="student-tools mx-auto max-w-6xl flex flex-col gap-6">
          <StudentToolsNav />

          <header className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  <T>{"Admissions calendar"}</T>
                </h1>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  <T>
                    {
                      "National events appear alongside your selected state. Calendar entries are reference days, not individual exam appointments. Confirm your session, deadline time, and any schedule updates on the official notice."
                    }
                  </T>
                </p>
              </div>

              <a
                className="inline-flex items-center gap-2 min-h-11 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs sm:text-sm font-semibold text-[#1D4ED8] hover:bg-blue-100 transition-colors shrink-0"
                href={exportHref}
              >
                <T>{"Export verified dates (.ics)"}</T>
              </a>
            </div>

            {appliedFromProfile && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700">
                <span>
                  Showing dates matched to your profile (
                  <strong className="text-slate-900">
                    {activeStateName || 'All India'}
                    {streamFilter ? ` · ${streamFilter}` : ''}
                    {onboardingProfile?.level ? ` · ${STAGE_LABELS[onboardingProfile.level] || onboardingProfile.level}` : ''}
                  </strong>
                  ).
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-bold text-blue-700 hover:underline cursor-pointer"
                  >
                    Show all states &amp; streams
                  </button>
                  <Link href="/onboarding" className="font-semibold text-slate-700 hover:underline">
                    Edit profile
                  </Link>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateUrl(filters);
              }}
              className="mt-6 pt-5 border-t border-slate-100 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div>
                <label
                  htmlFor="calendar-1"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  <T>{"State"}</T>
                </label>
                <select
                  id="calendar-1"
                  className="tool-input rounded-xl border-slate-300 text-sm"
                  name="state"
                  value={stateFilter}
                  onChange={(e) => handleFilterChange('state', e.target.value)}
                >
                  <option value="">All states (with national dates)</option>
                  {STATE_PROFILES.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="calendar-2"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  <T>{"Stream"}</T>
                </label>
                <select
                  id="calendar-2"
                  className="tool-input rounded-xl border-slate-300 text-sm"
                  name="stream"
                  value={streamFilter}
                  onChange={(e) => handleFilterChange('stream', e.target.value)}
                >
                  <option value="">All streams</option>
                  {availableStreams.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="calendar-3"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  <T>{"Exam / counselling"}</T>
                </label>
                <select
                  id="calendar-3"
                  className="tool-input rounded-xl border-slate-300 text-sm"
                  name="exam"
                  value={examFilter}
                  onChange={(e) => handleFilterChange('exam', e.target.value)}
                >
                  <option value="">All exams</option>
                  {availableExams.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="min-h-12 flex-1 rounded-xl bg-blue-700 px-4 font-semibold text-sm text-white hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  <T>{"Filter dates"}</T>
                </button>
                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="min-h-12 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          </header>

          {entries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center flex flex-col items-center gap-3 shadow-xs">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                <T>{"No matching entries. Dates not announced / not verified."}</T>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg">
                Try clearing your filters to view all national dates, or check your state’s official admissions guide and document checklist while dates are finalized.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {hasAnyFilter && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Show All Calendar Dates
                  </button>
                )}
                <Link
                  href={stateFilter ? `/states/${stateFilter}` : '/states'}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                >
                  {activeStateName ? `${activeStateName} Admissions Guide` : 'Browse State Guides'}
                </Link>
                <Link
                  href="/documents"
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold"
                >
                  Prepare Document Checklist
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-5 md:grid-cols-2">
              {entries.map((entry) => {
                const isVerified = entry.status === 'verified' && Boolean(entry.date);
                const isPast = Boolean(isVerified && (entry.end_date || entry.date || '') < today);
                const scopeLabel =
                  entry.state === 'national'
                    ? 'National'
                    : STATE_PROFILES.find((p) => p.slug === entry.state)?.name || entry.state;

                return (
                  <li
                    key={entry.id}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-600">
                          {scopeLabel} · <span className="capitalize">{entry.stream}</span> · {entry.exam}
                        </p>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isVerified
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                        >
                          {isVerified ? 'Verified Date' : 'Awaiting Notice'}
                        </span>
                      </div>

                      <h2 className="mt-2.5 text-lg font-bold text-slate-900">{entry.title}</h2>

                      <p className="mt-3 text-sm font-bold text-[#1E2A78] tabular-nums">
                        {isVerified ? (
                          <>
                            {entry.date}
                            {entry.end_date ? (
                              <>
                                {' '}
                                <T>{"to"}</T> {entry.end_date}
                              </>
                            ) : null}
                            {isPast ? (
                              <span className="text-slate-500 font-semibold">
                                {' '}
                                — <T>{"Past date"}</T>
                              </span>
                            ) : null}
                          </>
                        ) : (
                          <span className="text-amber-800 font-semibold">
                            <T>{"Dates not announced / not verified"}</T>
                          </span>
                        )}
                      </p>
                    </div>

                    <DataTrustBadge data={entry} />
                  </li>
                );
              })}
            </ul>
          )}

          {/* Next steps + correction reporting */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Next steps while tracking dates</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Get your certificates ready before application windows open, or review your state’s official portals.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/documents"
                  className="px-3.5 py-2 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold hover:bg-blue-100"
                >
                  Document Checklist →
                </Link>
                <Link
                  href={stateFilter ? `/states/${stateFilter}` : '/states'}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  {activeStateName ? `${activeStateName} Guide →` : 'State Guides →'}
                </Link>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-2">
              <ReportWrongData entityType="calendar" entityId={stateFilter || 'national-calendar'} />
            </div>
          </div>
        </section>
      </div>
    );
  }

  export default function CalendarPage() {
    return (
      <Suspense
        fallback={
          <div className="max-w-6xl mx-auto px-4 py-12 text-center text-sm text-slate-600">
            Loading admissions calendar...
          </div>
        }
      >
        <CalendarPageContent />
      </Suspense>
    );
  }
