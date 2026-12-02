'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { findStateSlug } from '@/lib/constants';
import type { Scholarship } from '@/types/scholarship';
import { matchScholarships } from '@/lib/scholarshipMatcher';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { ReportWrongData } from '@/components/features/ReportWrongData';

const formatInr = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

export default function Matcher({
  schemes,
  states,
}: {
  schemes: Scholarship[];
  states: { slug: string; name: string }[];
}) {
  const [state, setState] = useState('');
  const [category, setCategory] = useState('');
  const [gender, setGender] = useState('');
  const [course, setCourse] = useState('');
  const [income, setIncome] = useState('');
  const didApplyProfileRef = useRef(false);

  const stateNameBySlug = useMemo(
    () => new Map(states.map((s) => [s.slug, s.name])),
    [states]
  );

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
        (s) =>
          s.slug.toLowerCase() === rawSlug ||
          s.slug.toLowerCase() === rawLower ||
          s.name.toLowerCase() === rawLower
      );
      if (matched) {
        setState((prev) => (prev === '' ? matched.slug : prev));
      }
    } catch {
      // Ignore malformed localStorage or access errors
    }
  }, [states]);

  const results = matchScholarships(schemes, {
    state,
    category,
    gender,
    course,
    income: income === '' ? null : Number(income),
  });

  const hasFilters = Boolean(state || category || gender || course || income);

  const resetFilters = () => {
    setState('');
    setCategory('');
    setGender('');
    setCourse('');
    setIncome('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="scholar-1" className="block text-sm font-semibold text-slate-800">
              State
            </label>
            <select
              id="scholar-1"
              className="tool-input"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">Any state</option>
              {states.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="scholar-2" className="block text-sm font-semibold text-slate-800">
              Category
            </label>
            <select
              id="scholar-2"
              className="tool-input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Any category</option>
              {['General', 'EWS', 'OBC', 'SC', 'ST', 'Other'].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="scholar-3" className="block text-sm font-semibold text-slate-800">
              Gender
            </label>
            <select
              id="scholar-3"
              className="tool-input"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">Any / prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="scholar-4" className="block text-sm font-semibold text-slate-800">
              Course type
            </label>
            <select
              id="scholar-4"
              className="tool-input"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
            >
              <option value="">Any course</option>
              <option value="engineering">Engineering</option>
              <option value="medical">Medical</option>
              <option value="degree">Degree (UG / PG)</option>
              <option value="diploma">Diploma / Polytechnic</option>
              <option value="puc">Class 11–12 / PUC</option>
            </select>
          </div>
          <div>
            <label htmlFor="scholar-5" className="block text-sm font-semibold text-slate-800">
              Annual family income band
            </label>
            <select
              id="scholar-5"
              className="tool-input"
              value={income}
              onChange={(e) => setIncome(e.target.value)}
            >
              <option value="">Not specified</option>
              <option value="250000">Up to ₹2,50,000</option>
              <option value="450000">₹2,50,001–₹4,50,000</option>
              <option value="800000">₹4,50,001–₹8,00,000</option>
              <option value="800001">Above ₹8,00,000</option>
            </select>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <p>
            Selections stay on this page. Filters compare recorded rules against official portal guidelines; institution, merit, admission mode, and current cycle notices also apply.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-base font-semibold text-slate-900">
          {results.length} potential {results.length === 1 ? 'scheme' : 'schemes'}
        </p>
      </div>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-base font-medium text-slate-800">
            No schemes match the selected filters.
          </p>
          <p className="mt-2 text-sm text-slate-600">
            This catalogue is not exhaustive. Try widening your filters or check the National Scholarship Portal (scholarships.gov.in) and your state scholarship portal directly.
          </p>
        </div>
      ) : (
        <ul className="grid gap-6 lg:grid-cols-2">
          {results.map(({ scheme, uncertain }) => {
            const isAllStates = scheme.states.includes('all');
            const stateLabels = scheme.states.map(
              (slug) => stateNameBySlug.get(slug) || slug.replace(/-/g, ' ')
            );
            const visibleStates = stateLabels.slice(0, 3);
            const extraStateCount = stateLabels.length - visibleStates.length;
            const categories = scheme.eligibility.categories;
            const isFemaleOnly =
              scheme.eligibility.genders?.length === 1 &&
              scheme.eligibility.genders[0] === 'female';

            return (
              <li
                key={scheme.id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    {isAllStates ? (
                      <span className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                        All India (Central)
                      </span>
                    ) : (
                      <>
                        {visibleStates.map((label) => (
                          <span
                            key={label}
                            className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-800"
                          >
                            {label}
                          </span>
                        ))}
                        {extraStateCount > 0 && (
                          <span
                            title={stateLabels.join(', ')}
                            className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800"
                          >
                            +{extraStateCount} more states
                          </span>
                        )}
                      </>
                    )}

                    {categories ? (
                      categories.includes('all') ? (
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          All categories
                        </span>
                      ) : (
                        categories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                          >
                            {cat}
                          </span>
                        ))
                      )
                    ) : (
                      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        Category rules unverified
                      </span>
                    )}

                    {isFemaleOnly && (
                      <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                        Girl students
                      </span>
                    )}

                    <span
                      className={`ml-auto inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        uncertain
                          ? 'border-amber-200 bg-amber-50 text-amber-900'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {uncertain ? 'Confirm full rules' : 'Matches filters'}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold leading-snug text-slate-900">
                    {scheme.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {scheme.summary}
                  </p>

                  <dl className="mt-4 grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Award amount</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900">
                        {scheme.amount.value === null
                          ? 'Varies / check portal'
                          : `${formatInr(scheme.amount.value)} / yr`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Income ceiling</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900">
                        {scheme.eligibility.income_max === null
                          ? 'No fixed cap / varies'
                          : `Up to ${formatInr(scheme.eligibility.income_max)}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Student deadline</dt>
                      <dd className="mt-0.5 font-semibold text-slate-900">
                        {scheme.deadline.status === 'verified' && scheme.deadline.value
                          ? scheme.deadline.value
                          : 'Check official portal'}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Recorded eligibility rules
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {scheme.eligibility.notes || 'Not yet verified, check the official site'}
                    </p>
                  </div>

                  <DataTrustBadge data={scheme} />

                  <details className="mt-2 text-xs text-slate-600">
                    <summary className="cursor-pointer py-1 font-medium text-slate-700 hover:text-slate-900">
                      View eligibility &amp; deadline verification details
                    </summary>
                    <div className="mt-2 space-y-2">
                      <DataTrustBadge data={scheme.eligibility} />
                      <DataTrustBadge data={scheme.deadline} />
                    </div>
                  </details>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <a
                    href={scheme.apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800"
                  >
                    Open Official Application Portal ↗
                  </a>
                  <ReportWrongData entityType="scholarship" entityId={scheme.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
