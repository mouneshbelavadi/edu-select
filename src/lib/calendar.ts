import type { CalendarEntry } from '@/types/stateProfile';
export interface CalendarFilters { state?: string; stream?: string; exam?: string }
export function filterCalendar(entries: CalendarEntry[], filters: CalendarFilters) {
  return entries.filter(e => (!filters.state || e.state === filters.state || e.state === 'national') && (!filters.stream || e.stream === filters.stream) && (!filters.exam || e.exam === filters.exam))
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.id.localeCompare(b.id));
}
const escapeICS = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r/g, '');
function foldLine(line: string) {
  const result: string[] = []; let current = ''; let bytes = 0;
  for (const char of line) { const size = new TextEncoder().encode(char).length; if (bytes + size > 75) { result.push(current); current = ' '; bytes = 1; } current += char; bytes += size; }
  return [...result, current].join('\r\n');
}
export function exportCalendar(entries: CalendarEntry[], generatedAt = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EduSelect//Admissions Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const entry of entries) {
    if (entry.status !== 'verified' || entry.confidence !== 'official' || !entry.date || !entry.source_url || !entry.last_verified_at || !entry.data_year) continue;
    const end = new Date(`${entry.end_date || entry.date}T00:00:00Z`); end.setUTCDate(end.getUTCDate() + 1);
    lines.push('BEGIN:VEVENT', `UID:${entry.id}@careers.vtuadda.com`, `DTSTAMP:${generatedAt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`, `DTSTART;VALUE=DATE:${entry.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replace(/-/g, '')}`, `SUMMARY:${escapeICS(entry.title)}`, `DESCRIPTION:${escapeICS(`Reference date only; confirm your individual schedule and any deadline time on the official source. Source: ${entry.source_url}. Verified: ${entry.last_verified_at}.`)}`, `URL:${escapeICS(entry.source_url)}`, 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR'].map(foldLine).join('\r\n') + '\r\n';
}
