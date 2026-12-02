import { T } from '@/components/providers/LanguageProvider';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import Checklist from './Checklist';
export const metadata = { alternates: { canonical: '/documents' }, title: 'Admission document checklist | EduSelect', description: 'Prepare a printable checklist using verified state, category, exam and course requirements.' };
export default function DocumentsPage() { return <section className="student-tools print-checklist mx-auto max-w-screen-2xl px-4 py-10 sm:px-8"><StudentToolsNav /><h1 className="text-3xl font-bold"> <T>{"Prepare your documents"}</T> </h1><p className="mb-8 mt-4 text-slate-700"> <T>{"Requirements vary by exam, category and eligibility clause. Keep your documents with you; this tool does not collect uploads or identity details."}</T> </p><Checklist profiles={STATE_PROFILES} /></section>; }
