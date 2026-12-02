import Link from 'next/link';
import exams from '@/data/careers/exams.json';

export const metadata = {
  title: 'Exam directory | EduSelect',
  description: 'Browse entrance, counselling, professional, and recruitment exam records and check current official notices.',
  alternates: { canonical: '/exams' },
};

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

export default function ExamsPage() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Exam directory</h1>
        <p className="text-sm text-slate-600">
          Curated reference directory of {exams.items.length} entrance, counselling, professional, and government recruitment exams.
        </p>
      </div>

      <aside
        aria-label="Verification status notice"
        className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-2"
      >
        <p className="font-semibold">
          Legacy exam records (compiled {exams.meta.compiledOn}) are not yet individually verified.
        </p>
        <p>
          Exam rules, eligibility, age limits, fees, and dates change every cycle. Always confirm current official notifications before applying.
        </p>
        <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold">
          <Link href="/calendar" className="text-amber-950 underline hover:text-amber-800">
            Check verified calendar dates →
          </Link>
          <Link href="/predictors" className="text-amber-950 underline hover:text-amber-800">
            Explore exam predictors →
          </Link>
          <Link href="/states" className="text-amber-950 underline hover:text-amber-800">
            Find official state portals →
          </Link>
        </div>
      </aside>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {exams.items.map((exam, idx) => {
          const typeMeta = TYPE_STYLES[exam.type] || {
            label: exam.type,
            className: 'bg-slate-100 text-slate-800 border-slate-200',
          };

          return (
            <li
              key={`${exam.id}-${idx}`}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${typeMeta.className}`}
                  >
                    {typeMeta.label}
                  </span>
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
                  <span className="font-semibold text-slate-700">Conducting body:</span>{' '}
                  {exam.conductingBody}
                </p>

                {exam.forLevels && exam.forLevels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {exam.forLevels.map((lvl) => (
                      <span
                        key={lvl}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {LEVEL_LABELS[lvl] || lvl}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/exams/${exam.id}`}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                >
                  View exam details →
                </Link>
                {typeof exam.officialSite === 'string' && exam.officialSite.startsWith('http') && (
                  <span className="text-[11px] text-slate-500">Official link available</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
