'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon, LinkIcon, ShieldCheckIcon } from '@/components/ui/Icons';
import { T, useLanguage } from '@/components/providers/LanguageProvider';

export interface ExamProvenanceMeta {
  status?: string;
  confidence?: string;
  source_url?: string | null;
  sourceName?: string | null;
  source_authority?: string | null;
  data_year?: number | null;
  last_verified_at?: string | null;
  verified_fields?: string[];
}

export interface ExamExplorerItem {
  id: string;
  name: string;
  conductingBody: string;
  type: string;
  forLevels: string[];
  purpose: string;
  eligibility: string;
  frequency: string;
  officialSite: string | null;
  note: string | null;
  provenance?: ExamProvenanceMeta;
}

export interface ExamExplorerMeta {
  compiledOn: string;
}

const EXAM_TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'entrance', label: 'Entrance' },
  { value: 'counselling', label: 'Counselling' },
  { value: 'professional', label: 'Professional' },
  { value: 'government-recruitment', label: 'Govt recruitment' },
  { value: 'eligibility-test', label: 'Eligibility test' },
] as const;

const TYPE_STYLES: Record<string, { label: string; className: string }> = {
  entrance: { label: 'Entrance', className: 'bg-blue-50 text-blue-800 border-blue-200' },
  counselling: { label: 'Counselling', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  professional: { label: 'Professional', className: 'bg-purple-50 text-purple-800 border-purple-200' },
  'government-recruitment': { label: 'Govt recruitment', className: 'bg-amber-50 text-amber-900 border-amber-200' },
  'eligibility-test': { label: 'Eligibility test', className: 'bg-slate-100 text-slate-800 border-slate-300' },
};

const LEVEL_OPTIONS = [
  { value: 'CLASS_10', label: 'Class 10' },
  { value: 'CLASS_12', label: 'Class 12' },
  { value: 'ITI', label: 'ITI' },
  { value: 'DIPLOMA', label: 'Diploma' },
  { value: 'UG_ENGG', label: 'UG Engineering' },
  { value: 'UG_OTHER', label: 'UG (General)' },
  { value: 'PG', label: 'Postgraduate' },
  { value: 'PROFESSIONAL', label: 'Graduate / Professional' },
] as const;

const LEVEL_LABELS: Record<string, string> = Object.fromEntries(
  LEVEL_OPTIONS.map((option) => [option.value, option.label]),
);

export function ExamsExplorerClient({
  items,
  meta,
}: {
  items: ExamExplorerItem[];
  meta: ExamExplorerMeta;
}) {
  const { locale, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((exam) => {
      if (selectedType !== 'all' && exam.type !== selectedType) return false;
      if (selectedLevel && !(exam.forLevels || []).includes(selectedLevel)) return false;
      if (q) {
        const matches =
          exam.name.toLowerCase().includes(q) ||
          exam.conductingBody.toLowerCase().includes(q) ||
          exam.purpose.toLowerCase().includes(q) ||
          exam.id.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [items, query, selectedType, selectedLevel]);

  const hasActiveFilters = query.trim() !== '' || selectedType !== 'all' || selectedLevel !== '';

  const resetFilters = () => {
    setQuery('');
    setSelectedType('all');
    setSelectedLevel('');
  };

  const countText = t('Showing {x} of {y} exams')
    .replace('{x}', String(filteredItems.length))
    .replace('{y}', String(items.length));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="grid gap-4 md:grid-cols-3 md:items-end">
          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="exam-search" className="block text-xs font-semibold text-slate-700">
              <T>{"Search exams"}</T>
            </label>
            <div className="relative">
              <input
                id="exam-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search by exam name, conducting body, purpose, or ID...')}
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t('Clear search')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exam-level-filter" className="block text-xs font-semibold text-slate-700">
              <T>{"Education level"}</T>
            </label>
            <select
              id="exam-level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="">{t('All levels')}</option>
              {LEVEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.label)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            <T>{"Exam type"}</T>
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('Exam type')}>
            {EXAM_TYPE_FILTERS.map((option) => {
              const active = selectedType === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedType(option.value)}
                  className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-blue-700 bg-blue-700 text-white shadow-2xs'
                      : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900'
                  }`}
                >
                  <T>{option.label}</T>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <p role="status" lang={locale} className="text-sm font-semibold text-slate-800 tabular-nums">
            {countText}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-slate-50 cursor-pointer"
              >
                <T>{"Reset filters"}</T>
              </button>
            )}
            <span className="text-xs text-slate-500 tabular-nums">
              <T>{"Last checked:"}</T> {meta.compiledOn}
            </span>
          </div>
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700">
            <T>{"No exams match your current search or filters."}</T>
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <T>{"Reset filters"}</T>
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((exam) => {
            const typeMeta = TYPE_STYLES[exam.type] || {
              label: exam.type,
              className: 'bg-slate-100 text-slate-800 border-slate-200',
            };
            const hasSafeOfficialSite =
              typeof exam.officialSite === 'string' && /^https?:\/\//.test(exam.officialSite);

            return (
              <li
                key={exam.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${typeMeta.className}`}
                      >
                        <T>{typeMeta.label}</T>
                      </span>
                      {exam.provenance?.status === 'verified' && exam.provenance?.confidence === 'official' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <ShieldCheckIcon className="h-3 w-3" aria-hidden="true" />
                          <T>{"Official portal"}</T>
                        </span>
                      )}
                    </div>
                    {exam.frequency && (
                      <span className="text-[11px] font-medium text-slate-500">
                        {exam.frequency}
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-slate-900 leading-snug">
                    <Link
                      href={`/exams/${exam.id}`}
                      className="text-blue-800 hover:text-blue-950 hover:underline"
                    >
                      {exam.name}
                    </Link>
                  </h2>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-slate-700">
                      <T>{"Conducting body:"}</T>
                    </span>{' '}
                    {exam.conductingBody}
                  </p>

                  {exam.forLevels && exam.forLevels.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {exam.forLevels.map((lvl) => (
                        <span
                          key={lvl}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          <T>{LEVEL_LABELS[lvl] || lvl}</T>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/exams/${exam.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                  >
                    <T>{"View exam details"}</T>
                    <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {hasSafeOfficialSite && (
                    <a
                      href={exam.officialSite!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-800 hover:underline"
                    >
                      <T>{"Official portal"}</T>
                      <LinkIcon className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
