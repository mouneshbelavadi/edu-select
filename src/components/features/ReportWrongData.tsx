'use client';

import { useId, useState } from 'react';

export function ReportWrongData({ entityType, entityId }: { entityType: 'institution' | 'cutoff' | 'state' | 'scholarship' | 'calendar' | 'privacy'; entityId: string }) {
  const id = useId();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return <details className="my-3 text-sm print:hidden">
    <summary className="cursor-pointer py-3 font-semibold text-blue-800 underline">{entityType === 'privacy' ? 'Request deletion or correction' : 'Report wrong data'}</summary>
    <form className="mt-2 max-w-xl space-y-3 rounded-lg border border-slate-300 p-4" onSubmit={async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = new FormData(form);
      setBusy(true); setMessage('');
      try {
        const response = await fetch('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            entityType,
            entityId,
            field: values.get('field'),
            suggestedValue: values.get('suggestedValue'),
            evidenceUrl: values.get('evidenceUrl') || '',
            contact: values.get('contact'),
            consent: values.get('consent') === 'on',
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Report was not saved.');
        setMessage(`Report saved for review. Keep this ID for follow-up or deletion: ${result.id}`); form.reset();
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Report was not saved. Please try again.'); }
      finally { setBusy(false); }
    }}>
      <label className="block font-medium text-slate-800" htmlFor={`${id}-field`}>{entityType === 'privacy' ? 'What should be deleted or corrected?' : 'Which field needs correction?'}</label>
      <input className="w-full rounded border border-slate-500 p-3 text-base" id={`${id}-field`} name="field" required maxLength={100} placeholder={entityType === 'privacy' ? 'e.g., Remove report contact email' : 'e.g., Tuition fee, website, approved seats, deadline'} />
      <label className="block font-medium text-slate-800" htmlFor={`${id}-value`}>{entityType === 'privacy' ? 'Request details and earlier report ID, if available' : 'Proposed correction & details'}</label>
      <textarea className="w-full rounded border border-slate-500 p-3 text-base" id={`${id}-value`} name="suggestedValue" required minLength={3} maxLength={1450} rows={3} placeholder="Explain what appears wrong and what official notice states." />
      <label className="block font-medium text-slate-800" htmlFor={`${id}-evidence`}>Supporting official URL (optional, recommended)</label>
      <input className="w-full rounded border border-slate-500 p-3 text-base" id={`${id}-evidence`} name="evidenceUrl" type="url" maxLength={500} placeholder="https://..." />
      <label className="block font-medium text-slate-800" htmlFor={`${id}-contact`}>Email (optional, for follow-up)</label>
      <input className="w-full rounded border border-slate-500 p-3 text-base" id={`${id}-contact`} name="contact" type="email" maxLength={254} />
      <p>Please do not include Aadhaar numbers, marksheets or other sensitive documents.</p>
      <label className="flex items-start gap-3 py-3"><input className="mt-1" name="consent" type="checkbox" required />I consent to storing this report and optional email for review. I can request deletion through a report identifying my earlier report ID.</label>
      <button disabled={busy} className="min-h-12 rounded-lg bg-blue-700 px-5 text-white disabled:opacity-60">{busy ? 'Saving…' : 'Send report'}</button>
      <p role="status">{message}</p>
    </form>
  </details>;
}
