import { SCHOLARSHIPS } from '@/lib/studentToolData';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { T } from '@/components/providers/LanguageProvider';
import { scholarshipSchema } from '@/types/scholarship';
import statesScholarshipsData from '@/data/scholarships/states.json';
import Matcher from './Matcher';

export const metadata = {
  alternates: { canonical: '/scholarships' },
  title: 'Find potential scholarships | EduSelect',
  description: 'Compare recorded central and state scholarship rules with your circumstances and verify eligibility on official government portals.',
};

export default function ScholarshipsPage() {
  const stateSchemes = scholarshipSchema.array().parse(statesScholarshipsData);
  const allSchemes = Array.from(
    new Map([...SCHOLARSHIPS, ...stateSchemes].map((scheme) => [scheme.id, scheme])).values()
  );
  const states = STATE_PROFILES
    .filter((profile) => profile.kind === 'state')
    .map(({ slug, name }) => ({ slug, name }));

  return (
    <section className="student-tools mx-auto max-w-screen-2xl px-4 py-10 sm:px-8">
      <StudentToolsNav />
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          <T>{"Find scholarships to check"}</T>
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-700">
          <T>{"Compare central and state scholarship schemes across India against your filters. Always verify current guidelines, deadlines, and institution eligibility on the official government portal before applying."}</T>
        </p>
      </div>
      <Matcher schemes={allSchemes} states={states} />
    </section>
  );
}
