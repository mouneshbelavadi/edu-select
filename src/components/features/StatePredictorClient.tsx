'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  BuildingLibraryIcon,
  CheckIcon,
  CompassIcon,
  LightningIcon,
  LinkIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  TrophyIcon,
} from '@/components/ui/Icons';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  POPULAR_PREDICTOR_STATES,
  STATE_EXAM_BY_NAME,
  STATE_EXAM_BY_SLUG,
  STATE_EXAM_CONFIGS,
  predictStateExam,
  type PredictorBand,
  type PredictorCategory,
  type PredictorCollegeSummary,
} from '@/lib/predictors/stateExams';

interface StatePredictorClientProps {
  collegesByState: Record<string, PredictorCollegeSummary[]>;
  initialStateSlug?: string;
}

const BRANCH_GROUPS: Array<{ id: string; label: string; codes: string[] | null }> = [
  { id: 'ALL', label: 'All Branches', codes: null },
  { id: 'CSE_IT', label: 'CSE / IT / AI', codes: ['CSE', 'IT', 'AIML', 'AIDS', 'ISE', 'CY', 'DS'] },
  { id: 'ECE_EEE', label: 'ECE / EEE', codes: ['ECE', 'EEE', 'ETC', 'EIE'] },
  { id: 'MECH_CIVIL', label: 'Mech / Civil', codes: ['ME', 'CIVIL', 'CHE', 'AERO', 'MME'] },
];

const BAND_STYLES: Record<
  PredictorBand,
  { badge: string; dot: string; activeBtn: string; inactiveBtn: string }
> = {
  Safe: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-500',
    activeBtn: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    inactiveBtn: 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50',
  },
  Target: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    activeBtn: 'bg-amber-600 text-white border-amber-600 shadow-xs',
    inactiveBtn: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
  },
  Reach: {
    badge: 'bg-purple-50 text-purple-800 border-purple-200',
    dot: 'bg-purple-500',
    activeBtn: 'bg-purple-600 text-white border-purple-600 shadow-xs',
    inactiveBtn: 'bg-white text-purple-700 border-purple-200 hover:bg-purple-50',
  },
};

function formatFees(fees: number | null, feesDisplay: string | null): string {
  if (fees && fees > 0) {
    if (fees >= 100000) return `≈ ₹${(fees / 100000).toFixed(2)} L/yr`;
    return `≈ ₹${fees.toLocaleString('en-IN')}/yr`;
  }
  if (feesDisplay) {
    const short = feesDisplay.split(';')[0].trim();
    return short.length > 36 ? `${short.slice(0, 34)}…` : short;
  }
  return 'Check portal';
}

function getTypeBadgeVariant(type: string): 'government' | 'deemed' | 'private' {
  const upper = type.toUpperCase();
  if (upper.includes('GOVERNMENT') || upper.includes('AIDED')) return 'government';
  if (upper.includes('DEEMED')) return 'deemed';
  return 'private';
}

