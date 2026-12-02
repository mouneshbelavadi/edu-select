'use client';
import { useEffect, useRef, useState } from 'react';
import { findStateSlug } from '@/lib/constants';
import type { Scholarship } from '@/types/scholarship';
import { matchScholarships } from '@/lib/scholarshipMatcher';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { ReportWrongData } from '@/components/features/ReportWrongData';

export default function Matcher({ schemes, states }: { schemes: Scholarship[]; states: { slug: string; name: string }[] }) {
  const [state, setState] = useState(''); const [category, setCategory] = useState(''); const [gender, setGender] = useState(''); const [course, setCourse] = useState(''); const [income, setIncome] = useState('');
  const didApplyProfileRef = useRef(false);

  useEffect(() => {
    if (didApplyProfileRef.current) return;
    didApplyProfileRef.current = true;
    try {
      const stored = localStorage.getItem('student_profile');
      if (!stored) return;
      const parsed = JSON.parse(stored);
      const rawState = typeof parsed?.state === 'string' ? parsed.state.trim() : '';
      if (!rawState) return;
      const rawLower = rawState.toLowerCase();
      const rawSlug = findStateSlug(rawState);
      const matched = states.find(
        (s) => s.slug.toLowerCase() === rawSlug || s.slug.toLowerCase() === rawLower || s.name.toLowerCase() === rawLower
      );
      if (matched) {
        setState((prev) => (prev === '' ? matched.slug : prev));
      }
    } catch {
      // Ignore malformed localStorage or access errors
    }
  }, [states]);
  const results = matchScholarships(schemes, { state, category, gender, course, income: income === '' ? null : Number(income) });
  return <>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <div><label htmlFor="scholar-1">State / UT</label><select id="scholar-1" className="tool-input" value={state} onChange={e => setState(e.target.value)}><option value="">Any state</option>{states.map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></div>
      <div><label htmlFor="scholar-2">Category</label><select id="scholar-2" className="tool-input" value={category} onChange={e => setCategory(e.target.value)}><option value="">Any category</option>{['General', 'EWS', 'OBC', 'SC', 'ST', 'Other'].map(v => <option key={v}>{v}</option>)}</select></div>
      <div><label htmlFor="scholar-3">Gender</label><select id="scholar-3" className="tool-input" value={gender} onChange={e => setGender(e.target.value)}><option value="">Any / prefer not to say</option>{['female', 'male', 'other'].map(v => <option key={v}>{v}</option>)}</select></div>
      <div><label htmlFor="scholar-4">Course type</label><select id="scholar-4" className="tool-input" value={course} onChange={e => setCourse(e.target.value)}><option value="">Any course</option>{['engineering', 'medical', 'degree', 'diploma', 'puc'].map(v => <option key={v}>{v}</option>)}</select></div>
      <div><label htmlFor="scholar-5">Annual family income band</label><select id="scholar-5" className="tool-input" value={income} onChange={e => setIncome(e.target.value)}><option value="">Not specified</option><option value="250000">Up to ₹2,50,000</option><option value="450000">₹2,50,001–₹4,50,000</option><option value="800000">₹4,50,001–₹8,00,000</option><option value="800001">Above ₹8,00,000</option></select></div>
    </div>
    <p className="my-5 text-sm text-slate-700">Selections stay in this page. Filters compare recorded rules, whose years are shown below. A potential match does not establish eligibility; institution, merit, admission year, family circumstances and current scheme rules also matter.</p>
    <p role="status" className="my-5 font-semibold">{results.length} potential schemes</p>
    {results.length === 0 && <p>No schemes match the recorded filters. This small catalogue is not exhaustive. Check the official scholarship portals.</p>}
    <ul className="grid gap-x-8 lg:grid-cols-2">{results.map(({ scheme, uncertain }) => <li key={scheme.id} className="min-w-0 border-t border-slate-300 py-6">
      <h2 className="text-xl font-semibold">{scheme.name}</h2><p className="my-3">{scheme.summary}</p><p className="font-semibold text-amber-900">{uncertain ? 'Some eligibility rules are unverified or your filters are incomplete.' : 'Matches recorded filters; confirm all conditions.'}</p>
      <DataTrustBadge data={scheme} />
      <h3 className="mt-4 font-semibold">Recorded eligibility rules</h3><p className="mt-2">{scheme.eligibility.notes || 'Not yet verified, check the official site'}</p><DataTrustBadge data={scheme.eligibility} />
      <p>Student deadline: {scheme.deadline.status === 'verified' ? scheme.deadline.value : 'Not yet verified, check the official site'}</p><DataTrustBadge data={scheme.deadline} />
      <p>Award amount: {scheme.amount.value === null ? 'Not yet verified, check the official site' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(scheme.amount.value)}</p>
      <a href={scheme.apply_url} className="mt-4 inline-block py-3 font-semibold text-blue-800 underline" target="_blank" rel="noopener noreferrer">Open official application portal</a><ReportWrongData entityType="scholarship" entityId={scheme.id} />
    </li>)}</ul>
  </>;
}
