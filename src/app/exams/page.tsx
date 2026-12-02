import Link from 'next/link';
import exams from '@/data/careers/exams.json';
import { T } from '@/components/providers/LanguageProvider';
import { ExamsExplorerClient } from '@/components/features/ExamsExplorerClient';

export const metadata = {
  title: 'Exam directory | EduSelect',
  description: 'Browse entrance, counselling, professional, and recruitment exam records and check current official notices.',
  alternates: { canonical: '/exams' },
};

export default function ExamsPage() {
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
        className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-2"
      >
        <p className="font-semibold">
          <T>{"Stored reference exam records are not yet individually verified."}</T>{' '}
          (<T>{"Compiled:"}</T> {exams.meta.compiledOn})
        </p>
        <p>
          <T>{"Exam rules, eligibility, age limits, fees, and dates change every cycle. Always confirm current official notifications before applying."}</T>
        </p>
        <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
          <Link href="/calendar" className="text-amber-950 underline hover:text-amber-800">
            <T>{"Check verified calendar dates"}</T> →
          </Link>
          <Link href="/predictors" className="text-amber-950 underline hover:text-amber-800">
            <T>{"Explore exam predictors"}</T> →
          </Link>
          <Link href="/states" className="text-amber-950 underline hover:text-amber-800">
            <T>{"Find official state portals"}</T> →
          </Link>
        </div>
      </aside>

      <ExamsExplorerClient items={exams.items} meta={exams.meta} />
    </section>
  );
}
