import type { Metadata } from 'next';
import Link from 'next/link';
import { predictExam } from '@/lib/predictors/engine';
import { PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS } from '@/lib/predictors/pending';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { T } from '@/components/providers/LanguageProvider';

export const metadata: Metadata = { title: 'Exam predictors | EduSelect', description: 'KCET estimates and verification status for other state exam predictors.', alternates: { canonical: '/predictors' } };
export default function PredictorsPage() {
  const pending = predictExam(PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS, { category: '' });
  return <main className="mx-auto max-w-6xl px-4 py-12 space-y-8">
    <h1 className="text-3xl font-bold"><T>{"Exam predictors"}</T></h1>
    <p><T>{"Predictions are planning estimates. Check current eligibility, counselling rules and cutoffs on official portals before making decisions."}</T></p>
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-xl border p-6 space-y-4"><h2 className="text-xl font-semibold">KCET</h2><p><T>{"The existing model is available with Safe / Target / Reach bands. Its assumptions and legacy cutoff data remain unverified."}</T></p><Link className="inline-block py-3 font-semibold underline" href="/kcet-2026-predictor"><T>{"Open KCET estimates"}</T></Link></section>
      <section className="rounded-xl border p-6 space-y-4"><h2 className="text-xl font-semibold"><T>{"Other state exams"}</T></h2><p><T>{pending.message || 'Data coming. Not yet verified, check the official site.'}</T></p><DataTrustBadge data={PENDING_EXAM_CONFIG} /><Link className="inline-block py-3 font-semibold underline" href="/states"><T>{"Find your state’s source links"}</T></Link></section>
    </div>
  </main>;
}
