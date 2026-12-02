export const OFFLINE_SHORTLIST_KEY = 'eduselect-offline-shortlist';
export interface OfflineCollege { name: string; slug: string; city: string }
/** Explicit allowlist: no user identifiers, session tokens, fees or personal profile. */
export function offlineSnapshot(colleges: readonly { name: string; slug: string; city: string }[]) {
  return { version: 1, savedAt: new Date().toISOString(), colleges: colleges.slice(0, 100).filter(c => typeof c.name === 'string' && typeof c.slug === 'string' && /^[a-z0-9-]+$/i.test(c.slug)).map(c => ({ name: c.name.slice(0, 200), slug: c.slug.slice(0, 200), city: typeof c.city === 'string' ? c.city.slice(0, 100) : '' })) };
}
