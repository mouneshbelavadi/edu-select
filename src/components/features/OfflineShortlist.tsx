'use client';
import { useState } from 'react';
import { OFFLINE_SHORTLIST_KEY, offlineSnapshot } from '@/lib/offlineShortlist';

export function OfflineShortlist({ colleges, ready }: { colleges: { name: string; slug: string; city: string }[]; ready: boolean }) {
  const [notice, setNotice] = useState('');
  return <section className="mb-6 rounded-xl border border-slate-300 bg-white p-5 space-y-3">
    <h2 className="text-lg font-semibold">Keep a shortlist for offline use</h2>
    <p className="text-sm text-slate-700">Save a copy of these college names and cities on this device. Anyone using this browser can see it. It will not update automatically; save again after changing your list. Avoid this on shared devices.</p>
    <div className="flex flex-wrap gap-3">
      <button disabled={!ready} className="min-h-12 rounded-lg bg-blue-700 px-4 text-white disabled:opacity-50" onClick={() => {
        try { localStorage.setItem(OFFLINE_SHORTLIST_KEY, JSON.stringify(offlineSnapshot(colleges))); setNotice('Offline copy saved on this device.'); }
        catch { setNotice('Storage is unavailable. No offline copy was saved.'); }
      }}>Save current shortlist offline</button>
      <button className="min-h-12 rounded-lg border border-slate-500 px-4" onClick={() => { try { localStorage.removeItem(OFFLINE_SHORTLIST_KEY); setNotice('Offline copy deleted from this device.'); } catch { setNotice('Browser storage is unavailable.'); } }}>Delete offline copy</button>
      <a className="inline-block py-3 text-blue-800 underline" href="/offline.html">Open offline view</a>
    </div>
    <p role="status">{notice}</p>
  </section>;
}
