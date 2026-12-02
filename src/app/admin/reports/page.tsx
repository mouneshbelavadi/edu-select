import { getServerSession } from 'next-auth';
import Link from 'next/link';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { Card } from '@/components/ui/Card';
import { AdminReportActions } from '@/components/features/AdminReportActions';

export const dynamic = 'force-dynamic';

const VALID_STATUSES = ['pending', 'reviewed', 'resolved', 'rejected'] as const;
type ReportStatus = (typeof VALID_STATUSES)[number];
type StatusFilter = 'all' | ReportStatus;

const STATUS_BADGE_STYLES: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300',
  reviewed: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  resolved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  rejected: 'bg-rose-100 text-rose-900 border-rose-300',
};

const FILTER_OPTIONS: Array<{ key: StatusFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'reviewed', label: 'Reviewed' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'rejected', label: 'Rejected' },
];

function normalizeStatusFilter(rawStatus?: string): StatusFilter {
  const lower = rawStatus?.trim().toLowerCase();
  if (lower && (VALID_STATUSES as readonly string[]).includes(lower)) {
    return lower as ReportStatus;
  }
  return 'all';
}

function getEntityHref(entityType: string, entityId: string): string | null {
  const cleanId = encodeURIComponent(entityId);
  switch (entityType) {
    case 'institution':
      return `/colleges/${cleanId}`;
    case 'state':
      return `/states/${cleanId}`;
    case 'cutoff':
      return '/kcet-2026-predictor';
    case 'scholarship':
      return '/scholarships';
    case 'calendar':
      return '/calendar';
    case 'privacy':
      return '/privacy';
    default:
      return null;
  }
}

function parseReportBody(rawSuggested: string) {
  const lines = rawSuggested.split(/\r?\n/);
  const moderationLines: string[] = [];
  const mainLines: string[] = [];
  let evidenceUrl: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[Moderation ')) {
      moderationLines.push(trimmed);
    } else if (/^Official evidence:\s*https?:\/\//i.test(trimmed)) {
      const url = trimmed.replace(/^Official evidence:\s*/i, '').trim();
      if (/^https?:\/\//i.test(url)) evidenceUrl = url;
    } else {
      mainLines.push(line);
    }
  }

  return {
    proposalText: mainLines.join('\n').trim() || rawSuggested,
    evidenceUrl,
    moderationLines,
  };
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: { status?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== 'ADMIN') {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <Card className="p-6 bg-white border-slate-200 shadow-lg rounded-2xl text-center flex flex-col gap-3">
          <h1 className="text-xl font-black text-slate-900">Administrator Access Required</h1>
          <p className="text-xs text-slate-600">
            Sign in with an administrator account to review and moderate user data reports.
          </p>
          <Link
            href="/admin"
            className="inline-flex items-center justify-center px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-colors"
          >
            Go to Admin Sign In →
          </Link>
        </Card>
      </div>
    );
  }

  const activeFilter = normalizeStatusFilter(searchParams?.status);

  try {
    const [groupedCounts, reports] = await Promise.all([
      db.dataReport.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
      db.dataReport.findMany({
        where: activeFilter === 'all' ? undefined : { status: activeFilter },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    const counts: Record<ReportStatus, number> = {
      pending: 0,
      reviewed: 0,
      resolved: 0,
      rejected: 0,
    };
    let totalCount = 0;

    for (const row of groupedCounts) {
      totalCount += row._count._all;
      if ((VALID_STATUSES as readonly string[]).includes(row.status)) {
        counts[row.status as ReportStatus] = row._count._all;
      }
    }

    const filterCounts: Record<StatusFilter, number> = {
      all: totalCount,
      ...counts,
    };

    return (
      <section className="max-w-6xl mx-auto min-w-0 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline mb-2"
            >
              ← Back to Admin Dashboard
            </Link>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Data Reports</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
                {totalCount} Total
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Latest {reports.length} matching reports (up to 100). Verify suggestions against official sources before editing records.
            </p>
          </div>
        </div>

        {/* Summary Count Pills / Filter Bar */}
        <nav aria-label="Filter reports by status" className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.key;
            const href =
              option.key === 'all'
                ? '/admin/reports'
                : `/admin/reports?status=${option.key}`;
            return (
              <Link
                key={option.key}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {filterCounts[option.key]}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Reports List */}
        {reports.length === 0 ? (
          <Card className="p-8 bg-white border-slate-200 rounded-2xl text-center">
            <p className="text-sm font-semibold text-slate-700">
              {activeFilter === 'all'
                ? 'No data reports submitted yet.'
                : `No ${activeFilter} reports found.`}
            </p>
          </Card>
        ) : (
          <ul className="space-y-4">
            {reports.map((report) => {
              const badgeClass =
                STATUS_BADGE_STYLES[report.status] ||
                'bg-slate-100 text-slate-800 border-slate-300';
              const targetHref = getEntityHref(report.entityType, report.entityId);
              const { proposalText, evidenceUrl, moderationLines } = parseReportBody(report.suggestedValue);
              return (
                <li key={report.id}>
                  <Card className="p-5 bg-white border-slate-200 rounded-2xl shadow-sm flex flex-col gap-4 break-words">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${badgeClass}`}
                          >
                            {report.status}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {report.entityType}
                          </span>
                          <h2 className="font-bold text-sm sm:text-base text-slate-900 break-all">
                            {report.entityId}
                          </h2>
                          {targetHref && (
                            <Link
                              href={targetHref}
                              className="text-xs font-semibold text-indigo-600 hover:underline"
                            >
                              Inspect entity →
                            </Link>
                          )}
                        </div>

                        <div className="text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">Field:</span>{' '}
                          <span className="font-mono bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                            {report.field}
                          </span>
                        </div>

                        <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-3 whitespace-pre-wrap break-words">
                          {proposalText}
                        </p>

                        {evidenceUrl && (
                          <div className="text-xs flex items-center gap-2">
                            <span className="font-semibold text-slate-700">Supporting Source:</span>
                            <a
                              href={evidenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-700 font-semibold underline break-all"
                            >
                              {evidenceUrl} ↗
                            </a>
                          </div>
                        )}

                        {moderationLines.length > 0 && (
                          <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-2.5 text-xs text-slate-700 space-y-1">
                            <div className="font-bold text-indigo-900">Moderation History</div>
                            {moderationLines.map((m, idx) => (
                              <div key={idx} className="font-mono text-[11px] text-slate-600 break-words">
                                {m}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>
                            <strong className="text-slate-700">Contact:</strong>{' '}
                            {report.contact || 'No contact supplied'}
                          </span>
                          <span>
                            <strong className="text-slate-700">Submitted:</strong>{' '}
                            {report.createdAt.toISOString()}
                          </span>
                          <span className="font-mono text-[11px]">
                            ID: {report.id}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <AdminReportActions id={report.id} currentStatus={report.status} />
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    );
  } catch {
    return (
      <div className="max-w-2xl mx-auto py-8">
        <Card className="p-6 bg-white border-red-200 rounded-2xl flex flex-col gap-3">
          <h1 className="text-lg font-bold text-slate-900">Reports Unavailable</h1>
          <p className="text-xs text-slate-600">
            Reports are currently unavailable. Check database connectivity and apply the reports migration.
          </p>
          <Link href="/admin" className="text-xs font-bold text-indigo-600 hover:underline">
            ← Back to Admin Dashboard
          </Link>
        </Card>
      </div>
    );
  }
}
