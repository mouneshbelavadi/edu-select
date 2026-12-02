import { CALENDAR_ENTRIES } from '@/lib/studentToolData';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { filterCalendar } from '@/lib/calendar';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { T } from '@/components/providers/LanguageProvider';
export const metadata = { alternates: { canonical: '/calendar' }, title: 'Admissions calendar | EduSelect', description: 'Verified exam dates and transparent schedule gaps, with state and stream filters and calendar export.' };
export const dynamic = 'force-dynamic';
export default function CalendarPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const get = (key: string) => typeof searchParams[key] === 'string' ? searchParams[key] as string : '';
  const filters = { state: get('state'), stream: get('stream'), exam: get('exam') };
  const entries = filterCalendar(CALENDAR_ENTRIES, filters);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return <section className="student-tools mx-auto max-w-screen-2xl px-4 py-10 sm:px-8"><StudentToolsNav />
    <h1 className="text-3xl font-bold"><T>{"Admissions calendar"}</T></h1><p className="my-4 max-w-3xl text-slate-700"><T>{"National events appear alongside your selected state. Calendar entries are reference days, not individual exam appointments. Confirm session, deadline time and changes on the source notice."}</T></p>
    <form className="my-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div><label htmlFor="calendar-1"><T>{"State"}</T></label><select id="calendar-1" className="tool-input" name="state" defaultValue={filters.state}><option value="">All states</option>{STATE_PROFILES.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>
      <div><label htmlFor="calendar-2"><T>{"Stream"}</T></label><select id="calendar-2" className="tool-input" name="stream" defaultValue={filters.stream}><option value="">All streams</option>{Array.from(new Set(CALENDAR_ENTRIES.map(e => e.stream))).map(v => <option key={v}>{v}</option>)}</select></div>
      <div><label htmlFor="calendar-3"><T>{"Exam / counselling"}</T></label><select id="calendar-3" className="tool-input" name="exam" defaultValue={filters.exam}><option value="">All exams</option>{Array.from(new Set(CALENDAR_ENTRIES.map(e => e.exam))).map(v => <option key={v}>{v}</option>)}</select></div>
      <button className="min-h-12 rounded-lg bg-blue-700 px-4 font-semibold text-white hover:bg-blue-800 transition-colors"><T>{"Filter dates"}</T></button>
    </form>
    <a className="inline-flex items-center gap-2 min-h-11 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-[#1D4ED8] hover:bg-blue-100 transition-colors" href={`/calendar/export?${new URLSearchParams(filters)}`}><T>{"Export verified dates (.ics)"}</T></a>
    {entries.length === 0 && <p className="my-6"><T>{"No matching entries. Dates not announced / not verified."}</T></p>}
    <ul className="grid gap-x-8 md:grid-cols-2">{entries.map(entry => <li key={entry.id} className="min-w-0 border-t border-slate-300 py-6"><p className="text-sm text-slate-600">{entry.state === 'national' ? <T>{"National"}</T> : STATE_PROFILES.find(p => p.slug === entry.state)?.name} · <T>{entry.stream}</T></p><h2 className="mt-2 text-xl font-semibold">{entry.title}</h2>
      <p className="my-3 font-semibold tabular-nums">{entry.status === 'verified' && entry.date ? <>{entry.date}{entry.end_date ? <> <T>{"to"}</T> {entry.end_date}</> : null}{(entry.end_date || entry.date) < today ? <> — <T>{"Past date"}</T></> : null}</> : <T>{"Dates not announced / not verified"}</T>}</p><DataTrustBadge data={entry} />
    </li>)}</ul>
  </section>;
}
