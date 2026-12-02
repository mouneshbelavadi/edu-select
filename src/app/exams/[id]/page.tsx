import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import exams from '@/data/careers/exams.json';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';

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

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 space-y-6">
      <div>
        <Link href="/exams" className="text-sm font-medium text-blue-800 underline hover:text-blue-950">
          ← All exams
        </Link>
      </div>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeMeta.className}`}
          >
            {typeMeta.label}
          </span>
          <span className="text-xs font-mono text-slate-500">type: {exam.type}</span>
        </div>
        <h1 className="text-3xl font-bold text-slate-900">{exam.name}</h1>
        <p className="text-sm text-slate-600">Conducted by {exam.conductingBody}</p>
      </header>

      <DataTrustBadge data={{}} />

      <aside
        aria-label="Legacy verification disclaimer"
        className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-1.5"
      >
        <p className="font-semibold">Legacy curated record — check current official notifications</p>
        <p>
          This legacy record (compiled {exams.meta.compiledOn}) has not yet been individually verified for the current admissions cycle.
          Always confirm current eligibility, dates, age limits, fees, and application instructions directly on the official conducting body portal.
        </p>
      </aside>

      <section
        aria-label="Curated exam metadata"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5"
      >
        <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
          Stored exam details (reference)
        </h2>

        <dl className="grid gap-5 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Conducting body
            </dt>
            <dd className="mt-1 font-medium text-slate-900">{exam.conductingBody}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Exam type
            </dt>
            <dd className="mt-1">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${typeMeta.className}`}
              >
                {typeMeta.label}
              </span>
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Frequency
            </dt>
            <dd className="mt-1 font-medium text-slate-900">{exam.frequency}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Target levels
            </dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {exam.forLevels.map((lvl) => (
                <span
                  key={lvl}
                  className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                >
                  {LEVEL_LABELS[lvl] || lvl}
                </span>
              ))}
            </dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Purpose
            </dt>
            <dd className="mt-1 text-slate-800 leading-relaxed">{exam.purpose}</dd>
          </div>

          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Eligibility (curated reference — verify official notice)
            </dt>
            <dd className="mt-1 text-slate-800 leading-relaxed">{exam.eligibility}</dd>
          </div>

          {exam.note && (
            <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Additional curated note (unverified reference)
              </dt>
              <dd className="mt-1 text-slate-700 leading-relaxed">{exam.note}</dd>
            </div>
          )}

          <div className="sm:col-span-2 pt-2 border-t border-slate-100">
            <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Official website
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
                    <span>Visit Official Portal ↗</span>
                  </a>
                  <span className="text-xs text-slate-500 break-all">{exam.officialSite}</span>
                </>
              ) : (
                <span className="text-slate-600">
                  Not recorded in this legacy entry. Check verified state portals or national testing agency notices.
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
          All exams
        </Link>
        <Link
          href="/calendar"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          Check verified calendar entries
        </Link>
        <Link
          href="/predictors"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          Exam predictors
        </Link>
        <Link
          href="/states"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-blue-800 underline hover:bg-slate-50"
        >
          Find official state portals
        </Link>
      </nav>
    </article>
  );
}
