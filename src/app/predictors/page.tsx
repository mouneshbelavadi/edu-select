import type { Metadata } from 'next';
import Link from 'next/link';
import { predictExam } from '@/lib/predictors/engine';
import { PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS } from '@/lib/predictors/pending';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';

export const metadata: Metadata = { title: 'Exam predictors | EduSelect', description: 'KCET estimates and verification status for other state exam predictors.', alternates: { canonical: '/predictors' } };
export default function PredictorsPage() {
  const pending = predictExam(PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS, { category: '' });
  return <main className="mx-auto max-w-6xl px-4 py-12 space-y-8">
    <h1 className="text-3xl font-bold">Exam predictors</h1>
    <p>Predictions are planning estimates. Check current eligibility, counselling rules and cutoffs on official portals before making decisions.</p>
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-xl border p-6 space-y-4"><h2 className="text-xl font-semibold">KCET</h2><p>The existing model is available with Safe / Target / Reach bands. Its assumptions and legacy cutoff data remain unverified.</p><Link className="inline-block py-3 font-semibold underline" href="/kcet-2026-predictor">Open KCET estimates</Link></section>
      <section className="rounded-xl border p-6 space-y-4"><h2 className="text-xl font-semibold">Other state exams</h2><p>{pending.message}</p><DataTrustBadge data={PENDING_EXAM_CONFIG} /><Link className="inline-block py-3 font-semibold underline" href="/states">Find your state’s source links</Link></section>
    </div>
  </main>;
}
