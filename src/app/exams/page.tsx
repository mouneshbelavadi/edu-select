import Link from 'next/link';
import { ArrowRightIcon, ShieldCheckIcon } from '@/components/ui/Icons';
import exams from '@/data/careers/exams.json';
import { T } from '@/components/providers/LanguageProvider';
import { ExamsExplorerClient } from '@/components/features/ExamsExplorerClient';

export const metadata = {
  title: 'Exam directory | EduSelect',
  description: 'Browse entrance, counselling, professional, and recruitment exam records and check current official notices.',
  alternates: { canonical: '/exams' },
};

export default function ExamsPage() {
  const verifiedCount = exams.meta.verificationSummary?.verifiedOfficial ?? exams.items.filter(
    (e) => e.provenance?.status === 'verified' && e.provenance?.confidence === 'official'
  ).length;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">
          <T>{"Exam directory"}</T>
        </h1>
        <p className="text-sm text-slate-600">
          <T>{"Curated reference directory of entrance, counselling, professional, and government recruitment exams."}</T>{' '}
          ({exams.items.length} <T>{"exams"}</T>)
        </p>
      </div>

      <aside
        aria-label="Verification status notice"
        className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-slate-800 space-y-2"
      >
        <p className="flex items-center gap-2 font-semibold text-emerald-900">
          <ShieldCheckIcon className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>
            <T>{"Verified against official exam-authority portals"}</T>{' '}
            ({verifiedCount}/{exams.items.length} <T>{"official portals"}</T> ·{' '}
            <T>{"Last checked:"}</T> {exams.meta.compiledOn})
          </span>
        </p>
        <p className="text-slate-700">
          <T>{"Exam rules, eligibility, age limits, fees, and dates change every cycle. Always confirm current official notifications before applying."}</T>
        </p>
        <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
          <Link href="/calendar" className="inline-flex items-center gap-1 text-emerald-900 underline hover:text-emerald-700">
            <T>{"Check verified calendar dates"}</T>
            <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link href="/predictors" className="inline-flex items-center gap-1 text-emerald-900 underline hover:text-emerald-700">
            <T>{"Explore exam predictors"}</T>
            <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link href="/states" className="inline-flex items-center gap-1 text-emerald-900 underline hover:text-emerald-700">
            <T>{"Find official state portals"}</T>
            <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </aside>

      <ExamsExplorerClient items={exams.items} meta={exams.meta} />
    </section>
  );
}
