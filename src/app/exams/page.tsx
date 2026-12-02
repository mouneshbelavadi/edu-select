import Link from 'next/link';
import exams from '@/data/careers/exams.json';
export const metadata = { title: 'Exam directory | EduSelect', description: 'Browse exam records and check current official notices.', alternates: { canonical: '/exams' } };
export default function ExamsPage() {
  return <section className="mx-auto max-w-6xl px-4 py-10"><h1 className="text-3xl font-bold">Exam directory</h1><p className="my-5">Legacy exam records are not yet individually verified. Confirm current notices before applying.</p><ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{exams.items.map(e => <li key={e.id} className="border-t py-4"><Link className="inline-block py-3 text-blue-800 underline" href={`/exams/${e.id}`}>{e.name}</Link></li>)}</ul></section>;
}
