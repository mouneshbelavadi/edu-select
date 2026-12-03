export const OFFLINE_SHORTLIST_KEY = 'eduselect-offline-shortlist';
export const OFFLINE_SHORTLIST_EVENT = 'eduselect-offline-shortlist-updated';

export interface OfflineCollege {
  name: string;
  slug: string;
  city: string;
}

export interface OfflineShortlistSnapshot {
  version: 1;
  savedAt: string;
  colleges: OfflineCollege[];
}

/** Explicit allowlist: no user identifiers, session tokens, fees or personal profile. */
export function offlineSnapshot(colleges: readonly { name: string; slug: string; city: string }[]): OfflineShortlistSnapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    colleges: colleges
      .slice(0, 100)
      .filter((c) => typeof c.name === 'string' && typeof c.slug === 'string' && /^[a-z0-9-]+$/i.test(c.slug))
      .map((c) => ({
        name: c.name.slice(0, 200),
        slug: c.slug.slice(0, 200),
        city: typeof c.city === 'string' ? c.city.slice(0, 100) : '',
      })),
  };
}

export function readOfflineShortlist(): OfflineShortlistSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(OFFLINE_SHORTLIST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.colleges)) return null;
    const validColleges: OfflineCollege[] = parsed.colleges
      .slice(0, 100)
      .filter(
        (c: unknown): c is OfflineCollege =>
          typeof c === 'object' &&
          c !== null &&
          typeof (c as OfflineCollege).name === 'string' &&
          typeof (c as OfflineCollege).slug === 'string' &&
          /^[a-z0-9-]+$/i.test((c as OfflineCollege).slug)
      )
      .map((c: OfflineCollege) => ({
        name: c.name.slice(0, 200),
        slug: c.slug.slice(0, 200),
        city: typeof c.city === 'string' ? c.city.slice(0, 100) : '',
      }));
    return {
      version: 1,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : '',
      colleges: validColleges,
    };
  } catch {
    return null;
  }
}

export function writeOfflineShortlist(colleges: readonly { name: string; slug: string; city: string }[]): OfflineShortlistSnapshot {
  const snapshot = offlineSnapshot(colleges);
  localStorage.setItem(OFFLINE_SHORTLIST_KEY, JSON.stringify(snapshot));
  window.dispatchEvent(new Event(OFFLINE_SHORTLIST_EVENT));
  return snapshot;
}

export function clearOfflineShortlist(): void {
  localStorage.removeItem(OFFLINE_SHORTLIST_KEY);
  window.dispatchEvent(new Event(OFFLINE_SHORTLIST_EVENT));
}
