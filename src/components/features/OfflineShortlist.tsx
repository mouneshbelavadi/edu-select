'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  OFFLINE_SHORTLIST_EVENT,
  OFFLINE_SHORTLIST_KEY,
  clearOfflineShortlist,
  readOfflineShortlist,
  writeOfflineShortlist,
  type OfflineShortlistSnapshot,
} from '@/lib/offlineShortlist';

export function OfflineShortlist({
  colleges,
  ready,
}: {
  colleges: { name: string; slug: string; city: string }[];
  ready: boolean;
}) {
  const [notice, setNotice] = useState('');
  const [snapshot, setSnapshot] = useState<OfflineShortlistSnapshot | null>(null);

    useEffect(() => {
      const sync = () => setSnapshot(readOfflineShortlist());
      sync();
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === OFFLINE_SHORTLIST_KEY) sync();
      };
      window.addEventListener(OFFLINE_SHORTLIST_EVENT, sync);
      window.addEventListener('storage', onStorage);
      return () => {
        window.removeEventListener(OFFLINE_SHORTLIST_EVENT, sync);
        window.removeEventListener('storage', onStorage);
      };
    }, []);

    const canSave = ready && colleges.length > 0;
    const savedCount = snapshot?.colleges.length || 0;

    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Save shortlist on this device for offline access
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              Stores only college names and cities in this browser so you can view them without internet. Anyone using this browser can see it—avoid saving on shared computers.{' '}
              <Link href="/privacy" className="text-blue-700 font-semibold underline hover:text-blue-900">
                Privacy &amp; device controls
              </Link>
              .
            </p>
          </div>

          {snapshot && (
            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 shrink-0">
              {savedCount} {savedCount === 1 ? 'college' : 'colleges'} saved on device
            </span>
          )}
        </div>

        {snapshot && snapshot.savedAt && (
          <p className="text-xs text-slate-500">
            Last device snapshot: {new Date(snapshot.savedAt).toLocaleString('en-IN')}. Update this copy whenever your shortlist changes.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!canSave}
            className="min-h-11 rounded-xl bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            onClick={() => {
              try {
                const saved = writeOfflineShortlist(colleges);
                setSnapshot(saved);
                setNotice(`Saved ${saved.colleges.length} college${saved.colleges.length === 1 ? '' : 's'} to this device for offline viewing.`);
              } catch {
                setNotice('Browser storage is unavailable. No offline copy was saved.');
              }
            }}
          >
            {canSave ? `Save ${colleges.length} ${colleges.length === 1 ? 'college' : 'colleges'} offline` : 'Shortlist a college first to save offline'}
          </button>

          {snapshot && (
            <button
              type="button"
              className="min-h-11 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition-colors cursor-pointer"
              onClick={() => {
                try {
                  clearOfflineShortlist();
                  setSnapshot(null);
                  setNotice('Offline copy deleted from this device.');
                } catch {
                  setNotice('Browser storage is unavailable.');
                }
              }}
            >
              Delete device copy
            </button>
          )}

          <a
            className="inline-flex items-center min-h-11 px-3 py-2 text-xs sm:text-sm font-semibold text-blue-700 underline hover:text-blue-900"
            href="/offline.html"
          >
            Open offline view →
          </a>
        </div>

        {notice && (
          <p role="status" className="text-xs font-semibold text-emerald-700">
            {notice}
          </p>
        )}
      </section>
    );
  }
