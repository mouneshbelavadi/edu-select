import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AlertCircleIcon, ArrowRightIcon, LinkIcon, ShieldCheckIcon } from '@/components/ui/Icons';
import type { ProvenanceInput } from '@/types/provenance';
import exams from '@/data/careers/exams.json';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { T } from '@/components/providers/LanguageProvider';

export const dynamicParams = false;

const TYPE_STYLES: Record<string, { label: string; className: string }> = {
  entrance: { label: 'Entrance', className: 'bg-blue-50 text-blue-800 border-blue-200' },
  counselling: { label: 'Counselling', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  professional: { label: 'Professional', className: 'bg-purple-50 text-purple-800 border-purple-200' },
  'government-recruitment': { label: 'Govt recruitment', className: 'bg-amber-50 text-amber-900 border-amber-200' },
  'eligibility-test': { label: 'Eligibility test', className: 'bg-slate-100 text-slate-800 border-slate-300' },
};

const LEVEL_LABELS: Record<string, string> = {
  CLASS_10: 'Class 10',
  CLASS_12: 'Class 12',
  ITI: 'ITI',
  DIPLOMA: 'Diploma',
  UG_ENGG: 'UG Engineering',
  UG_OTHER: 'UG (General)',
  PG: 'Postgraduate',
  PROFESSIONAL: 'Graduate / Professional',
};

export function generateStaticParams() {
  return Array.from(new Set(exams.items.map((e) => e.id))).map((id) => ({ id }));
}

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const exam = exams.items.find((e) => e.id === params.id);
  return {
    title: `${exam?.name || 'Exam'} | EduSelect`,
    description: exam
      ? `${exam.name} (${exam.conductingBody}) curated exam record and verification status. Confirm current requirements on official portals.`
      : 'Exam record and verification status. Confirm current requirements on official portals.',
    alternates: { canonical: `/exams/${params.id}` },
  };
}

export default function ExamPage({ params }: { params: { id: string } }) {
  const exam = exams.items.find((e) => e.id === params.id);
  if (!exam) notFound();

  const typeMeta = TYPE_STYLES[exam.type] || {
    label: exam.type,
    className: 'bg-slate-100 text-slate-800 border-slate-200',
  };
  const hasSafeOfficialSite =
    typeof exam.officialSite === 'string' && exam.officialSite.startsWith('http');

  const isVerifiedOfficial =
    exam.provenance?.status === 'verified' && exam.provenance?.confidence === 'official';
  const isStale = exam.provenance?.status === 'stale';

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div>
        <Link href="/exams" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-800 underline hover:text-blue-950">
          <ArrowRightIcon className="h-4 w-4 rotate-180" aria-hidden="true" />
          <T>{"All exams"}</T>
        </Link>
      </div>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeMeta.className}`}
          >
            <T>{typeMeta.label}</T>
          </span>
          <span className="text-xs font-mono text-slate-500"><T>{"type:"}</T> {exam.type}</span>
        </div>
        <h1 className="text-3xl font-bold text-slate-900">{exam.name}</h1>
        <p className="text-sm text-slate-600"><T>{"Conducted by"}</T> {exam.conductingBody}</p>
      </header>

      <DataTrustBadge data={exam.provenance as ProvenanceInput} />

      {isVerifiedOfficial ? (
        <aside
          aria-label="Official portal verification notice"
          className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-800 space-y-1.5"
        >
          <p className="flex items-center gap-2 font-semibold text-emerald-900">
            <ShieldCheckIcon className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>
              <T>{"Verified against official exam-authority portals"}</T>{' '}
              (<T>{"Last checked:"}</T> {exam.provenance?.last_verified_at || exams.meta.compiledOn})
            </span>
          </p>
          <p className="text-slate-700">
            <T>{"Always confirm current-cycle eligibility, dates, age limits, fees, and application instructions directly on the official conducting body portal before applying."}</T>
          </p>
        </aside>
      ) : (
        <aside
          aria-label="Verification status disclaimer"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-1.5"
        >
          <p className="flex items-center gap-2 font-semibold">
            <AlertCircleIcon className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <span>
              <T>
                {isStale
                  ? 'Discontinued / earlier-cycle exam — confirm current alternatives'
                  : 'Multi-state summary entry — check your state official portal'}
              </T>
            </span>
          </p>
          <p>
            <T>{"Always confirm current eligibility, dates, age limits, fees, and application instructions directly on the official conducting body or state authority portal."}</T>{' '}
            (<T>{"Last checked:"}</T> {exams.meta.compiledOn})
          </p>
        </aside>
      )}

      <section
        aria-label="Curated exam metadata"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
          <T>{"Stored exam details (reference)"}</T>
        </h2>

        <dl className="grid gap-5 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Conducting body"}</T>
            </dt>
            <dd className="mt-1 font-medium text-slate-900">{exam.conductingBody}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Exam type"}</T>
            </dt>
            <dd className="mt-1">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeMeta.className}`}
              >
                <T>{typeMeta.label}</T>
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Frequency"}</T>
            </dt>
            <dd className="mt-1 font-medium text-slate-900">{exam.frequency}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Target levels"}</T>
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {exam.forLevels.map((lvl) => (
                <span
                  key={lvl}
                  className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                >
                  <T>{LEVEL_LABELS[lvl] || lvl}</T>
                </span>
              ))}
            </dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Purpose"}</T>
            </dt>
            <dd className="mt-1 text-slate-800 leading-relaxed">{exam.purpose}</dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Eligibility (curated reference — verify official notice)"}</T>
            </dt>
            <dd className="mt-1 text-slate-800 leading-relaxed">{exam.eligibility}</dd>
          </div>

          {exam.note && (
            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                <T>{"Additional curated note (unverified reference)"}</T>
              </dt>
              <dd className="mt-1 text-slate-700 leading-relaxed">{exam.note}</dd>
            </div>
          )}

          <div className="sm:col-span-2 pt-2 border-t border-slate-100">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <T>{"Official website"}</T>
            </dt>
            <dd className="mt-2 flex flex-wrap items-center gap-3">
              {hasSafeOfficialSite ? (
                <>
                  <a
                    href={exam.officialSite!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors"
                  >
                    <span><T>{"Visit Official Portal"}</T></span>
                    <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <span className="text-xs text-slate-500 break-all">{exam.officialSite}</span>
                </>
              ) : (
                <span className="text-slate-600">
                  <T>{"Not recorded in this reference entry. Check verified state portals or national testing agency notices."}</T>
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      <nav aria-label="Related exam resources" className="flex flex-wrap gap-3 pt-2">
        <Link
          href="/exams"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          <T>{"All exams"}</T>
        </Link>
        <Link
          href="/calendar"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          <T>{"Check verified calendar entries"}</T>
        </Link>
        <Link
          href="/predictors"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          <T>{"Exam predictors"}</T>
        </Link>
        <Link
          href="/states"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          <T>{"Find official state portals"}</T>
        </Link>
      </nav>
    </article>
  );
}
