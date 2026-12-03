import Link from 'next/link';
import { T } from '@/components/providers/LanguageProvider';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { ShieldCheckIcon } from '@/components/ui/Icons';
import Checklist from './Checklist';

export const metadata = {
  alternates: { canonical: '/documents' },
  title: 'Admission document checklist | EduSelect',
  description:
    'Prepare a printable checklist using verified state, category, exam and course requirements.',
};

export default function DocumentsPage() {
  const stateProfiles = STATE_PROFILES.filter((p) => p.kind === 'state');

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <section className="student-tools print-checklist mx-auto max-w-6xl flex flex-col gap-6">
        <StudentToolsNav />

        <header className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1E2A78]">
            <ShieldCheckIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Document Readiness</span>
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            <T>{"Prepare your documents"}</T>
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 leading-relaxed">
            <T>
              {
                "Requirements vary by exam, category and eligibility clause. Keep your documents with you; this tool does not collect uploads or identity details."
                "Requirements vary by exam, category and eligibility clause. Keep your documents with you; this tool stays in your browser and never collects uploads or identity details."
              }
            </T>
            </T>{' '}
            <Link href="/privacy" className="font-semibold text-blue-700 underline hover:text-blue-900">
              Privacy &amp; device controls
            </Link>
            .
          </p>
        </header>

        <Checklist profiles={stateProfiles} />
      </section>
    </div>
  );
}
