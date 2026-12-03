'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { T, useLanguage } from '@/components/providers/LanguageProvider';
import { findStateSlug } from '@/lib/constants';
import type { StateProfile } from '@/types/stateProfile';
import { matchDocuments } from '@/lib/documentChecklist';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { PrinterIcon } from '@/components/ui/Icons';
import { useStudentProfile } from '@/lib/store/useStudentProfile';

const QUICK_EXAMS = ['KCET', 'COMEDK', 'JEE Main', 'NEET-UG', 'CUET', 'DCET'];

function inferCourseFromProfile(level: string, stream?: string): string {
  const s = (stream || '').toUpperCase();
  if (level === '10th') {
    return s === 'DIPLOMA' ? 'diploma' : 'puc';
  }
  if (level === 'diploma') return 'diploma';
  if (level === 'btech') return 'engineering';
  if (level === 'degree' || level === 'pg') return 'degree';
  if (level === '12th') {
    if (s === 'PCB') return 'medical';
    if (s === 'PCM' || s === 'PCMC' || s === 'PCMB') return 'engineering';
    if (s === 'COMMERCE' || s === 'ARTS') return 'degree';
  }
  if (level === 'professional') {
    if (s === 'MBBS' || s === 'PHARMACY') return 'medical';
  }
  return '';
}

