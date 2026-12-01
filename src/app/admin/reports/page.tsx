import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function ReportsPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== 'ADMIN') return <p>Admin access required. <Link href="/admin" className="underline">Sign in</Link></p>;
  try {
    const reports = await db.dataReport.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    return <section className="min-w-0"><h1 className="text-2xl font-bold">Data reports</h1><p className="my-4">Latest 100 reports. Suggestions require official verification before any data change.</p>
      {reports.length === 0 && <p>No reports yet.</p>}
      <ul className="space-y-4">{reports.map(report => <li key={report.id} className="rounded-lg border border-slate-300 bg-white p-4 break-words">
        <h2 className="font-semibold">{report.entityType}: {report.entityId}</h2>
        <p>{report.field} — {report.status}</p><p className="my-2 whitespace-pre-wrap">{report.suggestedValue}</p>
        <p className="text-sm">{report.contact || 'No contact supplied'} · {report.createdAt.toISOString()}</p><p className="text-sm">Report ID: {report.id}</p>
      </li>)}</ul></section>;
  } catch { return <p>Reports are unavailable. Check database connectivity and apply the reports migration.</p>; }
}
