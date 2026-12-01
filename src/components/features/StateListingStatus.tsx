import Link from 'next/link';
import { DataTrustBadge } from './DataTrustBadge';
import type { BaseInstitutionRecord } from '@/types/institution';

export function StateListingStatus({ state, title, loading, error, colleges }: { state: string; title: string; loading: boolean; error: boolean; colleges: BaseInstitutionRecord[] }) {
  return <section className="mx-auto max-w-6xl px-4 py-10">
    <Link href="/states" className="inline-block py-3 text-blue-800 underline">State guides</Link>
    <h1 className="text-3xl font-bold">{title} in {state}</h1>
    <p className="my-4" role="status">{error ? 'The directory could not be loaded. Please try again.' : loading ? 'Loading institutions…' : colleges.length === 0 ? 'No institutions are listed for this state yet. This does not mean none exist. Check the official state portal.' : 'Available institutions in this state'}</p>
    <ul>{colleges.map(college => <li key={college.id} className="border-t border-slate-300 py-5"><h2 className="text-xl font-semibold">{college.name}</h2><p>{college.city}, {college.state}</p><DataTrustBadge data={college} /></li>)}</ul>
  </section>;
}
