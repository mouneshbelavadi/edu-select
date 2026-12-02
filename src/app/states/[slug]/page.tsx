import { T } from '@/components/providers/LanguageProvider';
import Link from 'next/link';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { SECTION_TITLES, completeness, type SectionKey } from '@/types/stateProfile';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { ReportWrongData } from '@/components/features/ReportWrongData';

export const dynamicParams = false;
export function generateStaticParams() { return STATE_PROFILES.map(profile => ({ slug: profile.slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const profile = STATE_PROFILES.find(p => p.slug === params.slug);
  return { title: `${profile?.name || 'State'} admissions guide | EduSelect`, description: `Check official sources and verification gaps for ${profile?.name || 'state'} admissions, documents and scholarships.`, alternates: { canonical: `https://careers.vtuadda.com/states/${params.slug}` } };
}
export default function StatePage({ params }: { params: { slug: string } }) {
  const profile = STATE_PROFILES.find(p => p.slug === params.slug);
  if (!profile) notFound();
  return <article className="mx-auto max-w-screen-2xl px-4 py-8 sm:px-8">
    <StudentToolsNav />
    <Link href="/states" className="inline-block py-3 text-blue-800 underline"> <T>{"All states and UTs"}</T> </Link>
    <h1 className="text-3xl font-bold"> <T>{"Plan your next step in"}</T> {profile.name}</h1>
    <p className="my-4 text-slate-700">{completeness(profile)}/18 sections verified. Read the source and its year before acting; missing information is shown explicitly.</p>
    <nav aria-label="State college listings" className="my-6 flex flex-wrap gap-3">
      {[["Engineering colleges", '/colleges'], ['Medical and allied health', '/medical-allied-health'], ['PU / Class 11–12', '/puc-colleges']].map(([label, route]) => <Link key={route} className="rounded-lg border border-slate-400 px-4 py-3 text-blue-800 underline" href={`${route}?state=${encodeURIComponent(profile.name)}`}>{label}</Link>)}
    </nav>
    <div className="grid min-w-0 gap-x-10 lg:grid-cols-2">
      {(Object.entries(profile.sections) as [SectionKey, (typeof profile.sections)[SectionKey]][]).map(([key, section]) => <section id={key} key={key} className="min-w-0 border-t border-slate-300 py-6">
        <h2 className="text-xl font-semibold"><T>{SECTION_TITLES[key]}</T></h2>
        <p className="mt-3 leading-relaxed text-slate-700">{section.value || 'Not yet verified, check the official site'}</p>
        {section.official_site && <a className="mt-2 inline-block py-2 text-blue-800 underline break-all" href={section.official_site} target="_blank" rel="noopener noreferrer"> <T>{"Open official portal"}</T> </a>}
        {key === 'entrance_exams' && profile.entrance_exams.map(exam => <div key={exam.id} className="mt-3"><h3 className="font-semibold">{exam.name}</h3><p>{exam.conducting_body || 'Conducting body not yet verified'}</p><DataTrustBadge data={exam} /></div>)}
        <DataTrustBadge data={section} />
      </section>)}
    </div>
    <p className="mt-6 rounded-lg bg-amber-50 p-4 text-amber-950">Before paying anyone, independently confirm the institution and admission process through the official portal. Do not share passwords or OTPs with agents.</p>
    <ReportWrongData entityType="state" entityId={profile.slug} />
  </article>;
}
