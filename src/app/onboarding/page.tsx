'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import {
  SparklesIcon,
  GraduationCapIcon,
  BookOpenIcon,
  CompassIcon,
  CpuIcon,
  WrenchIcon,
  BuildingLibraryIcon,
  ScaleIcon,
  MicroscopeIcon,
  CheckIcon,
  ArrowRightIcon,
} from '@/components/ui/Icons';
import toast from 'react-hot-toast';
import { ALL_INDIAN_STATES, findStateSlug } from '@/lib/constants';
import {
  useStudentProfile,
  mapOnboardingToStudentProfile,
  getCareersUrlForProfile,
  getPredictorUrlForState,
  type OnboardingProfile,
} from '@/lib/store/useStudentProfile';

const STAGES = [
  {
    id: 'CLASS_10',
    title: 'Class 10th (Matric / SSLC)',
    desc: 'Planning 11th/12th stream, 3-year Polytechnic, or ITI trade',
    icon: BookOpenIcon,
    badge: 'Foundation',
  },
  {
    id: 'CLASS_12',
    title: 'Class 12th / 2nd PU',
    desc: 'Higher secondary, preparing for entrance exams and degree admissions',
    icon: GraduationCapIcon,
    badge: 'Pre-University',
  },
  {
    id: 'ITI',
    title: 'ITI Trade Course',
    desc: 'NCVT craft trades, PSU technician apprenticeships, and direct skills',
    icon: WrenchIcon,
    badge: 'Vocational',
  },
  {
    id: 'DIPLOMA',
    title: 'Polytechnic Diploma',
    desc: 'Technical diploma, lateral 2nd-year B.Tech entry, or Junior Engineer roles',
    icon: CompassIcon,
    badge: 'Technical',
  },
  {
    id: 'UG_ENGG',
    title: 'B.Tech / B.E. Student',
    desc: 'Engineering branch, campus placements, GATE for PSUs, or M.Tech/MS',
    icon: CpuIcon,
    badge: 'Engineering',
  },
  {
    id: 'UG_OTHER',
    title: 'General Degree Student',
    desc: 'B.Sc, B.Com, BA, BCA, BBA, banking exams, civil services, or MBA',
    icon: BuildingLibraryIcon,
    badge: 'Degree',
  },
  {
    id: 'PROFESSIONAL',
    title: 'Professional Degree',
    desc: 'MBBS, LLB, B.Pharm, B.Arch, CA/CS, clinical & licensing paths',
    icon: ScaleIcon,
    badge: 'Professional',
  },
  {
    id: 'PG',
    title: 'Postgraduate / Master',
    desc: 'M.Tech, MBA, M.Sc, MCA, UGC NET, research, and specialist roles',
    icon: MicroscopeIcon,
    badge: 'Postgrad',
  },
];

