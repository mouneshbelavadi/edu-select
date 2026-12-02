'use client';
import { T, useLanguage } from '@/components/providers/LanguageProvider';

import { useEffect, useRef, useState } from 'react';
import { findStateSlug } from '@/lib/constants';
import type { StateProfile } from '@/types/stateProfile';
import { matchDocuments } from '@/lib/documentChecklist';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';

export default function Checklist({ profiles }: { profiles: StateProfile[] }) {
  const { t } = useLanguage();
  const [state, setState] = useState(''); const [category, setCategory] = useState(''); const [exam, setExam] = useState(''); const [course, setCourse] = useState('');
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
      const matched = profiles.find(
        (p) => p.slug.toLowerCase() === rawSlug || p.slug.toLowerCase() === rawLower || p.name.toLowerCase() === rawLower
      );
      if (matched) {
        setState((prev) => (prev === '' ? matched.slug : prev));
      }
    } catch {
      // Ignore malformed localStorage or access errors
    }
  }, [profiles]);
  const profile = profiles.find(p => p.slug === state);
  const ready = Boolean(profile && category && exam.trim() && course);
  const documents = profile && ready ? matchDocuments(profile.documents, { category, exam: exam.trim(), course }) : [];
  return <div>
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
      <div><label htmlFor="doc-1"> <T>{"State / UT"}</T> </label><select id="doc-1" className="tool-input" value={state} onChange={e => setState(e.target.value)}><option value="">{t("Choose state")}</option>{profiles.map(p => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>
      <div><label htmlFor="doc-2"> <T>{"Category"}</T> </label><select id="doc-2" className="tool-input" value={category} onChange={e => setCategory(e.target.value)}><option value="">{t("Choose category")}</option>{['General', 'EWS', 'OBC', 'SC', 'ST', '1', '2A', '2B', '3A', '3B', 'Other'].map(v => <option key={v} value={v}>{t(v)}</option>)}</select></div>
      <div><label htmlFor="doc-3"> <T>{"Exam / counselling name"}</T> </label><input id="doc-3" className="tool-input" value={exam} onChange={e => setExam(e.target.value)} placeholder="Example: KCET" maxLength={100} /></div>
      <div><label htmlFor="doc-4"> <T>{"Course type"}</T> </label><select id="doc-4" className="tool-input" value={course} onChange={e => setCourse(e.target.value)}><option value="">{t("Choose course")}</option>{['engineering', 'medical', 'degree', 'diploma', 'puc'].map(v => <option key={v} value={v}>{t(v)}</option>)}</select></div>
    </div>
    <section className="mt-8 border-t border-slate-300 py-6" aria-live="polite">
      <h2 className="text-xl font-bold"> <T>{"Your document checklist"}</T> </h2>
      {!ready ? <p className="mt-4"> <T>{"Choose your state, category, exam and course to generate a checklist."}</T> </p> : <>
        <p className="mt-3">{profile?.name} · {category} · {exam} · {course}</p>
        <p className="my-4 rounded-lg bg-amber-50 p-4 text-amber-950"> <T>{"This checklist is incomplete until all requirements are verified. An empty list does not mean no documents are required. Confirm the current admission notice and your eligibility clause before applying."}</T> </p>
        {documents.length === 0 && <p> <T>{"No verified requirements match these selections yet. Not yet verified, check the official site."}</T> </p>}
        <ul>{documents.map(document => <li key={`${state}-${category}-${exam}-${course}-${document.id}`} className="border-b border-slate-300 py-5"><label className="flex gap-3 py-3"><input type="checkbox" />{document.name}{document.get_early === true ? ' — ' + t('Get this early') : ''}</label><p> <T>{"Issuing office:"}</T> {document.issuing_office}</p><p>{document.requirement}</p><DataTrustBadge data={document} /></li>)}</ul>
        {profile && <DataTrustBadge data={profile.sections.documents} />}
        {profile?.documents.filter(d => d.status !== 'verified').map(d => <div className="mt-4" key={d.id}><h3 className="font-semibold">{d.name} <T>{": applicability and issuing office not yet verified"}</T> </h3><DataTrustBadge data={d} /></div>)}
        <button className="mt-6 min-h-12 rounded-lg bg-blue-700 px-5 text-white print:hidden" onClick={() => window.print()}> <T>{"Print checklist and verification gaps"}</T> </button>
      </>}
    </section>
  </div>;
}
