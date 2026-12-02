'use client';
import { useEffect } from 'react';

export function PwaClient() {
  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const update = () => { document.documentElement.dataset.lowData = connection?.saveData || document.cookie.includes('eduselect-low-data=1') ? 'true' : 'false'; };
    update(); connection?.addEventListener('change', update);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      void navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => { /* Online use remains available. */ });
    }
    return () => connection?.removeEventListener('change', update);
  }, []);
  return null;
}
