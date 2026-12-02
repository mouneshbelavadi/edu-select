/** Drop likely personal/contact data rather than logging it. Never log headers or user identifiers. */
export function safeEmptyQuery(query: string): string | null {
  if (query.length > 80 || /@|https?:|www\.|\d{5}|password|aadhaar|phone|email|my name|address/i.test(query)) return null;
  const cleaned = query.normalize('NFKC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim().toLowerCase();
  return cleaned.length >= 3 ? cleaned : null;
}
let count = 0;
let hour = 0;
export function trackEmptySearch(query: string, domain: string) {
  const safe = safeEmptyQuery(query); if (!safe) return;
  const now = Math.floor(Date.now() / 3600000); if (hour !== now) { hour = now; count = 0; }
  if (count++ >= 200) return;
  console.info(JSON.stringify({ event: 'empty-search', query: safe, domain }));
}
