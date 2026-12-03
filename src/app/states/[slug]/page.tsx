import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { T } from '@/components/providers/LanguageProvider';
import { StudentToolsNav } from '@/components/features/StudentToolsNav';
import { DataTrustBadge } from '@/components/features/DataTrustBadge';
import { ReportWrongData } from '@/components/features/ReportWrongData';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { SECTION_TITLES, completeness, type SectionKey } from '@/types/stateProfile';
import {
  ArrowRightIcon,
  LinkIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from '@/components/ui/Icons';

export const dynamicParams = false;

export function generateStaticParams() {
  return STATE_PROFILES.map((profile) => ({ slug: profile.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const profile = STATE_PROFILES.find((p) => p.slug === params.slug);
  return {
    title: `${profile?.name || 'State'} admissions guide | EduSelect`,
    description: `Check official sources and verification gaps for ${profile?.name || 'state'} admissions, documents and scholarships.`,
    alternates: { canonical: `https://careers.vtuadda.com/states/${params.slug}` },
  };
}

export default function StatePage({ params }: { params: { slug: string } }) {
  const profile = STATE_PROFILES.find((p) => p.slug === params.slug);
  if (!profile) notFound();

  const verifiedCount = completeness(profile);
  const encodedState = encodeURIComponent(profile.name);

  const quickActions = [
    { label: 'View All Institutions', href: `/institutions?state=${encodedState}` },
    { label: 'Engineering', href: `/colleges?state=${encodedState}` },
    { label: 'Medical & Allied', href: `/medical-allied-health?state=${encodedState}` },
    { label: 'PU / +2 Colleges', href: `/puc-colleges?state=${encodedState}` },
    { label: 'State Exam Predictor', href: `/predictors?state=${encodedState}` },
    { label: 'Exam Predictor', href: `/predictors?state=${encodedState}` },
    { label: 'Admissions Calendar', href: `/calendar?state=${profile.slug}` },
    { label: 'Document Checklist', href: `/documents?state=${profile.slug}` },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <article className="mx-auto max-w-7xl flex flex-col gap-6">
        <div>
          <StudentToolsNav />
          <Link
            href="/states"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] transition-colors shadow-xs"
          >
            <span aria-hidden="true">←</span>
            <T>{"All 28 State Guides"}</T>
          </Link>
        </div>

        {/* Hero Banner */}
        <header className="rounded-2xl bg-gradient-to-r from-[#141B4D] via-[#1E2A78] to-[#1E3A8A] p-6 sm:p-8 text-white shadow-md border border-[#1E2A78]/20">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-bold text-white">
              <MapPinIcon className="w-3.5 h-3.5 text-amber-300" />
              <span>Indian State Guide</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-300/30 px-3 py-1 text-xs font-bold text-emerald-100">
              <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-300" />
              <span>{verifiedCount}/18 Sections Verified</span>
            </span>
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            <T>{"Plan your next step in"}</T> {profile.name}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-blue-100 leading-relaxed">
            Read the official source and verification year before acting; missing information is shown
            explicitly.
            Read the official source and check date before acting. Topics still being checked are clearly marked so you always know what needs confirmation on the official portal.
          </p>

          <nav
            aria-label="State college listings"
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
            className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="group flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/40 px-4 py-3 text-xs font-semibold text-white transition-all"
              >
                <span>{action.label}</span>
                <ArrowRightIcon className="w-3.5 h-3.5 text-blue-200 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>
            ))}
          </nav>
        </header>

        {/* 18 Sections Grid */}
        <div className="grid min-w-0 gap-5 lg:grid-cols-2">
          {(
            Object.entries(profile.sections) as [
              SectionKey,
              (typeof profile.sections)[SectionKey],
            ][]
          ).map(([key, section]) => {
            const isVerified = section.status === 'verified';
            return (
              <section
                id={key}
                key={key}
                className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#0F172A]">
                      <T>{SECTION_TITLES[key]}</T>
                    </h2>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                        isVerified
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isVerified ? 'Verified' : 'Pending Verification'}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-700">
                    {section.value || 'Not yet verified, check the official site'}
                  </p>

                  {section.official_site && (
                    <a
                      className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-50 text-[#1D4ED8] border border-blue-200 hover:bg-blue-100 text-xs font-semibold transition-colors break-all"
                      href={section.official_site}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                      <T>{"Open official portal"}</T>
                    </a>
                  )}

                  {key === 'entrance_exams' && profile.entrance_exams.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {profile.entrance_exams.map((exam) => (
                        <div
                          key={exam.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <h3 className="text-sm font-bold text-[#0F172A]">{exam.name}</h3>
                          <p className="mt-1 text-xs text-slate-600">
                            {exam.conducting_body || 'Conducting body not yet verified'}
                          </p>
                          <DataTrustBadge data={exam} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <DataTrustBadge data={section} />
              </section>
            );
          })}
        </div>

        {/* Safety Advisory */}
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 text-sm text-amber-950 leading-relaxed">
          Before paying anyone, independently confirm the institution and admission process through
          the official portal. Do not share passwords or OTPs with agents.
        </p>

        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-2 shadow-xs">
          <ReportWrongData entityType="state" entityId={profile.slug} />
        </div>
      </article>
    </div>
  );
}
