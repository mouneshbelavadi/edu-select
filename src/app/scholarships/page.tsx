import { SCHOLARSHIPS } from '@/lib/studentToolData';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { T } from '@/components/providers/LanguageProvider';
import Matcher from './Matcher';
export const metadata = { alternates: { canonical: '/scholarships' }, title: 'Find potential scholarships | EduSelect', description: 'Compare recorded scholarship rules with your circumstances and verify eligibility on official portals.' };
export default function ScholarshipsPage() { return <section className="student-tools mx-auto max-w-screen-2xl px-4 py-10 sm:px-8"><StudentToolsNav /><h1 className="text-3xl font-bold"><T>{"Find scholarships to check"}</T></h1><p className="mb-8 mt-4 text-slate-700"><T>{"Explore a small, sourced catalogue. Unknown eligibility never means automatic eligibility."}</T></p><Matcher schemes={SCHOLARSHIPS} states={STATE_PROFILES.map(({ slug, name }) => ({ slug, name }))} /></section>; }