export function StatePredictorClient({
  collegesByState,
  initialStateSlug,
}: StatePredictorClientProps) {
  const resolvedInitialSlug =
    initialStateSlug && STATE_EXAM_BY_SLUG[initialStateSlug]
      ? initialStateSlug
      : 'andhra-pradesh';

  const [selectedSlug, setSelectedSlug] = useState<string>(resolvedInitialSlug);
  const activeConfig = STATE_EXAM_BY_SLUG[selectedSlug] ?? STATE_EXAM_CONFIGS[0];

  // Dynamic input states
  const [rankInput, setRankInput] = useState<number>(activeConfig.defaultRank);
  const [percentileInput, setPercentileInput] = useState<number>(activeConfig.defaultPercentile);
  const [boardPercentInput, setBoardPercentInput] = useState<number>(84);
  const [mathsMarks, setMathsMarks] = useState<number>(92);
  const [physicsMarks, setPhysicsMarks] = useState<number>(88);
  const [chemistryMarks, setChemistryMarks] = useState<number>(86);
  const [category, setCategory] = useState<PredictorCategory>('general');

  // Result filters
  const [bandFilter, setBandFilter] = useState<'ALL' | PredictorBand>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'GOVERNMENT' | 'PRIVATE' | 'DEEMED'>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(18);

  const handleSelectState = (nextSlug: string) => {
    const nextCfg = STATE_EXAM_BY_SLUG[nextSlug];
    if (!nextCfg) return;
    setSelectedSlug(nextSlug);
    setRankInput(nextCfg.defaultRank);
    setPercentileInput(nextCfg.defaultPercentile);
    setBandFilter('ALL');
    setTypeFilter('ALL');
    setBranchFilter('ALL');
    setSearchQuery('');
    setVisibleLimit(18);
  };

  const stateColleges = useMemo(
    () => collegesByState[activeConfig.stateSlug] ?? [],
    [collegesByState, activeConfig.stateSlug]
  );

  const prediction = useMemo(
    () =>
      predictStateExam(
        {
          stateSlug: activeConfig.stateSlug,
          rank: rankInput,
          percentile: percentileInput,
          boardPercent: boardPercentInput,
          mathsMarks,
          physicsMarks,
          chemistryMarks,
          category,
        },
        stateColleges
      ),
    [
      activeConfig.stateSlug,
      rankInput,
      percentileInput,
      boardPercentInput,
      mathsMarks,
      physicsMarks,
      chemistryMarks,
      category,
      stateColleges,
    ]
  );

  const bandCounts = useMemo(() => {
    const counts: Record<PredictorBand, number> = { Safe: 0, Target: 0, Reach: 0 };
    for (const rec of prediction.recommendations) {
      counts[rec.band]++;
    }
    return counts;
  }, [prediction.recommendations]);

  const filteredRecommendations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const branchDef = BRANCH_GROUPS.find((g) => g.id === branchFilter);
    return prediction.recommendations.filter((rec) => {
      if (bandFilter !== 'ALL' && rec.band !== bandFilter) return false;
      if (typeFilter !== 'ALL' && rec.college.type.toUpperCase() !== typeFilter) return false;
      if (branchDef?.codes) {
        const hasBranch = rec.college.branchCodes.some((code) => branchDef.codes!.includes(code));
        if (!hasBranch) return false;
      }
      if (q) {
        const hay = `${rec.college.name} ${rec.college.city} ${rec.tierLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [prediction.recommendations, bandFilter, typeFilter, branchFilter, searchQuery]);

  const rankPresets = useMemo(() => {
    const maxPool = activeConfig.tierBenchmarks.tier3MaxRank;
    if (maxPool <= 10000) return [300, 1000, 2500, 4500];
    if (maxPool <= 40000) return [1200, 4500, 12000, 22000];
    if (maxPool <= 160000) return [3500, 15000, 40000, 85000];
    return [15000, 50000, 120000, 250000];
  }, [activeConfig.tierBenchmarks.tier3MaxRank]);

  const tneaLiveTotal = Number(
    (
      Math.min(100, Math.max(0, mathsMarks)) +
      Math.min(100, Math.max(0, physicsMarks)) / 2 +
      Math.min(100, Math.max(0, chemistryMarks)) / 2
    ).toFixed(2)
  );

  return (
    <div className="space-y-8">
      {/* Quick Popular State Pills & 28-State Selector */}
      <Card className="p-5 sm:p-6 border-surface-200 bg-white space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
              <CompassIcon className="w-4 h-4" />
              <span>All 28 Indian States Covered</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-surface-900">
              Select Your State Engineering Exam &amp; Counselling
            </h2>
            <p className="text-sm text-surface-600">
              Pick any of the 28 states below to switch input formulas (Rank, Percentile, or 200-Mark TNEA PCM) and explore matched colleges.
            </p>
          </div>

          <div className="w-full lg:w-80 shrink-0">
            <label
              htmlFor="state-exam-select"
              className="block text-xs font-bold uppercase tracking-wider text-surface-600 mb-1.5"
            >
              All 28 States Dropdown
            </label>
            <select
              id="state-exam-select"
              value={activeConfig.stateSlug}
              onChange={(e) => handleSelectState(e.target.value)}
              className="w-full min-h-11 rounded-xl border border-surface-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-surface-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {STATE_EXAM_CONFIGS.map((cfg) => (
                <option key={cfg.stateSlug} value={cfg.stateSlug}>
                  {cfg.stateName} — {cfg.shortExamCode} ({(collegesByState[cfg.stateSlug] ?? []).length} colleges)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Popular State Quick-Pick Pills */}
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-surface-500">
            Popular Counselling Hubs:
          </span>
          <div className="flex flex-wrap gap-2">
            {POPULAR_PREDICTOR_STATES.map((stateName) => {
              const cfg = STATE_EXAM_BY_NAME[stateName.toLowerCase()];
              if (!cfg) return null;
              const isSelected = cfg.stateSlug === activeConfig.stateSlug;
              return (
                <button
                  key={cfg.stateSlug}
                  type="button"
                  onClick={() => handleSelectState(cfg.stateSlug)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-surface-50 text-surface-700 border-surface-200 hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-800'
                  }`}
                >
                  <span>{cfg.stateName}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-surface-200/80 text-surface-600'
                    }`}
                  >
                    {cfg.shortExamCode}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Karnataka Dedicated Predictor Banner when Karnataka is active */}
      {activeConfig.dedicatedPredictorHref && (
        <div className="rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 via-indigo-50/80 to-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
              <SparklesIcon className="w-4 h-4" />
              <span>Dedicated Cutoff Engine Available</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-surface-900">
              Want branch-by-branch KCET 2026 predictions across 1,218 college cutoffs?
            </h3>
            <p className="text-xs sm:text-sm text-surface-600">
              Use our dedicated KCET 50:50 composite marks calculator with GM, 1, 2A, 2B, 3A, 3B, SC, ST, Rural &amp; Kannada Medium quotas.
            </p>
          </div>
          <Link
            href={activeConfig.dedicatedPredictorHref}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-3 text-sm font-bold shadow-sm transition-all shrink-0"
          >
            <span>Launch Full KCET Predictor (1,218 Cutoffs)</span>
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Dynamic Inputs & Official State Formula Box */}
        <div className="lg:col-span-5 space-y-6">
          {/* Dynamic Predictor Input Card */}
          <Card className="p-6 space-y-5 border-surface-200">
            <div className="flex items-start justify-between gap-3 border-b border-surface-100 pb-4">
              <div>
                <Badge variant="primary" className="mb-1.5">
                  {activeConfig.stateName}
                </Badge>
                <h3 className="text-lg font-bold text-surface-900">{activeConfig.examName}</h3>
                <p className="text-xs text-surface-500 mt-0.5">{activeConfig.conductingBody}</p>
              </div>
              <span className="rounded-lg bg-surface-100 px-2.5 py-1 text-[11px] font-bold text-surface-700 shrink-0">
                {activeConfig.inputMode === 'marks_200'
                  ? '200-Mark PCM'
                  : activeConfig.inputMode === 'percentile'
                  ? 'Percentile Mode'
                  : 'Rank Mode'}
              </span>
            </div>

            {/* MODE 1: TNEA 200-Mark PCM Formula */}
            {activeConfig.inputMode === 'marks_200' && (
              <div className="space-y-4">
                <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-brand-700">
                      Computed TNEA Cutoff Score
                    </div>
                    <div className="text-xs text-surface-600 mt-0.5">
                      Maths (100) + Physics/2 (50) + Chemistry/2 (50)
                    </div>
                  </div>
                  <div className="text-2xl font-black text-brand-800">
                    {tneaLiveTotal.toFixed(2)}
                    <span className="text-sm font-semibold text-brand-600"> / 200</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-surface-700 mb-1">
                      <label htmlFor="tnea-maths">Mathematics Marks (out of 100)</label>
                      <span className="font-mono text-brand-700">{mathsMarks} / 100</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="tnea-maths"
                        type="range"
                        min={35}
                        max={100}
                        step={1}
                        value={mathsMarks}
                        onChange={(e) => setMathsMarks(Number(e.target.value))}
                        className="flex-1 accent-brand-600"
                      />
                      <input
                        aria-label="Mathematics numeric marks"
                        type="number"
                        min={0}
                        max={100}
                        value={mathsMarks}
                        onChange={(e) =>
                          setMathsMarks(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                        }
                        className="w-20 rounded-lg border border-surface-300 px-2.5 py-1.5 text-sm font-bold text-surface-900 text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-surface-700 mb-1">
                      <label htmlFor="tnea-physics">Physics Marks (out of 100 → ÷ 2)</label>
                      <span className="font-mono text-brand-700">
                        {physicsMarks} / 100 ({(physicsMarks / 2).toFixed(1)})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="tnea-physics"
                        type="range"
                        min={35}
                        max={100}
                        step={1}
                        value={physicsMarks}
                        onChange={(e) => setPhysicsMarks(Number(e.target.value))}
                        className="flex-1 accent-brand-600"
                      />
                      <input
                        aria-label="Physics numeric marks"
                        type="number"
                        min={0}
                        max={100}
                        value={physicsMarks}
                        onChange={(e) =>
                          setPhysicsMarks(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                        }
                        className="w-20 rounded-lg border border-surface-300 px-2.5 py-1.5 text-sm font-bold text-surface-900 text-center"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold text-surface-700 mb-1">
                      <label htmlFor="tnea-chemistry">Chemistry Marks (out of 100 → ÷ 2)</label>
                      <span className="font-mono text-brand-700">
                        {chemistryMarks} / 100 ({(chemistryMarks / 2).toFixed(1)})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="tnea-chemistry"
                        type="range"
                        min={35}
                        max={100}
                        step={1}
                        value={chemistryMarks}
                        onChange={(e) => setChemistryMarks(Number(e.target.value))}
                        className="flex-1 accent-brand-600"
                      />
                      <input
                        aria-label="Chemistry numeric marks"
                        type="number"
                        min={0}
                        max={100}
                        value={chemistryMarks}
                        onChange={(e) =>
                          setChemistryMarks(Math.min(100, Math.max(0, Number(e.target.value) || 0)))
                        }
                        className="w-20 rounded-lg border border-surface-300 px-2.5 py-1.5 text-sm font-bold text-surface-900 text-center"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: Percentile Input (MHT-CET, GUJCET/ACPC, REAP, NE JEE Main) */}
            {activeConfig.inputMode === 'percentile' && (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-surface-700 mb-1.5">
                    <label htmlFor="exam-percentile-input">
                      {activeConfig.requiresBoardPercent
                        ? 'GUJCET Percentile Rank (PR)'
                        : `${activeConfig.shortExamCode} Percentile`}
                    </label>
                    <span className="font-mono font-bold text-brand-700">
                      {percentileInput.toFixed(2)} %ile
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      id="exam-percentile-input"
                      type="range"
                      min={30}
                      max={99.95}
                      step={0.1}
                      value={percentileInput}
                      onChange={(e) => setPercentileInput(Number(e.target.value))}
                      className="flex-1 accent-brand-600"
                    />
                    <input
                      aria-label="Percentile numeric value"
                      type="number"
                      min={1}
                      max={99.99}
                      step={0.1}
                      value={percentileInput}
                      onChange={(e) =>
                        setPercentileInput(
                          Math.min(99.99, Math.max(1, Number(e.target.value) || 1))
                        )
                      }
                      className="w-24 rounded-lg border border-surface-300 px-2.5 py-2 text-sm font-bold text-surface-900 text-center"
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[99.0, 96.5, 92.0, 85.0].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPercentileInput(preset)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors ${
                          Math.abs(percentileInput - preset) < 0.05
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-surface-50 text-surface-700 border-surface-200 hover:bg-surface-100'
                        }`}
                      >
                        {preset}%ile
                      </button>
                    ))}
                  </div>
                </div>

                {activeConfig.requiresBoardPercent && (
                  <div className="pt-2 border-t border-surface-100">
                    <div className="flex justify-between text-xs font-semibold text-surface-700 mb-1.5">
                      <label htmlFor="gujcet-board-pct">Class 12 PCM Theory Percentage / PR</label>
                      <span className="font-mono font-bold text-brand-700">
                        {boardPercentInput.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        id="gujcet-board-pct"
                        type="range"
                        min={45}
                        max={100}
                        step={0.5}
                        value={boardPercentInput}
                        onChange={(e) => setBoardPercentInput(Number(e.target.value))}
                        className="flex-1 accent-brand-600"
                      />
                      <input
                        aria-label="Class 12 PCM percentage"
                        type="number"
                        min={35}
                        max={100}
                        step={0.5}
                        value={boardPercentInput}
                        onChange={(e) =>
                          setBoardPercentInput(
                            Math.min(100, Math.max(35, Number(e.target.value) || 35))
                          )
                        }
                        className="w-24 rounded-lg border border-surface-300 px-2.5 py-2 text-sm font-bold text-surface-900 text-center"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 3: Rank Input */}
            {activeConfig.inputMode === 'rank' && (
              <div className="space-y-3">
                <label
                  htmlFor="exam-rank-input"
                  className="block text-xs font-semibold text-surface-700"
                >
                  Enter Your {activeConfig.shortExamCode} Rank
                </label>
                <input
                  id="exam-rank-input"
                  type="number"
                  min={1}
                  max={2000000}
                  value={rankInput}
                  onChange={(e) =>
                    setRankInput(Math.max(1, Math.round(Number(e.target.value) || 1)))
                  }
                  className="w-full rounded-xl border border-surface-300 bg-white px-4 py-3 text-lg font-bold text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  placeholder="e.g., 15000"
                />
                <div className="flex flex-wrap gap-1.5">
                  {rankPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRankInput(preset)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors ${
                        rankInput === preset
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-surface-50 text-surface-700 border-surface-200 hover:bg-surface-100'
                      }`}
                    >
                      Rank {preset.toLocaleString('en-IN')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Category / Reservation Planning Selector */}
            <div className="space-y-2 pt-2 border-t border-surface-100">
              <span className="block text-xs font-semibold text-surface-700">
                Category Planning Adjustment
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'general', label: 'General / OC' },
                    { id: 'obc_ews', label: 'OBC / BC / EWS' },
                    { id: 'sc_st', label: 'SC / ST' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-xl px-2.5 py-2 text-xs font-bold border transition-all ${
                      category === cat.id
                        ? 'bg-surface-900 text-white border-surface-900 shadow-xs'
                        : 'bg-white text-surface-700 border-surface-200 hover:bg-surface-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-surface-500">
                Applies an approximate category relaxation heuristic; verify exact category &amp; home-state cutoffs on the official portal.
              </p>
            </div>
          </Card>

          {/* How {State} Predicts Ranks & Admissions Box */}
          <Card className="p-6 space-y-4 border-surface-200 bg-gradient-to-b from-slate-50 to-white">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-brand-100 text-brand-700">
                <BookOpenIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-surface-900">
                  How {activeConfig.stateName} Predicts Ranks &amp; Admissions
                </h3>
                <p className="text-xs text-surface-500">{activeConfig.formulaTitle}</p>
              </div>
            </div>

            <div className="rounded-xl bg-surface-900 text-surface-50 p-3.5 font-mono text-xs leading-relaxed">
              {activeConfig.formulaEquation}
            </div>

            <p className="text-xs sm:text-sm text-surface-700 leading-relaxed">
              {activeConfig.formulaExplanation}
            </p>

            <div className="space-y-2.5 text-xs text-surface-700 border-t border-surface-200 pt-3">
              <div>
                <span className="font-bold text-surface-900">Quota &amp; Domicile Rules: </span>
                <span>{activeConfig.quotaSummary}</span>
              </div>
              <div>
                <span className="font-bold text-surface-900">Tie-Breaker Priority: </span>
                <span>{activeConfig.tieBreakerSummary}</span>
              </div>
            </div>

            {/* Official Portal Button Cards (NO raw underlined links) */}
            <div className="pt-2 space-y-2.5">
              <a
                href={activeConfig.officialPortalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 w-full rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-3 text-sm font-bold shadow-sm transition-all"
              >
                <span className="flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 shrink-0" />
                  <span>Open Official Portal — {activeConfig.officialPortalLabel}</span>
                </span>
                <ArrowRightIcon className="w-4 h-4 shrink-0" />
              </a>

              <div className="flex flex-wrap gap-2">
                {activeConfig.secondaryPortalUrl && activeConfig.secondaryPortalLabel && (
                  <a
                    href={activeConfig.secondaryPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-surface-300 bg-white hover:bg-surface-50 px-3.5 py-2 text-xs font-bold text-surface-800 transition-colors"
                  >
                    <LinkIcon className="w-3.5 h-3.5 text-brand-600" />
                    <span>{activeConfig.secondaryPortalLabel}</span>
                  </a>
                )}
                <Link
                  href={`/states/${activeConfig.stateSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-surface-300 bg-white hover:bg-surface-50 px-3.5 py-2 text-xs font-bold text-surface-800 transition-colors"
                >
                  <ShieldCheckIcon className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{activeConfig.stateName} State Guide</span>
                </Link>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Live Estimation Summary & Matched Colleges */}
        <div className="lg:col-span-7 space-y-6">
          {/* Planning Estimate Banner */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-950">
            <AlertCircleIcon className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                Tier-based planning estimate from NIRF &amp; institute type — confirm closing ranks on official counselling portal.
              </p>
              <p className="text-xs text-amber-900">
                Safe / Target / Reach bands indicate conservative planning ranges rather than guaranteed seat allotments.
              </p>
            </div>
          </div>

          {/* Live Computed Output KPI Card */}
          <Card className="p-6 bg-gradient-to-br from-surface-900 via-brand-950 to-slate-900 text-white border-0 shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-brand-300">
                  {prediction.computedMetricLabel}
                </div>
                <div className="text-3xl sm:text-4xl font-black tracking-tight mt-1">
                  {prediction.computedMetricValue}
                </div>
                <p className="text-xs text-surface-300 mt-1.5 font-mono">
                  {prediction.formulaNote}
                </p>
              </div>

              <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 sm:text-right shrink-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-200">
                  {activeConfig.inputMode === 'rank'
                    ? 'Active Planning Rank'
                    : 'Estimated Planning Rank Band'}
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                  {prediction.estimatedRankMin === prediction.estimatedRankMax
                    ? `#${prediction.estimatedRankMedian.toLocaleString('en-IN')}`
                    : `${prediction.estimatedRankMin.toLocaleString('en-IN')} – ${prediction.estimatedRankMax.toLocaleString('en-IN')}`}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10 text-center">
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 py-2.5 px-2">
                <div className="text-xl font-black text-emerald-300">{bandCounts.Safe}</div>
                <div className="text-[11px] font-semibold text-emerald-100">Safe Options</div>
              </div>
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/25 py-2.5 px-2">
                <div className="text-xl font-black text-amber-300">{bandCounts.Target}</div>
                <div className="text-[11px] font-semibold text-amber-100">Target Options</div>
              </div>
              <div className="rounded-xl bg-purple-500/15 border border-purple-400/25 py-2.5 px-2">
                <div className="text-xl font-black text-purple-300">{bandCounts.Reach}</div>
                <div className="text-[11px] font-semibold text-purple-100">Reach Options</div>
              </div>
            </div>
          </Card>

          {/* Filters Bar */}
          <Card className="p-4 sm:p-5 space-y-4 border-surface-200">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <SearchIcon className="w-4 h-4 text-surface-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search colleges or cities in ${activeConfig.stateName}...`}
                  className="w-full rounded-xl border border-surface-300 bg-white pl-10 pr-3.5 py-2 text-sm text-surface-900 placeholder:text-surface-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <select
                aria-label="Filter by college type"
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as 'ALL' | 'GOVERNMENT' | 'PRIVATE' | 'DEEMED')
                }
                className="rounded-xl border border-surface-300 bg-white px-3 py-2 text-xs font-bold text-surface-800 focus:border-brand-500 focus:outline-none"
              >
                <option value="ALL">All Institute Types</option>
                <option value="GOVERNMENT">Government / State Univ</option>
                <option value="PRIVATE">Private Colleges</option>
                <option value="DEEMED">Deemed Universities</option>
              </select>

              <select
                aria-label="Filter by branch group"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="rounded-xl border border-surface-300 bg-white px-3 py-2 text-xs font-bold text-surface-800 focus:border-brand-500 focus:outline-none"
              >
                {BRANCH_GROUPS.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setBandFilter('ALL')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                    bandFilter === 'ALL'
                      ? 'bg-surface-900 text-white border-surface-900'
                      : 'bg-white text-surface-700 border-surface-200 hover:bg-surface-50'
                  }`}
                >
                  All ({prediction.recommendations.length})
                </button>
                {(['Safe', 'Target', 'Reach'] as const).map((band) => (
                  <button
                    key={band}
                    type="button"
                    onClick={() => setBandFilter(band)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold border transition-colors ${
                      bandFilter === band
                        ? BAND_STYLES[band].activeBtn
                        : BAND_STYLES[band].inactiveBtn
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        bandFilter === band ? 'bg-white' : BAND_STYLES[band].dot
                      }`}
                    />
                    <span>
                      {band} ({bandCounts[band]})
                    </span>
                  </button>
                ))}
              </div>

              <span className="text-xs font-medium text-surface-500">
                Showing {Math.min(visibleLimit, filteredRecommendations.length)} of{' '}
                {filteredRecommendations.length} matched
              </span>
            </div>
          </Card>

          {/* Recommendations List */}
          <div className="space-y-4">
            {filteredRecommendations.length === 0 ? (
              <Card className="p-8 text-center border-dashed border-surface-300 bg-surface-50 space-y-3">
                <p className="text-sm font-semibold text-surface-700">
                  {prediction.recommendations.length === 0
                    ? `Most listed premier institutions in ${activeConfig.stateName} admit via national JoSAA / institute tests (shown below).`
                    : 'No colleges match your selected filters.'}
                </p>
                {prediction.recommendations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setBandFilter('ALL');
                      setTypeFilter('ALL');
                      setBranchFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 text-xs font-bold transition-colors"
                  >
                    <span>Reset Filters</span>
                  </button>
                )}
              </Card>
            ) : (
              <>
                {filteredRecommendations.slice(0, visibleLimit).map((rec) => {
                  const style = BAND_STYLES[rec.band];
                  return (
                    <Card
                      key={rec.college.id}
                      hoverable
                      className="p-5 space-y-3.5 border-surface-200"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-base font-bold text-surface-900">
                              {rec.college.name}
                            </h4>
                            <Badge variant={getTypeBadgeVariant(rec.college.type)}>
                              {rec.college.type}
                            </Badge>
                            {rec.college.nirfRank2025 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                <TrophyIcon className="w-3 h-3" />
                                <span>NIRF #{rec.college.nirfRank2025}</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-surface-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPinIcon className="w-3.5 h-3.5 text-surface-400" />
                              <span>
                                {rec.college.city}, {rec.college.state}
                              </span>
                            </span>
                            {rec.college.rating && (
                              <span className="inline-flex items-center gap-1 text-surface-700 font-semibold">
                                <StarIcon className="w-3.5 h-3.5 text-amber-500" />
                                <span>{rec.college.rating}</span>
                              </span>
                            )}
                            <span className="rounded bg-surface-100 px-2 py-0.5 text-[11px] font-medium text-surface-700">
                              {rec.tierLabel}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`self-start inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold shrink-0 ${style.badge}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                          <span>{rec.band}</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-xl bg-surface-50 p-3 text-xs">
                        <div>
                          <span className="block text-[11px] text-surface-500">
                            Planning Cutoff Benchmark
                          </span>
                          <span className="font-bold text-brand-700">
                            ~Rank {rec.estimatedCutoffRank.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[11px] text-surface-500">
                            Estimated Annual Fees
                          </span>
                          <span className="font-bold text-surface-800">
                            {formatFees(rec.college.fees, rec.college.feesDisplay)}
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <span className="block text-[11px] text-surface-500">
                            Admission Route
                          </span>
                          <span className="font-bold text-surface-800 line-clamp-1">
                            {rec.admissionChannelNote}
                          </span>
                        </div>
                      </div>

                      {rec.college.branchCodes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rec.college.branchCodes.slice(0, 6).map((code) => (
                            <span
                              key={code}
                              className="rounded-md bg-brand-50/70 border border-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="text-xs text-surface-600 leading-relaxed">{rec.matchReason}</p>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-100">
                        <Link
                          href={`/colleges/${rec.college.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 px-3 py-1.5 text-xs font-bold transition-colors"
                        >
                          <span>View College Profile</span>
                          <ArrowRightIcon className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/institutions?category=engineering&state=${activeConfig.stateSlug}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-surface-200 hover:bg-surface-50 text-surface-700 px-3 py-1.5 text-xs font-semibold transition-colors"
                        >
                          <BuildingLibraryIcon className="w-3.5 h-3.5 text-surface-500" />
                          <span>Explore {activeConfig.stateName} List</span>
                        </Link>
                      </div>
                    </Card>
                  );
                })}

                {filteredRecommendations.length > visibleLimit && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((prev) => prev + 20)}
                      className="inline-flex items-center gap-2 rounded-xl border border-surface-300 bg-white hover:border-brand-500 hover:text-brand-700 px-5 py-2.5 text-xs font-bold text-surface-800 shadow-xs transition-all"
                    >
                      <span>
                        Show More Colleges ({filteredRecommendations.length - visibleLimit} remaining)
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Separate National / Institute Pathways (IITs, JoSAA-only NITs, BITSAT, VITEEE, etc.) */}
          {prediction.separatePathways.length > 0 && (
            <Card className="p-5 sm:p-6 space-y-4 border-slate-200 bg-slate-50/70">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-xl bg-slate-200/80 text-slate-800">
                  <LightningIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-surface-900">
                    National &amp; Institute-Level Pathways in {activeConfig.stateName}
                  </h3>
                  <p className="text-xs text-surface-600 mt-0.5">
                    These institutions in {activeConfig.stateName} admit via JoSAA (JEE Advanced / JEE Main) or their own entrance exams rather than {activeConfig.shortExamCode}.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {prediction.separatePathways.map((item) => (
                  <div
                    key={item.college.id}
                    className="rounded-xl border border-surface-200 bg-white p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                          <CheckIcon className="w-3 h-3" />
                          <span>{item.pathwayLabel}</span>
                        </span>
                        {item.college.nirfRank2025 && (
                          <span className="text-[11px] font-bold text-amber-700">
                            NIRF #{item.college.nirfRank2025}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-surface-900">{item.college.name}</h4>
                      <p className="text-xs text-surface-500">{item.college.city}</p>
                      <p className="text-xs text-surface-600 leading-relaxed pt-1">
                        {item.detailNote}
                      </p>
                    </div>
                    <Link
                      href={`/colleges/${item.college.slug}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-surface-200 bg-surface-50 hover:bg-brand-50 hover:border-brand-200 hover:text-brand-700 px-3 py-1.5 text-xs font-bold text-surface-800 transition-colors w-fit"
                    >
                      <span>View Profile</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
