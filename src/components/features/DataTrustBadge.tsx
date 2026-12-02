import type { ProvenanceFieldKey, ProvenanceInput } from '@/types/provenance';
import { getTrustTier } from '@/lib/provenance';

const TONE_STYLES = {
  emerald: {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  sky: {
    pill: 'bg-sky-50 text-sky-900 border-sky-200',
    dot: 'bg-sky-600',
  },
  amber: {
    pill: 'bg-amber-50 text-amber-900 border-amber-200',
    dot: 'bg-amber-600',
  },
  slate: {
    pill: 'bg-slate-100 text-slate-800 border-slate-200',
    dot: 'bg-slate-500',
  },
} as const;

const FIELD_LABELS: Record<string, string> = {
  fees: 'Fees',
  seats: 'Seats',
  cutoffs: 'Cutoffs',
  ownership: 'Ownership',
  courses: 'Courses',
  placements: 'Placements',
  rating: 'Rating',
  eligibility: 'Eligibility',
  deadline: 'Deadline',
};

export function DataTrustBadge({
  data,
  field,
  compact = false,
}: {
  data: ProvenanceInput;
  field?: ProvenanceFieldKey;
  compact?: boolean;
}) {
  const trust = getTrustTier(data, field);
  const style = TONE_STYLES[trust.tone];
  const fieldEntries = !field && !compact && data?.fieldEvidence
    ? Object.entries(data.fieldEvidence).filter(([, ev]) => Boolean(ev))
    : [];

  return (
    <aside
      aria-label="Data provenance"
      className="my-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-700"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${style.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
          {trust.label}
        </span>
        {trust.tier !== 'official_verified' && (
          <p className="text-xs text-slate-600">{trust.description}</p>
        )}
      </div>

      {!compact && (
        <dl className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <dt className="font-medium text-slate-500">Source:</dt>
            <dd className="inline-flex items-center gap-1.5 flex-wrap">
              {trust.sourceName && (
                <span className="font-semibold text-slate-800">{trust.sourceName}</span>
              )}
              {trust.sourceUrl ? (
                <a
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white border border-slate-300 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 hover:border-blue-300 no-underline transition-colors"
                  href={trust.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View source
                </a>
              ) : (
                !trust.sourceName && 'Not recorded'
              )}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-slate-500">Year: </dt>
            <dd className="inline font-semibold text-slate-800">
              {trust.dataYear ?? 'Not recorded'}
            </dd>
          </div>
          <div>
            <dt className="inline font-medium text-slate-500">Last verified: </dt>
            <dd className="inline font-semibold text-slate-800">
              {trust.lastVerifiedAt ?? 'Not recorded'}
            </dd>
          </div>
        </dl>
      )}

      {fieldEntries.length > 0 && (
        <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="font-medium text-slate-500 mr-0.5">Field check:</span>
          {fieldEntries.map(([key]) => {
            const fTrust = getTrustTier(data, key);
            const fStyle = TONE_STYLES[fTrust.tone];
            const label = FIELD_LABELS[key] || key;
            return (
              <span
                key={key}
                title={fTrust.note || fTrust.description}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${fStyle.pill}`}
              >
                <span>{label}:</span>
                <span>{fTrust.tier === 'official_verified' ? 'Verified' : fTrust.label}</span>
              </span>
            );
          })}
        </div>
      )}
    </aside>
  );
}
