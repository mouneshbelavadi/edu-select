import Link from 'next/link';
import type { Metadata } from 'next';
import { T } from '@/components/providers/LanguageProvider';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { completeness } from '@/types/stateProfile';
import {
  ArrowRightIcon,
  BuildingLibraryIcon,
  MapPinIcon,
  SearchIcon,
} from '@/components/ui/Icons';

export const metadata: Metadata = {
  title: 'Admissions guides for all 28 Indian States | EduSelect',
  description:
    'Explore verified official sources, admissions portals, document requirements, and exam authorities across all 28 Indian States.',
  alternates: { canonical: 'https://careers.vtuadda.com/states' },
};

  export default function StatesPage({ searchParams }: { searchParams: { q?: string; state?: string } }) {
    const query = (searchParams.q || '').trim().toLowerCase();
    const preferredState = (searchParams.state || '').trim().toLowerCase();
    const stateProfiles = STATE_PROFILES.filter((p) => p.kind === 'state');
    const highlightedProfile = preferredState
      ? stateProfiles.find(
        (p) => p.name.toLowerCase() === preferredState || p.slug.toLowerCase() === preferredState
      )
      : undefined;
    const profiles = stateProfiles.filter((p) => p.name.toLowerCase().includes(query));

    return (
      <div className="min-h-screen bg-slate-50 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-7xl flex flex-col gap-6">
          {/* Top Hero Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-3xl flex flex-col gap-2.5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#1E2A78] text-xs font-bold w-fit border border-blue-200">
                  <MapPinIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>
                    <T>{"28 State Guides"}</T>
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                  <T>{"Find your state admissions guide"}</T>
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <T>
                    {
                      "Explore verified official sources, admissions portals, document requirements, and exam authorities across all 28 Indian States."
                    }
                  </T>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-left">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Coverage
                  </div>
                  <div className="text-xl font-extrabold text-[#1E2A78]">28 States</div>
                </div>

                <Link
                  href="/onboarding"
                  className="px-4 py-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 shadow-xs"
                >
                  <MapPinIcon className="w-4 h-4" />
                  <span>Set Home State</span>
                </Link>

                <Link
                  href="/institutions"
                  className="px-4 py-3 rounded-xl border border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50 text-[#1E2A78] text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-2 shadow-xs"
                >
                  <BuildingLibraryIcon className="w-4 h-4 text-[#1D4ED8]" />
                  <span>
                    <T>{"Explore All Institutions"}</T>
                  </span>
                </Link>
              </div>
            </div>

            {/* Plain-language explainer */}
            <p className="mt-4 text-xs text-slate-600">
              Each guide covers 18 admissions topics (boards, entrance exams, counselling rounds, domicile rules, fee rules, and scholarships) linked directly to official state portals.
            </p>

            {highlightedProfile && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                    Your Home State Guide
                  </div>
                  <div className="text-base font-extrabold text-slate-900">
                    {highlightedProfile.name}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/states/${highlightedProfile.slug}`}
                    className="rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    Open {highlightedProfile.name} Guide →
                  </Link>
                  <Link
                    href={`/calendar?state=${highlightedProfile.slug}`}
                    className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    Dates
                  </Link>
                  <Link
                    href={`/documents?state=${highlightedProfile.slug}`}
                    className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    Checklist
                  </Link>
                </div>
              </div>
            )}

            {/* Search Form */}
            <form className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="state-search"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  <T>{"Search Indian State"}</T>
                </label>
                <div className="relative">
                  <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="state-search"
                    name="q"
                    defaultValue={searchParams.q || ''}
                    placeholder="Type a state name (e.g., Karnataka, Maharashtra, Tamil Nadu)..."
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="min-h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-6 text-sm font-semibold text-white transition-colors shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <T>{"Find State"}</T>
                </button>
                {query && (
                  <Link
                    href="/states"
                    className="min-h-12 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 text-xs font-semibold text-slate-700 inline-flex items-center justify-center transition-colors"
                  >
                    <T>{"Show all states"}</T>
                  </Link>
                )}
              </div>
            </form>
          </div>

          {/* Empty State */}
          {profiles.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
              <p className="text-base font-bold text-[#0F172A]">No matching Indian state found.</p>
              <p className="mt-1 text-sm text-slate-600">
                Try clearing your search or choose from all 28 Indian States.
              </p>
              <Link
                href="/states"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-5 py-2.5 text-xs font-semibold text-white transition-colors shadow-xs"
              >
                <T>{"Show all states"}</T>
              </Link>
            </div>
          ) : (
            /* State Guide Cards Grid */
            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {profiles.map((profile) => {
                const verifiedCount = completeness(profile);
                const examPreview =
                  profile.entrance_exams[0]?.name ||
                  profile.sections.entrance_exams.value ||
                  profile.sections.boards.value ||
                  'Official state portals, counselling authorities, and verification checklist.';

                return (
                  <li
                    key={profile.slug}
                    className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          Indian State
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${verifiedCount > 0
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                        >
                          {verifiedCount}/18 Sections Verified
                        </span>
                      </div>

                      <h2 className="mt-3 text-lg font-extrabold text-[#0F172A] tracking-tight">
                        {profile.name}
                      </h2>

                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {examPreview}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/states/${profile.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white transition-colors shadow-xs"
                      >
                        <span>Open State Guide</span>
                        <ArrowRightIcon className="w-3.5 h-3.5" />
                      </Link>

                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/institutions?state=${encodeURIComponent(profile.name)}`}
                          className="rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors"
                        >
                          Institutions
                        </Link>
                        <Link
                          href={`/predictors?state=${encodeURIComponent(profile.name)}`}
                          className="rounded-lg border border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8] px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors"
                        >
                          Predictors
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    );
  }
