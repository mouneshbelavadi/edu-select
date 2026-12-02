import { T } from '@/components/providers/LanguageProvider';
import Link from 'next/link';
import type { Metadata } from 'next';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { completeness } from '@/types/stateProfile';

export const metadata: Metadata = {
  title: 'Admissions guides for all states and UTs | EduSelect',
  description: 'Explore official sources, document guidance and verification gaps across all 28 states and 8 union territories.',
  alternates: { canonical: 'https://careers.vtuadda.com/states' },
};
export default function StatesPage({ searchParams }: { searchParams: { q?: string } }) {
  const query = (searchParams.q || '').trim().toLowerCase();
  const profiles = STATE_PROFILES.filter(p => p.name.toLowerCase().includes(query));
  return <section className="mx-auto max-w-screen-2xl px-4 py-10 sm:px-8">
    <h1 className="text-3xl font-bold"> <T>{"Find your state admissions guide"}</T> </h1>
    <p className="mt-4 max-w-3xl leading-relaxed text-slate-700">All 28 states and 8 union territories are included. Each guide shows what has been checked against an official source and what still needs verification. <Link href="/institutions" className="text-blue-800 underline">Browse all institutions by category</Link>.</p>
    <form className="my-8 flex max-w-xl flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1"><label htmlFor="state-search" className="mb-2 block font-medium"> <T>{"State or union territory"}</T> </label><input id="state-search" name="q" defaultValue={searchParams.q || ''} className="min-h-12 w-full rounded-lg border border-slate-500 px-3 text-base" /></div>
      <button className="min-h-12 rounded-lg bg-blue-700 px-6 text-white"> <T>{"Find state"}</T> </button>
    </form>
    {profiles.length === 0 && <p>No matching state. <Link href="/states" className="underline"> <T>{"Show all states"}</T> </Link></p>}
    <ul className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">{profiles.map(profile => <li key={profile.slug} className="min-w-0 border-t border-slate-300 py-6">
      <p className="text-sm text-slate-600">{profile.kind === 'state' ? 'State' : 'Union territory'}</p>
      <h2 className="mt-1 text-xl font-semibold"><Link className="inline-block py-2 text-blue-800 underline decoration-slate-300 underline-offset-4" href={`/states/${profile.slug}`}>{profile.name}</Link></h2>
      <p className="text-slate-700">{completeness(profile)}/18 sections verified</p>
      <p className="mt-2 text-sm text-slate-600"> <T>{"Check the guide before making admission decisions."}</T> </p>
    </li>)}</ul>
  </section>;
}