const STREAM_OPTIONS_BY_STAGE: Record<string, { id: string; label: string; desc: string }[]> = {
  CLASS_10: [
    { id: 'SCIENCE', label: 'Science (11th / PUC)', desc: 'Prepares for medical, engineering, and research' },
    { id: 'COMMERCE', label: 'Commerce (11th / PUC)', desc: 'Prepares for finance, accounting, CA, and business' },
    { id: 'ARTS', label: 'Arts / Humanities', desc: 'Prepares for civil services, law, journalism, and literature' },
    { id: 'DIPLOMA', label: 'Polytechnic Diploma', desc: '3-year technical track with lateral B.Tech entry' },
    { id: 'ITI', label: 'ITI Trade Course', desc: '1–2 year practical job certification for quick employment' },
    { id: 'EXPLORING', label: 'Not Sure / Exploring', desc: 'Show me all eligible paths after 10th' },
  ],
  CLASS_12: [
    { id: 'PCM', label: 'Science — PCM', desc: 'Physics, Chemistry, Maths (Engineering / Tech / Defence)' },
    { id: 'PCB', label: 'Science — PCB', desc: 'Physics, Chemistry, Biology (Medicine / Nursing / Allied Health)' },
    { id: 'PCMB', label: 'Science — PCMB', desc: 'Physics, Chemistry, Maths, Biology (Dual Eligibility)' },
    { id: 'PCMC', label: 'Science — PCMC', desc: 'Physics, Chemistry, Maths, Computer Science' },
    { id: 'COMMERCE_MATHS', label: 'Commerce + Maths', desc: 'Accounts, Economics, and Maths (B.Com / CA / Finance)' },
    { id: 'COMMERCE_NO_MATHS', label: 'Commerce', desc: 'Business Studies, Accounts, Economics, Statistics' },
    { id: 'ARTS', label: 'Arts / Humanities', desc: 'History, Political Science, Psychology, Law' },
    { id: 'VOCATIONAL', label: 'Vocational / Other', desc: 'Applied technical or vocational higher secondary tracks' },
  ],
  ITI: [
    { id: 'ELECTRICIAN', label: 'Electrician', desc: 'Wiring, industrial systems, and power utility' },
    { id: 'FITTER', label: 'Fitter', desc: 'Precision machine assembly and benchwork' },
    { id: 'COPA', label: 'COPA', desc: 'Computer Operator & Programming Assistant' },
    { id: 'ELECTRONICS', label: 'Electronics Mechanic', desc: 'Hardware repair and PCB assembly' },
    { id: 'OTHER', label: 'Other Approved Trade', desc: 'Welder, machinist, draughtsman, etc.' },
  ],
  DIPLOMA: [
    { id: 'CSE', label: 'Computer Science (CSE)', desc: 'Software, web development, and lateral B.Tech' },
    { id: 'ME', label: 'Mechanical Engineering', desc: 'Automotive, manufacturing, and design' },
    { id: 'ECE', label: 'Electronics & Comm (ECE)', desc: 'Embedded systems, IoT, and telecom' },
    { id: 'CE', label: 'Civil Engineering', desc: 'Construction, infrastructure, and surveying' },
    { id: 'EEE', label: 'Electrical & Electronics', desc: 'Power systems, machines, and electricity boards' },
    { id: 'OTHER', label: 'Other Engineering Branch', desc: 'Automobile, chemical, mining, etc.' },
  ],
  UG_ENGG: [
    { id: 'CSE', label: 'Computer Science (CSE)', desc: 'Software engineering, systems, and tech placements' },
    { id: 'AI', label: 'AI & Data Science', desc: 'Machine learning, analytics, and intelligent systems' },
    { id: 'ECE', label: 'Electronics & Comm (ECE)', desc: 'VLSI, embedded hardware, telecom, and GATE' },
    { id: 'ME', label: 'Mechanical Engineering', desc: 'Core machinery, manufacturing, and central PSUs' },
    { id: 'CE', label: 'Civil Engineering', desc: 'Structural engineering, infrastructure, and PSC exams' },
    { id: 'EEE', label: 'Electrical Engineering', desc: 'Power distribution, renewable energy, and PSUs' },
    { id: 'OTHER', label: 'Other Engineering Branch', desc: 'Biotechnology, Chemical, Aerospace, Metallurgy, etc.' },
  ],
  UG_OTHER: [
    { id: 'BSC', label: 'B.Sc (Science)', desc: 'Physics, Chemistry, Maths, IT, Data, or Life Sciences' },
    { id: 'BCOM', label: 'B.Com (Commerce)', desc: 'Accounting, auditing, finance, and banking' },
    { id: 'BCA', label: 'BCA (Computer Applications)', desc: 'Software development, databases, and IT roles' },
    { id: 'BBA', label: 'BBA (Business Admin)', desc: 'Management, marketing, HR, and operations' },
    { id: 'BA', label: 'B.A. (Arts / Humanities)', desc: 'Literature, economics, civics, and civil services' },
    { id: 'OTHER', label: 'Other Undergraduate Degree', desc: 'General 3-year or 4-year programs' },
  ],
  PROFESSIONAL: [
    { id: 'MBBS', label: 'MBBS / BDS', desc: 'Clinical medicine, surgery, and hospital residencies' },
    { id: 'LAW', label: 'Law (LLB / B.A. LLB)', desc: 'Judiciary, corporate advisory, and litigation' },
    { id: 'PHARMACY', label: 'Pharmacy (B.Pharm / Pharm.D)', desc: 'Clinical trials, drug regulation, and pharma' },
    { id: 'ARCHITECTURE', label: 'Architecture (B.Arch)', desc: 'Urban planning and building design' },
    { id: 'CA', label: 'CA / CS / CMA', desc: 'Chartered accountancy, auditing, and taxation' },
    { id: 'OTHER', label: 'Other Professional Degree', desc: 'Design, hospitality, or allied health' },
  ],
  PG: [
    { id: 'MTECH', label: 'M.Tech / M.E.', desc: 'Advanced engineering specialization and research' },
    { id: 'MBA', label: 'MBA / PGDM', desc: 'Corporate leadership, product management, and consulting' },
    { id: 'MSC', label: 'M.Sc / Pure Sciences', desc: 'Research fellowships and analytics' },
    { id: 'MCA', label: 'MCA (Computer Applications)', desc: 'Enterprise software engineering and systems' },
    { id: 'OTHER', label: 'Other Master’s / Ph.D', desc: 'Other master’s degrees or doctoral programs' },
  ],
};

