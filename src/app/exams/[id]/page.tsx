import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import exams from '@/data/careers/exams.json';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
export const dynamicParams = false;
export function generateStaticParams() { return exams.items.map(e => ({ id: e.id })); }
export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const exam = exams.items.find(e => e.id === params.id);
  return { title: `${exam?.name || 'Exam'} | EduSelect`, description: 'Exam record and verification status. Confirm current requirements on official portals.', alternates: { canonical: `/exams/${params.id}` } };
}
export default function ExamPage({ params }: { params: { id: string } }) {
  const exam = exams.items.find(e => e.id === params.id); if (!exam) notFound();
  return <article className="mx-auto max-w-6xl px-4 py-10 space-y-6"><Link href="/exams" className="text-blue-800 underline">All exams</Link><h1 className="text-3xl font-bold">{exam.name}</h1><DataTrustBadge data={{}} /><p>This legacy record has not yet been individually verified. Current eligibility, dates, fees and application instructions are not asserted here.</p><div className="flex flex-wrap gap-6"><Link href="/calendar" className="py-3 text-blue-800 underline">Check verified calendar entries</Link><Link href="/states" className="py-3 text-blue-800 underline">Find official state portals</Link></div></article>;
}
