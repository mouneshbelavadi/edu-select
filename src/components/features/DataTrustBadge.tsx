import type { Provenance } from '@/types/provenance';

export function DataTrustBadge({ data }: { data: Partial<Provenance> }) {
  const source = data.source_url && /^https:\/\//.test(data.source_url) ? data.source_url : null;
  const verified = data.status === 'verified' && data.confidence === 'official' && source && data.data_year && data.last_verified_at;
  return (
    <aside aria-label="Data provenance" className="my-3 rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
      <p className="font-semibold">{verified ? 'Official source checked' : 'Unverified'}</p>
      {!verified && <p>Not yet verified, check the official site</p>}
      <dl className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
        <div><dt className="inline">Source: </dt><dd className="inline">{source ? <a className="underline break-all" href={source} target="_blank" rel="noopener noreferrer">View source</a> : 'Not recorded'}</dd></div>
        <div><dt className="inline">Year: </dt><dd className="inline">{data.data_year ?? 'Not recorded'}</dd></div>
        <div><dt className="inline">Last verified: </dt><dd className="inline">{data.last_verified_at ?? 'Not recorded'}</dd></div>
      </dl>
    </aside>
  );
}
