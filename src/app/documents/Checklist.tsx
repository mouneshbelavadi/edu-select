'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { T, useLanguage } from '@/components/providers/LanguageProvider';
import { findStateSlug } from '@/lib/constants';
import type { StateProfile } from '@/types/stateProfile';
import { matchDocuments } from '@/lib/documentChecklist';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { PrinterIcon } from '@/components/ui/Icons';

export default function Checklist({ profiles }: { profiles: StateProfile[] }) {
  const { t } = useLanguage();
  const stateProfiles = useMemo(
    () => profiles.filter((p) => p.kind === 'state'),
    [profiles]
  );
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const [exam, setExam] = useState('');
  const [course, setCourse] = useState('');
  const didApplyProfileRef = useRef(false);

  useEffect(() => {
    if (didApplyProfileRef.current) return;
    didApplyProfileRef.current = true;
    try {
      let rawState = '';
      const stored = localStorage.getItem('student_profile');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed?.state === 'string') rawState = parsed.state.trim();
      }
      if (!rawState) {
        const journeyStored = localStorage.getItem('eduselect_student_profile');
        if (journeyStored) {
          const parsedJ = JSON.parse(journeyStored);
          if (typeof parsedJ?.state === 'string') rawState = parsedJ.state.trim();
        }
      }
      if (!rawState) return;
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
      }
    } catch {
      // Ignore malformed localStorage or access errors
    }
  }, [stateProfiles]);

  const profile = stateProfiles.find((p) => p.slug === state);
  const ready = Boolean(profile && category && exam.trim() && course);
  const documents =
    profile && ready ? matchDocuments(profile.documents, { category, exam: exam.trim(), course }) : [];
  const pendingDocuments = profile?.documents.filter((d) => d.status !== 'verified') || [];

  return (
    <div className="flex flex-col gap-6">
      {/* Input Controls Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs print:hidden">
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

      {/* Checklist Results & Verification Gaps */}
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
              <T>{"Print checklist and verification gaps"}</T>
            </button>
          )}
        </div>

        {!ready ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              <T>{"Choose your state, category, exam and course to generate a checklist."}</T>
            </p>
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
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
                <T>
                  {
                    "No verified requirements match these selections yet. Not yet verified, check the official site."
                  }
                </T>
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
                  State Documents Section Provenance
                </h3>
                <DataTrustBadge data={profile.sections.documents} />
              </div>
            )}

            {pendingDocuments.length > 0 && (
              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-base font-bold text-[#0F172A]">
                  Verification Gaps ({pendingDocuments.length})
                </h3>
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

            <div className="pt-2 print:hidden">
              <button
                type="button"
                className="inline-flex items-center gap-2 min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-5 py-2.5 text-sm font-semibold text-white transition-colors shadow-xs cursor-pointer"
                onClick={() => window.print()}
              >
                <PrinterIcon className="w-4 h-4" />
                <T>{"Print checklist and verification gaps"}</T>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
