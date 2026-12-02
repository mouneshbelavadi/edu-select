import type { Metadata } from 'next';
import Link from 'next/link';
import { getInstitutionsByScope } from '@/lib/institutions/repository';
import { getStateSlug } from '@/lib/stateConfig';
import {
  STATE_EXAM_BY_NAME,
  STATE_EXAM_BY_SLUG,
  STATE_EXAM_CONFIGS,
  type PredictorCollegeSummary,
} from '@/lib/predictors/stateExams';
import { StatePredictorClient } from '@/components/features/StatePredictorClient';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  LightningIcon,
  LinkIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from '@/components/ui/Icons';

export const metadata: Metadata = {
  title: '28-State Engineering Exam & Rank Predictors Hub | EduSelect',
  description:
    'Interactive rank, percentile, and cutoff predictors for all 28 Indian states including KCET, AP EAPCET, TG EAPCET, MHT-CET, TNEA, KEAM, WBJEE, GUJCET, UPTAC, and JoSAA/CSAB.',
  alternates: { canonical: '/predictors' },
};

function resolveInitialStateSlug(rawState?: string): string | undefined {
  if (!rawState) return undefined;
  const trimmed = rawState.trim().toLowerCase();
  if (STATE_EXAM_BY_SLUG[trimmed]) return trimmed;
  if (STATE_EXAM_BY_NAME[trimmed]) return STATE_EXAM_BY_NAME[trimmed].stateSlug;
  const slugified = getStateSlug(rawState);
  if (STATE_EXAM_BY_SLUG[slugified]) return slugified;
  return undefined;
}