function normalizeIncomingStream(stage: string, rawStream: string): string {
  const upper = (rawStream || '').toUpperCase();
  const legacyMap: Record<string, Record<string, string>> = {
    DIPLOMA: { MECH: 'ME', CIVIL: 'CE' },
    UG_ENGG: { SOFTWARE: 'CSE', CORE: 'ME', HIGHER_STUDIES: 'OTHER', MANAGEMENT: 'OTHER' },
    UG_OTHER: { GOVT_EXAMS: 'BA', CORPORATE: 'BCOM', POST_GRAD: 'BSC', MBA: 'BBA' },
  };
  const mapped = legacyMap[stage]?.[upper] || upper;
  const opts = STREAM_OPTIONS_BY_STAGE[stage] || [];
  if (opts.some((o) => o.id === mapped)) return mapped;
  return opts[0]?.id || 'OTHER';
}

const SUBJECT_CHIPS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'English',
  'Economics',
  'Accountancy',
  'History',
  'Political Science',
];

const PRIMARY_GOALS = [
  { id: 'saved', title: 'My Plan & Shortlist', desc: 'Open your personalized hub with matching tools and saved colleges' },
  { id: 'careers', title: 'Career Roadmaps', desc: 'Discover year-by-year pathways, exams, and job roles' },
  { id: 'colleges', title: 'Find Colleges', desc: 'Explore accredited colleges, estimated fees, and rankings' },
  { id: 'cutoffs', title: 'Check Exam Predictors', desc: 'Check rank & cutoff estimates for your home state exams' },
  { id: 'ai', title: 'AI Counsellor Advice', desc: 'Ask questions grounded in verified state guides and dates' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const {
    onboardingProfile,
    hasSavedProfile,
    isLoaded,
    saveOnboardingProfile,
    resetProfile,
    dismissBanner,
  } = useStudentProfile();

  const userName = session?.user?.name ? session.user.name.split(' ')[0] : 'there';

  const [level, setLevel] = useState<string>('CLASS_12');
  const [stream, setStream] = useState<string>('PCM');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [primaryGoal, setPrimaryGoal] = useState<string>('saved');
  const [state, setState] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const initializedRef = useRef(false);

  // Hydrate form once profile store finishes reading localStorage
  useEffect(() => {
    if (!isLoaded || initializedRef.current) return;
    initializedRef.current = true;
    if (onboardingProfile) {
      const stage = STAGES.some((s) => s.id === onboardingProfile.level)
        ? onboardingProfile.level
        : 'CLASS_12';
      setLevel(stage);
      setStream(normalizeIncomingStream(stage, onboardingProfile.stream));
      if (Array.isArray(onboardingProfile.subjects)) {
        setSelectedSubjects(onboardingProfile.subjects);
      }
      if (onboardingProfile.primaryGoal) {
        setPrimaryGoal(onboardingProfile.primaryGoal);
      }
      if (typeof onboardingProfile.state === 'string') {
        setState(onboardingProfile.state);
      }
    }
  }, [isLoaded, onboardingProfile]);

  // Update default stream when level changes
  useEffect(() => {
    const streamOpts = STREAM_OPTIONS_BY_STAGE[level] || [];
    if (streamOpts.length > 0) {
      setStream((prev) => (streamOpts.some((opt) => opt.id === prev) ? prev : streamOpts[0].id));
    }
  }, [level]);

  const handleToggleSubject = (subj: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(subj) ? prev.filter((s) => s !== subj) : [...prev, subj]
    );
  };

  const handleSaveProfile = () => {
    setIsSaving(true);
    try {
        const nextOnboarding: OnboardingProfile = {
          level,
          stream,
          subjects: selectedSubjects,
          primaryGoal,
          state,
          completedAt: new Date().toISOString(),
        };

        saveOnboardingProfile(nextOnboarding);
      const mapped = mapOnboardingToStudentProfile(nextOnboarding);

      toast.success('Preferences saved on this device!');

      if (primaryGoal === 'careers') {
        router.push(getCareersUrlForProfile(mapped, nextOnboarding));
      } else if (primaryGoal === 'colleges') {
        router.push(state ? `/colleges?state=${encodeURIComponent(state)}` : '/colleges');
      } else if (primaryGoal === 'cutoffs') {
        router.push(getPredictorUrlForState(state));
      } else if (primaryGoal === 'ai') {
        const params = new URLSearchParams();
        params.set('level', mapped.level);
        if (stream) params.set('stream', stream);
        if (state) params.set('state', state);
        if (selectedSubjects.length) params.set('subjects', selectedSubjects.join(','));
        router.push(`/ai-counsellor?${params.toString()}`);
      } else {
        router.push('/saved');
      }
    } catch {
      toast.error('Unable to save preferences');
      router.push('/saved');
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetProfile = () => {
    resetProfile();
    setLevel('CLASS_12');
    setStream('PCM');
    setSelectedSubjects([]);
    setPrimaryGoal('saved');
    setState('');
    toast.success('Saved profile cleared from this browser.');
  };

  const handleSkipLater = () => {
      dismissBanner();
    toast('You can personalize your stage and state anytime from My Plan.', {
        icon: 'ℹ️',
      });
    router.push('/saved');
    };

    return (
          <div className="w-full min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto flex flex-col gap-7">
              {/* Top Header Card */}
              <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 border border-white/10">
                <div className="flex flex-col gap-2 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold w-fit border border-blue-400/30">
                    <SparklesIcon className="w-3.5 h-3.5 text-amber-300" />
                    <span>Quick Personalization · No Account Needed</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                    Welcome, {userName}! Set your stage and home state
                  </h1>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                    Your choices pre-fill your saved plan, state guides, exam calendar, document checklist, and college filters automatically across this site.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                  {hasSavedProfile && (
                    <button
                      type="button"
                      onClick={handleResetProfile}
                      className="px-3.5 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 font-semibold text-xs transition-colors border border-rose-300/30 whitespace-nowrap cursor-pointer"
                    >
                      Clear saved profile
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSkipLater}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/20 whitespace-nowrap cursor-pointer"
                  >
                    Skip for now →
                  </button>
                </div>
              </div>

              {/* Main Personalization Form Container */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col gap-8">
                {/* Section 1: Qualification Stage */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div>
                      <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">1. Current Stage</span>
                      <h2 className="text-base sm:text-lg font-black text-slate-900">
                        Where are you right now?
                      </h2>
                    </div>
                    <span className="text-xs text-slate-500 font-medium">Select one</span>
                  </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {STAGES.map((s) => {
                        const IconComponent = s.icon;
                        const isSelected = level === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setLevel(s.id)}
                            aria-pressed={isSelected}
                            className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer group ${isSelected
                              ? 'border-blue-600 bg-blue-50/60 shadow-sm ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div
                                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                                  }`}
                              >
                                <IconComponent className="w-5 h-5" />
                              </div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                                  }`}
                              >
                                {s.badge}
                              </span>
                            </div>

                            <div>
                              <div className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                                {s.title}
                              </div>
                                <p className="text-[11px] text-slate-600 leading-snug mt-1">
                                  {s.desc}
                                </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: Stream / Focus Area */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">2. Stream or Branch</span>
                        <h2 className="text-base sm:text-lg font-black text-slate-900">
                          {level === 'CLASS_10'
                            ? 'What direction are you leaning towards after 10th?'
                            : level === 'CLASS_12'
                              ? 'Which 12th / PU stream are you studying?'
                              : 'What is your primary branch or specialization?'}
                        </h2>
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Select one</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {(STREAM_OPTIONS_BY_STAGE[level] || []).map((st) => {
                        const isSelected = stream === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setStream(st.id)}
                            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                              ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-bold ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                              }`}
                          >
                            <div className="text-xs font-bold flex items-center justify-between">
                              <span>{st.label}</span>
                              {isSelected && <CheckIcon className="w-3.5 h-3.5 text-blue-600" />}
                            </div>
                              <div className="text-[11px] text-slate-600 mt-1 font-normal leading-snug">
                                {st.desc}
                              </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 3: Subjects & Topics Enjoyed */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">3. Preferences</span>
                        <h2 className="text-base sm:text-lg font-black text-slate-900">
                          Subjects you enjoy (Optional)
                        </h2>
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Pick any</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {SUBJECT_CHIPS.map((subj) => {
                        const isSelected = selectedSubjects.includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleToggleSubject(subj)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer ${isSelected
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                              }`}
                          >
                            {isSelected ? '✓ ' : '+ '}
                            {subj}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 4: Home State */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">4. Home State</span>
                        <h2 className="text-base sm:text-lg font-black text-slate-900">
                          Your Home State (Optional)
                        </h2>
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Pre-fills guides, calendar &amp; checklists</span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <label htmlFor="onboarding-state" className="sr-only">
                        Home State
                      </label>
                      <select
                        id="onboarding-state"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full sm:max-w-sm px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">All India / Decide later</option>
                        {ALL_INDIAN_STATES.map((region) => (
                          <option key={region} value={region}>
                            {region}
                          </option>
                        ))}
                      </select>

                      {state && (
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                          <Link
                            href={`/states/${findStateSlug(state)}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 transition-colors"
                          >
                            {state} Admissions Guide →
                          </Link>
                          <Link
                            href={`/colleges?state=${encodeURIComponent(state)}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[#1E2A78] hover:border-blue-300 hover:bg-blue-50 transition-colors"
                          >
                            Colleges in {state} →
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 5: Primary Goal */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">5. Immediate Goal</span>
                        <h2 className="text-base sm:text-lg font-black text-slate-900">
                          Where would you like to go after saving?
                        </h2>
                      </div>
                      <span className="text-xs text-slate-500 font-medium">Next page</span>
                    </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {PRIMARY_GOALS.map((g) => {
                          const isSelected = primaryGoal === g.id;
                          return (
                            <button
                              key={g.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setPrimaryGoal(g.id)}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${isSelected
                                ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 font-bold ring-1 ring-indigo-500'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                              <div>
                                <div className="text-xs font-bold">{g.title}</div>
                                <div className="text-[11px] text-slate-600 font-normal mt-0.5">{g.desc}</div>
                              </div>
                              {isSelected && <CheckIcon className="w-4 h-4 text-indigo-600 shrink-0 ml-2" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Local privacy note */}
                    <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 leading-relaxed">
                      Your preferences stay in this browser only and are never uploaded unless you create an account. You can clear them anytime on this page or in{' '}
                      <Link href="/privacy" className="font-semibold text-blue-700 underline hover:text-blue-900">
                        Privacy &amp; Data Controls
                      </Link>
                      .
                    </p>

                    {/* Action Footer */}
                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3 order-2 sm:order-1">
                        <button
                          type="button"
                          onClick={handleSkipLater}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer py-2 px-3 rounded-lg hover:bg-slate-100"
                        >
                          Skip for now — go to My Plan →
                        </button>
                        {hasSavedProfile && (
                          <button
                            type="button"
                            onClick={handleResetProfile}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer py-2 px-3 rounded-lg hover:bg-rose-50"
                          >
                            Clear Profile
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={handleSaveProfile}
                        className="w-full sm:w-auto px-7 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer order-1 sm:order-2 disabled:opacity-50"
                      >
                        <span>Save Preferences &amp; Continue</span>
                        <ArrowRightIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              );
}
