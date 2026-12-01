import { NextRequest } from 'next/server';
import { CALENDAR_ENTRIES } from '@/lib/studentToolData';
import { exportCalendar, filterCalendar } from '@/lib/calendar';
export const dynamic = 'force-dynamic';
export function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const entries = filterCalendar(CALENDAR_ENTRIES, { state: query.get('state') || '', stream: query.get('stream') || '', exam: query.get('exam') || '' });
  return new Response(exportCalendar(entries), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'attachment; filename="eduselect-admissions.ics"', 'Cache-Control': 'no-store' } });
}