export default function PredictorsPage({
  searchParams,
}: {
  searchParams?: { state?: string };
}) {
  const allEngineering = getInstitutionsByScope('engineering');

  const collegesByState: Record<string, PredictorCollegeSummary[]> = {};
  for (const cfg of STATE_EXAM_CONFIGS) {
    collegesByState[cfg.stateSlug] = [];
  }

  for (const inst of allEngineering) {
    const slug = inst.stateSlug || getStateSlug(inst.state);
    if (!collegesByState[slug]) {
      collegesByState[slug] = [];
    }
    const branchCodes = Array.isArray(inst.courses)
      ? Array.from(
          new Set(
            inst.courses
              .map((c) => (typeof c.branchCode === 'string' ? c.branchCode : ''))
              .filter(Boolean)
          )
        )
      : [];

    collegesByState[slug].push({
      id: inst.id,
      slug: inst.slug,
      name: inst.name,
      city: inst.city || '',
      state: inst.state,
      stateSlug: slug,
      type: inst.type || 'PRIVATE',
      institutionCategory:
        typeof inst.institutionCategory === 'string' ? inst.institutionCategory : 'PRIVATE',
      rating: typeof inst.rating === 'number' ? inst.rating : null,
      nirfRank2025: typeof inst.nirfRank2025 === 'number' ? inst.nirfRank2025 : null,
      nirfBand2025: typeof inst.nirfBand2025 === 'string' ? inst.nirfBand2025 : null,
      fees: typeof inst.fees === 'number' ? inst.fees : null,
      feesDisplay: typeof inst.feesDisplay === 'string' ? inst.feesDisplay : null,
      admissionRoutes: Array.isArray(inst.admissionRoutes)
        ? inst.admissionRoutes.filter((r): r is string => typeof r === 'string')
        : [],
      entranceExams: Array.isArray(inst.entranceExams) ? inst.entranceExams : [],
      branchCodes,
    });
  }

  const initialStateSlug = resolveInitialStateSlug(searchParams?.state);

  return (
    <div className="min-h-screen bg-surface-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Hero Header */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-950 p-7 sm:p-10 text-white shadow-xl">
          <div className="absolute -right-12 -top-12 h-72 w-72 rounded-full bg-brand-400/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-4xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-300/30 bg-brand-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-brand-200">
              <SparklesIcon className="w-3.5 h-3.5" />
              <span>28-State Engineering Exam Predictors Hub</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
              Exam Rank &amp; College Predictors Across{' '}
              <span className="text-brand-300">All 28 States</span>
            </h1>
            <p className="text-sm sm:text-base text-surface-200 leading-relaxed max-w-3xl">
              Simulate TNEA 200-mark PCM cutoffs, MHT-CET &amp; GUJCET percentiles, or state &amp; JEE Main ranks across {allEngineering.length} engineering institutions in 28 Indian states—complete with transparent official formulas and counselling portal links.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white">
                <BuildingLibraryIcon className="w-4 h-4 text-brand-300" />
                <span>{allEngineering.length} Engineering Colleges</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white">
                <BookOpenIcon className="w-4 h-4 text-brand-300" />
                <span>28 State Formula Guides</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3.5 py-2 text-xs font-semibold text-white">
                <ShieldCheckIcon className="w-4 h-4 text-emerald-300" />
                <span>Official Portal Links Included</span>
              </span>
            </div>
          </div>
        </section>

        {/* Featured Card: Karnataka KCET 2026 Full Cutoff Predictor */}
        <section
          aria-label="Featured Karnataka KCET 2026 Predictor"
          className="rounded-3xl border border-brand-200 bg-white p-6 sm:p-8 shadow-sm"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  <LightningIcon className="w-3.5 h-3.5" />
                  <span>Featured Flagship Tool</span>
                </span>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
                  1,218 Branch-Wise Cutoffs
                </span>
                <span className="rounded-full bg-surface-100 border border-surface-200 px-3 py-1 text-xs font-semibold text-surface-700">
                  50% KCET + 50% Class 12 PCM
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-surface-900">
                Karnataka KCET 2026 Rank &amp; College Predictor
              </h2>
              <p className="text-sm text-surface-600 leading-relaxed max-w-3xl">
                Calculate your 50:50 KCET and II PUC PCM score, see an estimated KCET rank range, and review 1,218 historical KEA cutoff records across GM, 1, 2A, 2B, 3A, 3B, SC, ST, Rural (15%), and Kannada Medium (5%) categories. Stored cutoffs are unverified reference estimates — confirm current-round allotments on KEA.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/kcet-2026-predictor"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-3 text-sm font-bold shadow-sm transition-all"
                >
                  <span>Launch Full KCET Predictor (1,218 Cutoffs) →</span>
                </Link>
                <a
                  href="https://cetonline.karnataka.gov.in/kea/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-surface-50 hover:bg-surface-100 text-surface-800 px-4 py-3 text-xs font-bold transition-colors"
                >
                  <LinkIcon className="w-4 h-4 text-brand-600" />
                  <span>Open Official KEA Portal</span>
                </a>
                <Link
                  href="/states/karnataka"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-white hover:bg-surface-50 text-surface-800 px-4 py-3 text-xs font-bold transition-colors"
                >
                  <span>Karnataka Counselling Guide</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-surface-200 bg-surface-50 p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-surface-500">
                KEA Official Merit Formula
              </div>
              <div className="rounded-xl bg-surface-900 text-surface-50 p-3 font-mono text-xs leading-relaxed">
                Composite = 0.50 × (KCET / 180) + 0.50 × (Board PCM / 300)
              </div>
              <p className="text-xs text-surface-600 leading-relaxed">
                Covers Engineering seats across VTU, UVCE, RVCE, BMSCE, MSRIT, PES, NITK (via JoSAA), and Karnataka private &amp; aided colleges.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive 28-State Exam Predictor */}
        <StatePredictorClient
          collegesByState={collegesByState}
          initialStateSlug={initialStateSlug}
        />

        {/* Helpful Related Tools Footer Cards (Button Links Only, No Raw Underlined Links) */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-2">
          <div className="rounded-2xl border border-surface-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-surface-900">All 28 States &amp; 8 UT Guides</h3>
              <p className="text-xs text-surface-600">
                Review domicile rules, verification status, reservation tables, and counselling rounds per state.
              </p>
            </div>
            <Link
              href="/states"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-surface-50 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-800 px-4 py-2.5 text-xs font-bold text-surface-800 transition-colors w-fit"
            >
              <span>Browse State Guides</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-surface-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-surface-900">National &amp; State Exams Directory</h3>
              <p className="text-xs text-surface-600">
                Compare JEE Main, JEE Advanced, MHT-CET, EAPCET, WBJEE, KEAM, and institute exams side by side.
              </p>
            </div>
            <Link
              href="/exams"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-surface-50 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-800 px-4 py-2.5 text-xs font-bold text-surface-800 transition-colors w-fit"
            >
              <span>Explore Exams Directory</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-surface-200 bg-white p-5 flex flex-col justify-between gap-4 sm:col-span-2 lg:col-span-1">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-surface-900">
                {allEngineering.length.toLocaleString('en-IN')} Engineering Colleges
              </h3>
              <p className="text-xs text-surface-600">
                Filter indexed institutions across 28 states by NIRF 2025 standing where ranked, management type, and degree branches.
              </p>
            </div>
            <Link
              href="/institutions?category=engineering"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-surface-300 bg-surface-50 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-800 px-4 py-2.5 text-xs font-bold text-surface-800 transition-colors w-fit"
            >
              <span>Open Institutions Explorer</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