export default function Checklist({ profiles }: { profiles: StateProfile[] }) {
  const { t } = useLanguage();
  const { profile: studentProfile, onboardingProfile, hasSavedProfile, isLoaded } = useStudentProfile();

  const stateProfiles = useMemo(
    () => profiles.filter((p) => p.kind === 'state'),
    [profiles]
  );

  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const [exam, setExam] = useState('');
  const [course, setCourse] = useState('');
  const [prefilledFromProfile, setPrefilledFromProfile] = useState(false);
  const didApplyProfileRef = useRef(false);

  useEffect(() => {
    if (!isLoaded || didApplyProfileRef.current) return;
    didApplyProfileRef.current = true;

    let urlState = '';
    let urlCourse = '';
    try {
      const qs = new URLSearchParams(window.location.search);
      urlState = (qs.get('state') || '').trim();
      urlCourse = (qs.get('course') || '').trim();
    } catch {
      // Ignore URL read issues
    }

    const rawState = urlState || (hasSavedProfile ? onboardingProfile?.state || studentProfile.state || '' : '');
    if (rawState) {
      const rawLower = rawState.toLowerCase();
      const rawSlug = findStateSlug(rawState);
      const matched = stateProfiles.find(
        (p) =>
          p.slug.toLowerCase() === rawSlug ||
          p.slug.toLowerCase() === rawLower ||
          p.name.toLowerCase() === rawLower
      );
      if (matched) {
        setState((prev) => (prev === '' ? matched.slug : prev));
        if (!urlState && hasSavedProfile) setPrefilledFromProfile(true);
      }
    }

  const suggestedCourse =
    urlCourse || (hasSavedProfile ? inferCourseFromProfile(studentProfile.level, onboardingProfile?.stream || studentProfile.stream) : '');
  if (suggestedCourse) {
    setCourse((prev) => (prev === '' ? suggestedCourse : prev));
    if (!urlCourse && hasSavedProfile) setPrefilledFromProfile(true);
  }
}, [isLoaded, hasSavedProfile, onboardingProfile, studentProfile, stateProfiles]);

const profile = stateProfiles.find((p) => p.slug === state);
const ready = Boolean(profile && category && exam.trim() && course);
const documents =
  profile && ready ? matchDocuments(profile.documents, { category, exam: exam.trim(), course }) : [];
const pendingDocuments = profile?.documents.filter((d) => d.status !== 'verified') || [];

const handleReset = () => {
  setState('');
  setCategory('');
  setExam('');
  setCourse('');
  setPrefilledFromProfile(false);
};

return (
  <div className="flex flex-col gap-6">
    {/* Input Controls Card */}
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs print:hidden">
      {prefilledFromProfile && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-slate-700">
          <span>
            Pre-filled state and course type from your saved profile. Choose your category and exam to generate the list.
          </span>
          <div className="flex items-center gap-3">
            <Link href="/onboarding" className="font-bold text-blue-700 hover:underline">
              Edit profile
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="doc-1"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            <T>{"State"}</T>
          </label>
          <select
            id="doc-1"
            className="tool-input mt-2 rounded-xl border-slate-300 text-sm"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="">{t('Choose state')}</option>
            {stateProfiles.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="doc-2"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            <T>{"Category"}</T>
          </label>
          <select
            id="doc-2"
            className="tool-input mt-2 rounded-xl border-slate-300 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{t('Choose category')}</option>
            {['General', 'EWS', 'OBC', 'SC', 'ST', '1', '2A', '2B', '3A', '3B', 'Other'].map(
              (v) => (
                <option key={v} value={v}>
                  {t(v)}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="doc-3"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            <T>{"Exam / counselling name"}</T>
          </label>
          <input
            id="doc-3"
            className="tool-input mt-2 rounded-xl border-slate-300 text-sm"
            value={exam}
            onChange={(e) => setExam(e.target.value)}
            placeholder="Example: KCET"
            maxLength={100}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_EXAMS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExam(ex)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${exam.trim().toLowerCase() === ex.toLowerCase()
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="doc-4"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            <T>{"Course type"}</T>
          </label>
          <select
            id="doc-4"
            className="tool-input mt-2 rounded-xl border-slate-300 text-sm"
            value={course}
            onChange={(e) => setCourse(e.target.value)}
          >
            <option value="">{t('Choose course')}</option>
            {['engineering', 'medical', 'degree', 'diploma', 'puc'].map((v) => (
              <option key={v} value={v}>
                {t(v)}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>

    {/* Checklist Results & Remaining Gaps */}
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">
            <T>{"Your document checklist"}</T>
          </h2>
          {ready && (
            <p className="mt-1 text-xs font-semibold text-[#1E2A78]">
              {profile?.name} · {category} · {exam} · {course}
            </p>
          )}
        </div>

        {ready && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors shadow-xs print:hidden cursor-pointer"
          >
            <PrinterIcon className="w-4 h-4" />
            <T>{"Print checklist and remaining items"}</T>
          </button>
        )}
      </div>

      {!ready ? (
          <div className="py-10 text-center flex flex-col items-center gap-3">
            <p className="text-sm font-medium text-slate-600">
              <T>{"Choose your state, category, exam and course to generate a checklist."}</T>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 print:hidden">
              <Link
                href={state ? `/states/${state}` : '/states'}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 text-xs font-semibold text-slate-700 hover:text-blue-700"
              >
                {profile ? `${profile.name} Admissions Guide →` : 'View State Admissions Guides →'}
              </Link>
              <Link
                href={state ? `/calendar?state=${state}` : '/calendar'}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 text-xs font-semibold text-slate-700 hover:text-blue-700"
              >
                Check Exam Dates →
              </Link>
            </div>
          </div>
          ) : (
          <div className="mt-5 flex flex-col gap-5">
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 leading-relaxed">
              <T>
                {
                  "This checklist is incomplete until all requirements are verified. An empty list does not mean no documents are required. Confirm the current admission notice and your eligibility clause before applying."
                }
              </T>
            </p>

            {documents.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700 flex flex-col gap-3">
                  <p>
                    <T>
                      {
                        "No verified requirements match these selections yet. Not yet verified, check the official site."
                      }
                    </T>
                  </p>
                  <div className="flex flex-wrap gap-2 print:hidden">
                    <Link
                      href={`/states/${profile?.slug || ''}`}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Open {profile?.name} Official Links →
                    </Link>
                    <Link
                      href="/calendar"
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      View Admissions Calendar →
                    </Link>
                  </div>
                </div>
                ) : (
                <ul className="space-y-4">
                  {documents.map((document) => (
                    <li
                      key={`${state}-${category}-${exam}-${course}-${document.id}`}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5"
                    >
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                        />
                        <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0F172A]">
                          <span>{document.name}</span>
                          {document.get_early === true && (
                            <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
                              {t('Get this early')}
                            </span>
                          )}
                        </span>
                      </label>
                      <p className="mt-2 text-xs sm:text-sm text-slate-600">
                        <span className="font-semibold text-slate-800">
                          <T>{"Issuing office:"}</T>
                        </span>{' '}
                        {document.issuing_office}
                      </p>
                      <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {document.requirement}
                      </p>
                      <DataTrustBadge data={document} />
                    </li>
                  ))}
                </ul>
            )}

                {profile && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Official source for this state’s document list
                    </h3>
                    <DataTrustBadge data={profile.sections.documents} />
                  </div>
                )}

                {pendingDocuments.length > 0 && (
                  <div className="border-t border-slate-200 pt-5">
                    <h3 className="text-base font-bold text-[#0F172A]">
                      Items Still Being Checked ({pendingDocuments.length})
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Confirm whether these apply to your exam and category on the official notice before counselling starts.
                    </p>
                    <div className="mt-3 grid gap-4 md:grid-cols-2">
                      {pendingDocuments.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                        >
                          <h4 className="text-sm font-semibold text-[#0F172A]">
                            {d.name} <T>{": applicability and issuing office not yet verified"}</T>
                          </h4>
                          <DataTrustBadge data={d} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                  <div className="pt-2 print:hidden flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-5 py-2.5 text-sm font-semibold text-white transition-colors shadow-xs cursor-pointer"
                      onClick={() => window.print()}
                    >
                      <PrinterIcon className="w-4 h-4" />
                      <T>{"Print checklist and remaining items"}</T>
                    </button>
                    <Link
                      href="/saved"
                      className="inline-flex items-center min-h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700"
                    >
                      Back to My Plan →
                    </Link>
                  </div>
                </div>
        )}
              </section>
    </div>
          );
}
