'use client';
import { T } from '@/components/providers/LanguageProvider';

import { useState } from 'react';
import { calculateCost, formatINR, type CostInput } from '@/lib/cost/calculate';

const inputs: { key: keyof CostInput; label: string; max: number; step?: string }[] = [
  { key: 'tuition', label: 'Tuition per year (₹)', max: 1e9 }, { key: 'hostel', label: 'Hostel / rent per year (₹)', max: 1e9 },
  { key: 'mess', label: 'Mess / food per year (₹)', max: 1e9 }, { key: 'travel', label: 'Travel per year (₹)', max: 1e9 },
  { key: 'books', label: 'Books and supplies per year (₹)', max: 1e9 }, { key: 'scholarship', label: 'Confirmed scholarship per year (₹)', max: 1e9 },
  { key: 'years', label: 'Course duration (years)', max: 10, step: '1' }, { key: 'loanShare', label: 'Net cost funded by loan (%)', max: 100 },
  { key: 'annualInterest', label: 'Annual loan interest (%)', max: 100 }, { key: 'repaymentYears', label: 'Loan repayment duration (years)', max: 30, step: '1' },
];
export default function Calculator() {
  const [result, setResult] = useState<ReturnType<typeof calculateCost> | null>(null);
  const [error, setError] = useState('');
  return <div className="grid items-start gap-8 lg:grid-cols-2">
    <form className="grid gap-5 sm:grid-cols-2" onInput={() => { setResult(null); setError(''); }} onSubmit={event => {
      event.preventDefault(); const data = new FormData(event.currentTarget);
      try {
        const values = Object.fromEntries(inputs.map(({ key }) => [key, Number(data.get(key))])) as unknown as CostInput;
        setResult(calculateCost(values)); setError('');
      } catch (e) { setResult(null); setError(e instanceof Error ? e.message : 'Check your inputs.'); }
    }}>
      {inputs.map(input => <div key={input.key}><label className="mb-2 block font-medium" htmlFor={input.key}><T>{input.label}</T></label><input className="min-h-12 w-full rounded-lg border border-slate-500 px-3 text-base" id={input.key} name={input.key} type="number" inputMode="decimal" required min={input.key === 'years' || input.key === 'repaymentYears' ? 1 : 0} max={input.max} step={input.step || 'any'} /></div>)}
      <p className="text-sm text-slate-700 sm:col-span-2"> <T>{"Enter 0 for costs that do not apply. Use confirmed scholarship amounts only. These inputs stay in your browser and are not submitted to a server."}</T> </p>
      <button className="min-h-12 rounded-lg bg-blue-700 px-5 text-white sm:col-span-2"> <T>{"Calculate cost"}</T> </button>
      <p role="alert" className="text-red-800 sm:col-span-2">{error}</p>
    </form>
    <section className="rounded-xl border border-slate-300 bg-slate-50 p-6" aria-live="polite" aria-label="Cost estimate">
      <h2 className="text-xl font-bold"> <T>{"Your cost estimate"}</T> </h2>
      {!result ? <p className="mt-4"> <T>{"Fill in your own costs to see the yearly budget and loan estimate."}</T> </p> : <dl className="mt-4 divide-y divide-slate-300 tabular-nums">{[
        ['Yearly cost before scholarship', result.yearlyGross], ['Scholarship applied per year', result.yearlyScholarship], ['Yearly cost after scholarship', result.yearlyNet],
        ['Total cost after scholarship', result.total], ['Loan principal', result.loanPrincipal], ['Own contribution', result.ownContribution],
        ['Monthly loan EMI', result.emi], ['Total loan interest', result.totalInterest], ['Total loan repayment', result.loanRepayment], ['Total cost including loan interest', result.costIncludingInterest],
      ].map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-3 py-3"><dt><T>{String(label)}</T></dt><dd className="font-semibold">{formatINR(value as number)}</dd></div>)}</dl>}
      <p className="mt-6 text-sm leading-relaxed text-slate-700"> <T>{"Assumptions: annual costs and scholarship stay constant; scholarship is capped at annual cost. EMI uses a fixed rate and monthly reducing balance. Repayment starts immediately on the full principal. Moratorium interest, staged disbursement, inflation, bank charges and tax benefits are excluded. Ask your lender for the actual repayment schedule."}</T> </p>
    </section>
  </div>;
}
