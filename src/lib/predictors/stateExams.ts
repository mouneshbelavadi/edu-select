export type StateInputMode = 'rank' | 'percentile' | 'marks_200';
export type PredictorCategory = 'general' | 'obc_ews' | 'sc_st';
export type PredictorBand = 'Safe' | 'Target' | 'Reach';

export interface StateExamConfig {
  stateName: string;
  stateSlug: string;
  examName: string;
  shortExamCode: string;
  conductingBody: string;
  officialPortalUrl: string;
  officialPortalLabel: string;
  secondaryPortalUrl?: string;
  secondaryPortalLabel?: string;
  inputMode: StateInputMode;
  usesJeeMainAsPrimary: boolean;
  requiresBoardPercent?: boolean;
  formulaTitle: string;
  formulaEquation: string;
  formulaExplanation: string;
  quotaSummary: string;
  tieBreakerSummary: string;
  candidatePoolEstimate: number;
  defaultRank: number;
  defaultPercentile: number;
  tierBenchmarks: {
    tier1MaxRank: number;
    tier2MaxRank: number;
    tier3MaxRank: number;
  };
  dedicatedPredictorHref?: string;
}

export interface PredictorCollegeSummary {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  stateSlug: string;
  type: string;
  institutionCategory: string;
  rating: number | null;
  nirfRank2025: number | null;
  nirfBand2025: string | null;
  fees: number | null;
  feesDisplay: string | null;
  admissionRoutes: string[];
  entranceExams: Array<{ exam: string; code: string }>;
  branchCodes: string[];
}

export interface StateExamInput {
  stateSlug: string;
  rank?: number;
  percentile?: number;
  boardPercent?: number;
  mathsMarks?: number;
  physicsMarks?: number;
  chemistryMarks?: number;
  category?: PredictorCategory;
}

export interface CollegeMatchRecommendation {
  college: PredictorCollegeSummary;
  band: PredictorBand;
  tierLabel: string;
  admissionChannelNote: string;
  estimatedCutoffRank: number;
  matchReason: string;
}

export interface SeparatePathwayCollege {
  college: PredictorCollegeSummary;
  pathwayLabel: string;
  detailNote: string;
}

export interface StatePredictionOutput {
  config: StateExamConfig;
  computedMetricLabel: string;
  computedMetricValue: string;
  estimatedRankMin: number;
  estimatedRankMax: number;
  estimatedRankMedian: number;
  formulaNote: string;
  recommendations: CollegeMatchRecommendation[];
  separatePathways: SeparatePathwayCollege[];
}

export const POPULAR_PREDICTOR_STATES = [
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Tamil Nadu',
  'Kerala',
  'West Bengal',
  'Uttar Pradesh',
  'Gujarat',
  'Karnataka',
] as const;

export const STATE_EXAM_CONFIGS: StateExamConfig[] = [
  {
    stateName: 'Andhra Pradesh',
    stateSlug: 'andhra-pradesh',
    examName: 'AP EAPCET',
    shortExamCode: 'AP EAPCET',
    conductingBody: 'APSCHE / JNTU Kakinada',
    officialPortalUrl: 'https://cets.apsche.ap.gov.in/',
    officialPortalLabel: 'APSCHE CETS Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'AP EAPCET Normalization & Weightage Rule',
    formulaEquation: 'Composite Score = 75% Normalized AP EAPCET + 25% IPE Group Marks (out of 600)',
    formulaExplanation:
      'Multi-session AP EAPCET CBT scores are statistically normalized across shifts. Historically APSCHE combines 75% normalized EAPCET marks with 25% Intermediate (MPC) group marks (out of 600) to prepare the state rank list.',
    quotaSummary: '85% local-area reservation (AU & SVU regions) and 15% unreserved seats across AP state engineering colleges.',
    tieBreakerSummary: 'Higher normalized EAPCET Mathematics marks, then Physics marks, then aggregate Intermediate percentage, then older age.',
    candidatePoolEstimate: 260000,
    defaultRank: 18500,
    defaultPercentile: 92,
    tierBenchmarks: { tier1MaxRank: 8000, tier2MaxRank: 45000, tier3MaxRank: 155000 },
  },
  {
    stateName: 'Arunachal Pradesh',
    stateSlug: 'arunachal-pradesh',
    examName: 'JEE Main (JoSAA / CSAB & DHTE)',
    shortExamCode: 'JEE Main / DHTE',
    conductingBody: 'DHTE Arunachal Pradesh, JoSAA & CSAB',
    officialPortalUrl: 'https://apdhte.nic.in/',
    officialPortalLabel: 'DHTE Arunachal Pradesh',
    secondaryPortalUrl: 'https://josaa.nic.in/',
    secondaryPortalLabel: 'JoSAA Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & Home State Planning Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Arunachal Pradesh admits via JoSAA/CSAB using JEE Main CRL rank with a 50% Home State quota. NERIST admits via NEE and JoSAA/CSAB, while state-nominated seats are coordinated by DHTE Arunachal Pradesh.',
    quotaSummary: '50% Home State quota at NIT Arunachal Pradesh; CSAB NEUT & APST reservation norms apply.',
    tieBreakerSummary: 'NTA JEE Main tie-break order: Mathematics NTA score, Physics NTA score, Chemistry NTA score, then lower negative/incorrect ratio.',
    candidatePoolEstimate: 1350000,
    defaultRank: 65000,
    defaultPercentile: 94.5,
    tierBenchmarks: { tier1MaxRank: 55000, tier2MaxRank: 140000, tier3MaxRank: 320000 },
  },
  {
    stateName: 'Assam',
    stateSlug: 'assam',
    examName: 'Assam CEE',
    shortExamCode: 'Assam CEE',
    conductingBody: 'Assam Science and Technology University (ASTU) & DTE Assam',
    officialPortalUrl: 'https://astu.ac.in/',
    officialPortalLabel: 'ASTU Official Portal',
    secondaryPortalUrl: 'https://dte.assam.gov.in/',
    secondaryPortalLabel: 'DTE Assam Counselling',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'Assam CEE Direct Merit Rank Formula',
    formulaEquation: 'Total Score (480) = (Correct × 4) − (Incorrect × 1) across 120 PCM MCQs',
    formulaExplanation:
      'Assam CEE is a single-paper 3-hour PCM entrance test (40 questions each in Physics, Chemistry, Mathematics). DTE Assam conducts centralized online counselling strictly using the ASTU CEE merit rank.',
    quotaSummary: 'Assam Permanent Resident Certificate (PRC) mandatory for state government engineering college seats (AEC, JEC, JIST, BBEC, etc.).',
    tieBreakerSummary: 'Higher marks in Mathematics, then Physics, then Chemistry, then Class 12 PCM aggregate, followed by date of birth.',
    candidatePoolEstimate: 35000,
    defaultRank: 1800,
    defaultPercentile: 94,
    tierBenchmarks: { tier1MaxRank: 1200, tier2MaxRank: 4500, tier3MaxRank: 16000 },
  },
  {
    stateName: 'Bihar',
    stateSlug: 'bihar',
    examName: 'BCECE UGEAC (via JEE Main)',
    shortExamCode: 'UGEAC',
    conductingBody: 'Bihar Combined Entrance Competitive Examination Board (BCECEB)',
    officialPortalUrl: 'https://bceceboard.bihar.gov.in/',
    officialPortalLabel: 'BCECEB Official Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'BCECE UGEAC JEE Main Merit List Model',
    formulaEquation: 'UGEAC State Merit Rank = Inter-se Merit from Valid JEE Main Paper-1 CRL Rank',
    formulaExplanation:
      'Bihar no longer conducts a separate state engineering entrance test for B.Tech. BCECEB prepares the UGEAC State Merit List directly from applicants’ JEE Main All-India CRL Ranks.',
    quotaSummary: 'Bihar domicile reservation rules apply along with 33% horizontal reservation for female candidates across state government engineering colleges.',
    tieBreakerSummary: 'Follows NTA JEE Main CRL ranking and BCECEB age/qualifying percentage rules for equal UGEAC state scores.',
    candidatePoolEstimate: 1350000,
    defaultRank: 95000,
    defaultPercentile: 92.5,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 180000, tier3MaxRank: 480000 },
  },
  {
    stateName: 'Chhattisgarh',
    stateSlug: 'chhattisgarh',
    examName: 'CG PET / JEE Main',
    shortExamCode: 'CG PET',
    conductingBody: 'CG Vyapam & Directorate of Technical Education (DTE), Raipur',
    officialPortalUrl: 'https://vyapamcg.cgstate.gov.in/',
    officialPortalLabel: 'CG Vyapam Portal',
    secondaryPortalUrl: 'https://cgdteraipur.cgstate.gov.in/',
    secondaryPortalLabel: 'CG DTE Counselling',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'CG PET Merit Rank Formula',
    formulaEquation: 'CG PET Score (150) = Correct PCM Answers (50 Physics + 50 Chemistry + 50 Maths, No Negative Marking)',
    formulaExplanation:
      'CG Vyapam prepares the CG PET merit rank from 150 objective PCM questions with zero negative marking. DTE Raipur conducts counselling primarily on CG PET ranks for state quota seats and JEE Main CRL for other-state quota.',
    quotaSummary: 'Chhattisgarh domicile quota covers state government and private engineering seats; NIT Raipur admits through JoSAA/CSAB.',
    tieBreakerSummary: 'Higher marks in Mathematics, then Physics, then Class 12 PCM percentage, then older candidate.',
    candidatePoolEstimate: 45000,
    defaultRank: 3500,
    defaultPercentile: 92,
    tierBenchmarks: { tier1MaxRank: 1800, tier2MaxRank: 8500, tier3MaxRank: 28000 },
  },
  {
    stateName: 'Goa',
    stateSlug: 'goa',
    examName: 'DTE Goa (via JEE Main)',
    shortExamCode: 'DTE Goa',
    conductingBody: 'Directorate of Technical Education (DTE), Goa',
    officialPortalUrl: 'https://dte.goa.gov.in/',
    officialPortalLabel: 'DTE Goa Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'DTE Goa JEE Main Merit Formula (GCET Discontinued)',
    formulaEquation: 'Goa State Merit Rank = Inter-se Merit of Valid JEE Main Paper-1 CRL Rank',
    formulaExplanation:
      'Goa discontinued the state-level GCET exam. DTE Goa prepares the centralized state engineering merit list solely using JEE Main Paper-1 ranks for GEC Farmagudi and aided/private engineering colleges in Goa.',
    quotaSummary: '10-year Goa residence / domicile criteria apply for General & reserved state-quota seats; BITS Goa uses BITSAT independently.',
    tieBreakerSummary: 'Higher JEE Main Mathematics score, then Physics, then Chemistry, then Class 12 PCM aggregate marks.',
    candidatePoolEstimate: 1350000,
    defaultRank: 110000,
    defaultPercentile: 91.5,
    tierBenchmarks: { tier1MaxRank: 40000, tier2MaxRank: 165000, tier3MaxRank: 420000 },
  },
  {
    stateName: 'Gujarat',
    stateSlug: 'gujarat',
    examName: 'GUJCET / ACPC Counselling',
    shortExamCode: 'GUJCET / ACPC',
    conductingBody: 'Admission Committee for Professional Courses (ACPC), Gujarat',
    officialPortalUrl: 'https://gujacpc.admissions.nic.in/',
    officialPortalLabel: 'ACPC Gujarat Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: false,
    requiresBoardPercent: true,
    formulaTitle: 'ACPC Gujarat 60:40 Merit List Formula',
    formulaEquation: 'ACPC Merit Marks = (0.60 × Class 12 PCM Theory %) + (0.40 × GUJCET Percentile)',
    formulaExplanation:
      'ACPC prepares Gujarat’s common engineering merit rank by assigning 60% weightage to normalized Class 12 Physics, Chemistry, and Mathematics theory marks and 40% weightage to the GUJCET Percentile Rank (PR).',
    quotaSummary: '95% of sanctioned intake in Gujarat degree engineering colleges is filled via ACPC (GUJCET + Board) and 5% via JEE Main All-India merit.',
    tieBreakerSummary: 'Higher Mathematics & Physics marks combined, then Mathematics & Chemistry combined, then Physics & Chemistry, then overall Class 12 PCM %.',
    candidatePoolEstimate: 135000,
    defaultRank: 8500,
    defaultPercentile: 91,
    tierBenchmarks: { tier1MaxRank: 4500, tier2MaxRank: 24000, tier3MaxRank: 95000 },
  },
  {
    stateName: 'Haryana',
    stateSlug: 'haryana',
    examName: 'HSTES Counselling (via JEE Main)',
    shortExamCode: 'HSTES',
    conductingBody: 'Haryana State Technical Education Society (HSTES)',
    officialPortalUrl: 'https://techadmissionshry.gov.in/',
    officialPortalLabel: 'HSTES Admissions Portal',
    secondaryPortalUrl: 'https://www.hstes.org.in/',
    secondaryPortalLabel: 'HSTES Official Info',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'HSTES Centralized JEE Main Merit Formula',
    formulaEquation: 'HSTES Inter-se Merit = JEE Main Paper-1 CRL Rank (Class 12 Merit for Vacant Seats)',
    formulaExplanation:
      'HSTES allots B.E./B.Tech seats across YMCA Faridabad, DCRUST Murthal, GJU Hisar, UIET Kurukshetra, and affiliated institutes strictly on JEE Main CRL Rank in main rounds.',
    quotaSummary: '85% Haryana State Quota (HOGC / SC / BC-A / BC-B / EWS / TFW) and 15% All-India Quota (AIC).',
    tieBreakerSummary: 'Follows JEE Main CRL rank; if tied on Class 12 fallback rounds, higher PCM percentage and older age prevail.',
    candidatePoolEstimate: 1350000,
    defaultRank: 85000,
    defaultPercentile: 93.5,
    tierBenchmarks: { tier1MaxRank: 42000, tier2MaxRank: 160000, tier3MaxRank: 480000 },
  },
  {
    stateName: 'Himachal Pradesh',
    stateSlug: 'himachal-pradesh',
    examName: 'HPCET / JEE Main Counselling',
    shortExamCode: 'HPCET / HPTU',
    conductingBody: 'Himachal Pradesh Technical University (HPTU), Hamirpur',
    officialPortalUrl: 'https://himtu.ac.in/',
    officialPortalLabel: 'HPTU Hamirpur Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'HPTU Dual Merit Channel (HPCET & JEE Main)',
    formulaEquation: '50% Intake via JEE Main Merit + 50% Intake via HPCET Score (600 Marks)',
    formulaExplanation:
      'HPTU conducts centralized B.Tech counselling allocating 50% seats based on JEE Main CRL and 50% based on HPCET (150 MCQs, +4/−1 marking across PCM). Vacant seats revert to Class 12 PCM merit.',
    quotaSummary: 'Himachal Pradesh domicile & Beti Hai Anmol / TFW reservations apply; NIT Hamirpur admits exclusively through JoSAA/CSAB.',
    tieBreakerSummary: 'Higher HPCET Mathematics score, then Physics score, then Class 12 PCM percentage, then older age.',
    candidatePoolEstimate: 25000,
    defaultRank: 2400,
    defaultPercentile: 90,
    tierBenchmarks: { tier1MaxRank: 1200, tier2MaxRank: 5500, tier3MaxRank: 18000 },
  },
  {
    stateName: 'Jharkhand',
    stateSlug: 'jharkhand',
    examName: 'JCECEB Counselling (via JEE Main)',
    shortExamCode: 'JCECEB',
    conductingBody: 'Jharkhand Combined Entrance Competitive Examination Board (JCECEB)',
    officialPortalUrl: 'https://jceceb.jharkhand.gov.in/',
    officialPortalLabel: 'JCECEB Official Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JCECEB State Merit List (CML) Formula',
    formulaEquation: 'Jharkhand State CML Rank = Valid JEE Main Paper-1 CRL Rank Order',
    formulaExplanation:
      'JCECEB prepares the Jharkhand State Common Merit List (CML) directly from applicants’ JEE Main CRL scores for BIT Sindri, state engineering colleges, and PPP/private institutions.',
    quotaSummary: 'Jharkhand local resident certificate required for State Quota & BC-I/BC-II/SC/ST/EWS reservations; NIT Jamshedpur & BIT Mesra admit via JoSAA/CSAB.',
    tieBreakerSummary: 'Follows NTA JEE Main CRL ranking; in equal-rank ties, Mathematics score and older date of birth decide.',
    candidatePoolEstimate: 1350000,
    defaultRank: 90000,
    defaultPercentile: 93,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 165000, tier3MaxRank: 460000 },
  },
  {
    stateName: 'Karnataka',
    stateSlug: 'karnataka',
    examName: 'KCET & COMEDK UGET',
    shortExamCode: 'KCET / COMEDK',
    conductingBody: 'Karnataka Examinations Authority (KEA) & COMEDK',
    officialPortalUrl: 'https://cetonline.karnataka.gov.in/kea/',
    officialPortalLabel: 'KEA Official Portal',
    secondaryPortalUrl: 'https://www.comedk.org/',
    secondaryPortalLabel: 'COMEDK UGET Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'KCET 50:50 Composite Formula & COMEDK Rank Mode',
    formulaEquation: 'KCET Merit = 50% KCET PCM Score (/180) + 50% Class 12 Board PCM Score (/300)',
    formulaExplanation:
      'KEA prepares Karnataka CET engineering ranks using equal 50:50 weightage between KCET PCM marks and II PUC / Class 12 PCM board marks. COMEDK UGET prepares a separate All-India merit rank purely from the 180-mark CBT.',
    quotaSummary: 'KEA provides General Merit (GM), Rural (15%), Kannada Medium (5%), HK Article 371(J), and category reservations (1, 2A, 2B, 3A, 3B, SC, ST).',
    tieBreakerSummary: 'Higher KCET Mathematics marks, then Physics marks, then Class 12 PCM percentage, then older candidate.',
    candidatePoolEstimate: 310000,
    defaultRank: 15000,
    defaultPercentile: 94,
    tierBenchmarks: { tier1MaxRank: 7500, tier2MaxRank: 38000, tier3MaxRank: 145000 },
    dedicatedPredictorHref: '/kcet-2026-predictor',
  },
  {
    stateName: 'Kerala',
    stateSlug: 'kerala',
    examName: 'KEAM',
    shortExamCode: 'KEAM',
    conductingBody: 'Commissioner for Entrance Examinations (CEE), Kerala',
    officialPortalUrl: 'https://cee.kerala.gov.in/',
    officialPortalLabel: 'CEE Kerala Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'KEAM 50:50 Engineering Index Formula (Out of 600)',
    formulaEquation: 'KEAM Index (600) = Normalized KEAM Score (300) + Standardized Plus Two PCM (300, 5:3:2 ratio)',
    formulaExplanation:
      'CEE Kerala combines the normalized KEAM CBT score (scaled to 300) with standardized Plus Two PCM marks (scaled to 300 in a 5:3:2 ratio: Maths 150, Physics 90, Chemistry 60) across Kerala HSE, CBSE, and ISC boards.',
    quotaSummary: 'Kerala nativity/domicile categories (SM, EZ, MU, BH, LA, DV, VK, KN, SC, ST) apply across government, aided, and self-financing colleges.',
    tieBreakerSummary: 'Higher normalized KEAM Mathematics score, then standardized Plus Two Mathematics, then Plus Two Physics, then older candidate.',
    candidatePoolEstimate: 115000,
    defaultRank: 7500,
    defaultPercentile: 93,
    tierBenchmarks: { tier1MaxRank: 4500, tier2MaxRank: 22000, tier3MaxRank: 75000 },
  },
  {
    stateName: 'Madhya Pradesh',
    stateSlug: 'madhya-pradesh',
    examName: 'MP DTE Counselling (via JEE Main)',
    shortExamCode: 'MP DTE',
    conductingBody: 'Directorate of Technical Education (DTE), Madhya Pradesh',
    officialPortalUrl: 'https://dte.mponline.gov.in/',
    officialPortalLabel: 'MP DTE Online Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'MP DTE Centralized JEE Main Merit Formula',
    formulaEquation: 'MP DTE Merit = JEE Main Paper-1 CRL Rank (Class 12 Merit in CLC/Vacant Rounds)',
    formulaExplanation:
      'MP DTE conducts centralized online B.Tech counselling for SGSITS Indore, IET DAVV, JEC Jabalpur, MITS Gwalior, and state/private colleges using JEE Main CRL ranks first, followed by qualifying exam merit.',
    quotaSummary: '90%+ seats reserved for MP domicile candidates in state government/aided colleges; TFW (Tuition Fee Waiver) and EWS seats included.',
    tieBreakerSummary: 'JEE Main CRL ranking prevails; for Class 12 qualifying merit rounds, higher PCM percentage and Mathematics marks decide.',
    candidatePoolEstimate: 1350000,
    defaultRank: 95000,
    defaultPercentile: 92.8,
    tierBenchmarks: { tier1MaxRank: 50000, tier2MaxRank: 185000, tier3MaxRank: 520000 },
  },
  {
    stateName: 'Maharashtra',
    stateSlug: 'maharashtra',
    examName: 'MHT-CET',
    shortExamCode: 'MHT-CET',
    conductingBody: 'State Common Entrance Test Cell, Maharashtra',
    officialPortalUrl: 'https://cetcell.mahacet.org/',
    officialPortalLabel: 'MAHACET Cell Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'MHT-CET Shift Normalization & State Merit Rank Model',
    formulaEquation: 'Percentile = 100 × (Candidates in shift with raw score ≤ yours) / Total in shift',
    formulaExplanation:
      'MHT-CET reports normalized PCM percentiles up to 7 decimal places. During CAP counselling, CET Cell assigns Maharashtra State Merit Ranks across ~4.25 lakh PCM applicants (Approx. Rank ≈ (1 − Percentile/100) × 425,000).',
    quotaSummary: '85% Maharashtra State (Home University 70% + Other Than Home University 30% in CAP) and 15% All-India Quota (filled via JEE Main / MHT-CET).',
    tieBreakerSummary: 'Higher MHT-CET Mathematics percentile, then Physics percentile, then Chemistry percentile, then HSC PCM percentage, then older age.',
    candidatePoolEstimate: 425000,
    defaultRank: 21000,
    defaultPercentile: 95,
    tierBenchmarks: { tier1MaxRank: 9500, tier2MaxRank: 48000, tier3MaxRank: 180000 },
  },
  {
    stateName: 'Manipur',
    stateSlug: 'manipur',
    examName: 'MTU / JoSAA & CSAB (via JEE Main)',
    shortExamCode: 'JEE Main / MTU',
    conductingBody: 'Manipur Technical University (MTU), JoSAA & CSAB',
    officialPortalUrl: 'https://mtu.ac.in/',
    officialPortalLabel: 'MTU Imphal Portal',
    secondaryPortalUrl: 'https://josaa.nic.in/',
    secondaryPortalLabel: 'JoSAA Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & State Quota Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Manipur and IIIT Manipur admit via JoSAA/CSAB using JEE Main CRL ranks. MTU and MIT Imphal prioritize JEE Main scores (with MTU entrance fallback for vacant seats).',
    quotaSummary: '50% Home State quota at NIT Manipur; Manipur state reservation & CSAB NEUT norms apply.',
    tieBreakerSummary: 'NTA JEE Main tie-break rules: Mathematics, Physics, Chemistry NTA scores, followed by lower incorrect answer ratio.',
    candidatePoolEstimate: 1350000,
    defaultRank: 75000,
    defaultPercentile: 94,
    tierBenchmarks: { tier1MaxRank: 65000, tier2MaxRank: 165000, tier3MaxRank: 380000 },
  },
  {
    stateName: 'Meghalaya',
    stateSlug: 'meghalaya',
    examName: 'Meghalaya DHTE / JoSAA & CSAB (via JEE Main)',
    shortExamCode: 'JEE Main / MCAP',
    conductingBody: 'Directorate of Higher & Technical Education, Meghalaya / JoSAA',
    officialPortalUrl: 'https://mcap.nic.in/',
    officialPortalLabel: 'Meghalaya Admission Portal',
    secondaryPortalUrl: 'https://csab.nic.in/',
    secondaryPortalLabel: 'CSAB NEUT Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & Home State Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Meghalaya and NEHU School of Technology admit through JoSAA/CSAB and JEE Main CRL ranks. Outside-state reserved engineering seats are coordinated via Meghalaya DHTE and CSAB NEUT.',
    quotaSummary: '50% Home State quota at NIT Meghalaya; Meghalaya state ST/reserved domicile quotas apply.',
    tieBreakerSummary: 'NTA JEE Main CRL tie-breaker order: Mathematics, Physics, Chemistry scores.',
    candidatePoolEstimate: 1350000,
    defaultRank: 75000,
    defaultPercentile: 94,
    tierBenchmarks: { tier1MaxRank: 60000, tier2MaxRank: 160000, tier3MaxRank: 360000 },
  },
  {
    stateName: 'Mizoram',
    stateSlug: 'mizoram',
    examName: 'Mizoram DHTE / JoSAA & MZUEEE (via JEE Main)',
    shortExamCode: 'JEE Main / DHTE',
    conductingBody: 'DHTE Mizoram, Mizoram University & JoSAA / CSAB',
    officialPortalUrl: 'https://dhte.mizoram.gov.in/',
    officialPortalLabel: 'DHTE Mizoram Portal',
    secondaryPortalUrl: 'https://csab.nic.in/',
    secondaryPortalLabel: 'CSAB NEUT Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & State Quota Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Mizoram admits via JoSAA/CSAB JEE Main CRL (50% Home State quota). Mizoram University accepts JEE Main & MZUEEE, while state-nominated seats are handled via DHTE Mizoram and CSAB NEUT.',
    quotaSummary: '50% Home State quota at NIT Mizoram; Mizoram tribal/state domicile reservation in DHTE & CSAB NEUT.',
    tieBreakerSummary: 'NTA JEE Main tie-break criteria apply for JoSAA/CSAB allotments.',
    candidatePoolEstimate: 1350000,
    defaultRank: 80000,
    defaultPercentile: 93.8,
    tierBenchmarks: { tier1MaxRank: 68000, tier2MaxRank: 170000, tier3MaxRank: 380000 },
  },
  {
    stateName: 'Nagaland',
    stateSlug: 'nagaland',
    examName: 'DTE Nagaland / JoSAA & CSAB (via JEE Main)',
    shortExamCode: 'JEE Main / DTE',
    conductingBody: 'Directorate of Technical Education (DTE), Nagaland & JoSAA',
    officialPortalUrl: 'https://dte.nagaland.gov.in/',
    officialPortalLabel: 'DTE Nagaland Portal',
    secondaryPortalUrl: 'https://csab.nic.in/',
    secondaryPortalLabel: 'CSAB NEUT Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & State Merit Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Nagaland seats are filled via JoSAA/CSAB using JEE Main CRL ranks (50% Home State quota). Nagaland University & CSAB NEUT nominations follow DTE Nagaland merit guidelines.',
    quotaSummary: '50% Home State quota at NIT Nagaland; Indigenous Inhabitant / Nagaland ST reservation norms apply.',
    tieBreakerSummary: 'NTA JEE Main CRL tie-break sequence applies across JoSAA/CSAB rounds.',
    candidatePoolEstimate: 1350000,
    defaultRank: 85000,
    defaultPercentile: 93.5,
    tierBenchmarks: { tier1MaxRank: 70000, tier2MaxRank: 180000, tier3MaxRank: 400000 },
  },
  {
    stateName: 'Odisha',
    stateSlug: 'odisha',
    examName: 'OJEE Counselling (via JEE Main)',
    shortExamCode: 'OJEE / JEE Main',
    conductingBody: 'Odisha Joint Entrance Examination (OJEE) Committee',
    officialPortalUrl: 'https://ojee.nic.in/',
    officialPortalLabel: 'OJEE Official Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'OJEE First-Year B.Tech JEE Main Merit Rule',
    formulaEquation: 'OJEE State Merit Rank = Valid JEE Main Paper-1 CRL Rank (Special OJEE for Vacant Seats)',
    formulaExplanation:
      'OJEE fills all regular first-year B.Tech seats across OUTR (CET) Bhubaneswar, VSSUT Burla, IGIT Sarang, and state/private colleges strictly using JEE Main CRL ranks. Special OJEE is held only for leftover vacant seats.',
    quotaSummary: '85% Odisha state resident quota in government & private colleges; green card, TFW, and EWS quotas apply.',
    tieBreakerSummary: 'Follows NTA JEE Main CRL ranking; Special OJEE uses PCM section scores when applicable.',
    candidatePoolEstimate: 1350000,
    defaultRank: 90000,
    defaultPercentile: 93,
    tierBenchmarks: { tier1MaxRank: 48000, tier2MaxRank: 175000, tier3MaxRank: 480000 },
  },
  {
    stateName: 'Punjab',
    stateSlug: 'punjab',
    examName: 'IKGPTU Centralized Counselling (via JEE Main)',
    shortExamCode: 'IKGPTU / PTU',
    conductingBody: 'I.K. Gujral Punjab Technical University (IKGPTU), Jalandhar',
    officialPortalUrl: 'https://counselling.ptu.ac.in/',
    officialPortalLabel: 'IKGPTU Counselling Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'IKGPTU JEE Main Merit Formula',
    formulaEquation: 'Round 1–2 Merit = JEE Main Paper-1 CRL Rank (Class 12 Merit in Subsequent Rounds)',
    formulaExplanation:
      'IKGPTU conducts centralized Punjab B.Tech counselling for IKGPTU, MRSPTU Bathinda, SBSSTC, BCET Gurdaspur, and affiliated colleges on JEE Main CRL Rank first, then Class 12 PCM merit.',
    quotaSummary: '85% Punjab resident quota and 15% Other States quota; PEC Chandigarh & NIT Jalandhar admit separately via JoSAA/JAC.',
    tieBreakerSummary: 'JEE Main CRL order in Round 1–2; Class 12 PCM aggregate and older age for qualifying-exam rounds.',
    candidatePoolEstimate: 1350000,
    defaultRank: 95000,
    defaultPercentile: 92.8,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 170000, tier3MaxRank: 490000 },
  },
  {
    stateName: 'Rajasthan',
    stateSlug: 'rajasthan',
    examName: 'REAP Counselling (via JEE Main / Class 12)',
    shortExamCode: 'REAP',
    conductingBody: 'Centre for Electronic Governance (CEG), Rajasthan / RTU Kota',
    officialPortalUrl: 'https://reaprajasthan.co.in/',
    officialPortalLabel: 'REAP Rajasthan Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'REAP Merit List Priority Model',
    formulaEquation: 'Priority 1: JEE Main CRL Rank (≈ (1 − Percentile/100) × 1,350,000); Priority 2: Class 12 PCM %',
    formulaExplanation:
      'REAP prepares two merit lists: first priority goes to candidates with valid JEE Main Paper-1 percentile/rank, followed by Class 12 PCM percentage/percentile applicants for remaining seats in RTU, MBM Jodhpur, CTAE, and private colleges.',
    quotaSummary: '85% Rajasthan domicile quota and 15% Out-of-State quota; MNIT Jaipur admits via JoSAA/CSAB and BITS Pilani via BITSAT.',
    tieBreakerSummary: 'Higher JEE Main percentile/rank; if tied in Class 12 merit, higher Mathematics marks then Physics marks.',
    candidatePoolEstimate: 1350000,
    defaultRank: 85000,
    defaultPercentile: 93.5,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 175000, tier3MaxRank: 500000 },
  },
  {
    stateName: 'Sikkim',
    stateSlug: 'sikkim',
    examName: 'Sikkim HRDD / JoSAA & CSAB (via JEE Main)',
    shortExamCode: 'JEE Main / HRDD',
    conductingBody: 'Education Department (HRDD), Govt of Sikkim & JoSAA / CSAB',
    officialPortalUrl: 'https://sikkim.gov.in/',
    officialPortalLabel: 'Govt of Sikkim Portal',
    secondaryPortalUrl: 'https://csab.nic.in/',
    secondaryPortalLabel: 'CSAB NEUT Portal',
    inputMode: 'percentile',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'JEE Main Percentile to CRL & Sikkim State Model',
    formulaEquation: 'Approx. CRL Rank ≈ (1 − Percentile / 100) × 1,350,000',
    formulaExplanation:
      'NIT Sikkim admits via JoSAA/CSAB JEE Main CRL (50% Home State quota). Sikkim Manipal Institute of Technology (SMIT) accepts JEE Main alongside its SMIT test, while state-nominated seats run through Sikkim HRDD & CSAB NEUT.',
    quotaSummary: '50% Home State quota at NIT Sikkim; Sikkim COI/SSC domicile & BL/ST/OBC state quota norms apply.',
    tieBreakerSummary: 'NTA JEE Main CRL tie-breaker criteria apply for JoSAA/CSAB and SMIT JEE Main seats.',
    candidatePoolEstimate: 1350000,
    defaultRank: 75000,
    defaultPercentile: 94,
    tierBenchmarks: { tier1MaxRank: 58000, tier2MaxRank: 160000, tier3MaxRank: 350000 },
  },
  {
    stateName: 'Tamil Nadu',
    stateSlug: 'tamil-nadu',
    examName: 'TNEA (Tamil Nadu Engineering Admissions)',
    shortExamCode: 'TNEA',
    conductingBody: 'Directorate of Technical Education (DoTE), Chennai',
    officialPortalUrl: 'https://www.tneaonline.org/',
    officialPortalLabel: 'TNEA Online Portal',
    inputMode: 'marks_200',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'TNEA Official 200-Mark Cutoff Formula',
    formulaEquation: 'TNEA Cutoff (200) = Mathematics (100) + Physics / 2 (50) + Chemistry / 2 (50)',
    formulaExplanation:
      'Tamil Nadu conducts engineering admissions purely on Class 12 (+2) PCM marks normalized to 200—no state entrance exam is held. Marks from CBSE/ISC and other boards are equated against TN State Board toppers.',
    quotaSummary: '69% Tamil Nadu state reservation (BC 26.5%, BCM 3.5%, MBC/DNC 20%, SC 15%, SCA 3%, ST 1%) + 31% Open Competition (OC) + 7.5% Govt School quota.',
    tieBreakerSummary: '1) Maths %, 2) Physics %, 3) 4th optional subject %, 4) Total +2 %, 5) Older Date of Birth, 6) 10-digit TNEA Random Number.',
    candidatePoolEstimate: 195000,
    defaultRank: 14000,
    defaultPercentile: 92,
    tierBenchmarks: { tier1MaxRank: 5500, tier2MaxRank: 35000, tier3MaxRank: 135000 },
  },
  {
    stateName: 'Telangana',
    stateSlug: 'telangana',
    examName: 'TG EAPCET (formerly TS EAMCET)',
    shortExamCode: 'TG EAPCET',
    conductingBody: 'TGCHE / JNTU Hyderabad',
    officialPortalUrl: 'https://tgeapcet.nic.in/',
    officialPortalLabel: 'TG EAPCET Counselling',
    secondaryPortalUrl: 'https://eapcet.tgche.ac.in/',
    secondaryPortalLabel: 'TGCHE Exam Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'TG EAPCET Normalized CBT Rank Formula',
    formulaEquation: 'TG EAPCET Rank = 100% Normalized TG EAPCET CBT Score (160 Marks, 25% IPE Suspended)',
    formulaExplanation:
      'Unlike earlier years, Telangana calculates TG EAPCET engineering ranks purely from normalized CBT marks (80 Maths + 40 Physics + 40 Chemistry, no negative marking) with 25% Intermediate weightage removed.',
    quotaSummary: '85% local-area reservation (OU/AU/SVU) + 15% unreserved; JNTUH, OU, CBIT, Vasavi, VNR VJIET & private colleges participate.',
    tieBreakerSummary: '1) Normalized EAPCET total marks, 2) EAPCET Mathematics marks, 3) Physics marks, 4) Qualifying aggregate %, 5) Older age.',
    candidatePoolEstimate: 240000,
    defaultRank: 16000,
    defaultPercentile: 93,
    tierBenchmarks: { tier1MaxRank: 6500, tier2MaxRank: 36000, tier3MaxRank: 140000 },
  },
  {
    stateName: 'Tripura',
    stateSlug: 'tripura',
    examName: 'TJEE / JEE Main',
    shortExamCode: 'TJEE / TBJEE',
    conductingBody: 'Tripura Board of Joint Entrance Examination (TBJEE)',
    officialPortalUrl: 'https://tbjee.tripura.gov.in/',
    officialPortalLabel: 'TBJEE Official Portal',
    secondaryPortalUrl: 'https://jeeonline.tripura.gov.in/',
    secondaryPortalLabel: 'TJEE Online Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'TJEE Group-A (PCM) Merit Rank Formula',
    formulaEquation: 'TJEE PCM Score = Physics + Chemistry + Mathematics Marks (Paper-wise +4/−1 Marking)',
    formulaExplanation:
      'TBJEE prepares the TJEE PCM merit list for Tripura Institute of Technology (TIT), Techno College Agartala, and state-nominated seats. NIT Agartala and IIIT Agartala admit separately via JoSAA/CSAB JEE Main.',
    quotaSummary: 'Permanent Resident of Tripura Certificate (PRTC) required for state quota seats; ST (31%), SC (17%), and UR reservations apply.',
    tieBreakerSummary: 'Higher combined marks in Physics & Chemistry, then Mathematics, then Physics, followed by older candidate.',
    candidatePoolEstimate: 6500,
    defaultRank: 650,
    defaultPercentile: 90,
    tierBenchmarks: { tier1MaxRank: 450, tier2MaxRank: 1800, tier3MaxRank: 5000 },
  },
  {
    stateName: 'Uttar Pradesh',
    stateSlug: 'uttar-pradesh',
    examName: 'UPTAC / AKTU Counselling (via JEE Main)',
    shortExamCode: 'UPTAC',
    conductingBody: 'Dr. A.P.J. Abdul Kalam Technical University (AKTU), Lucknow',
    officialPortalUrl: 'https://uptac.samarth.edu.in/',
    officialPortalLabel: 'UPTAC Counselling Portal',
    secondaryPortalUrl: 'https://aktu.ac.in/',
    secondaryPortalLabel: 'AKTU Official Site',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'UPTAC B.Tech JEE Main Merit Formula',
    formulaEquation: 'UPTAC Rank = Valid JEE Main Paper-1 CRL Rank (Class 12 / CUET for Vacant Seats)',
    formulaExplanation:
      'UPTAC allots B.Tech seats at IET Lucknow, KNIT Sultanpur, BIET Jhansi, MMMUT Gorakhpur, HBTU Kanpur (separate counselling via JEE Main), and AKTU-affiliated colleges using JEE Main CRL ranks.',
    quotaSummary: 'UP domicile / Class 12 from UP gets home-state priority; 20% All-India seats available in private AKTU colleges + 5% TFW.',
    tieBreakerSummary: 'Follows NTA JEE Main CRL ranking strictly across UPTAC rounds.',
    candidatePoolEstimate: 1350000,
    defaultRank: 85000,
    defaultPercentile: 93.5,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 175000, tier3MaxRank: 520000 },
  },
  {
    stateName: 'Uttarakhand',
    stateSlug: 'uttarakhand',
    examName: 'UTU Counselling (via JEE Main)',
    shortExamCode: 'UTU / UKTECH',
    conductingBody: 'Veer Madho Singh Bhandari Uttarakhand Technical University (VMSBUTU)',
    officialPortalUrl: 'https://uktech.ac.in/',
    officialPortalLabel: 'UTU Dehradun Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: true,
    formulaTitle: 'UTU Centralized JEE Main Merit Formula',
    formulaEquation: 'UTU Merit = JEE Main Paper-1 CRL Rank (Class 12 PCM Fallback in Spot Rounds)',
    formulaExplanation:
      'VMSBUTU conducts centralized online B.Tech counselling for GBPIET Pauri, BTKIT Dwarahat, THDC-IHET Tehri, WIT Dehradun, and state/private colleges primarily using JEE Main CRL ranks.',
    quotaSummary: 'Uttarakhand state domicile quotas (including Hill/Women/TFW horizontal reservations) apply; Pantnagar GBPUAT participates via state/JEE Main rules.',
    tieBreakerSummary: 'Follows JEE Main CRL order; Class 12 PCM percentage and older age apply in spot rounds.',
    candidatePoolEstimate: 1350000,
    defaultRank: 110000,
    defaultPercentile: 91.5,
    tierBenchmarks: { tier1MaxRank: 45000, tier2MaxRank: 185000, tier3MaxRank: 500000 },
  },
  {
    stateName: 'West Bengal',
    stateSlug: 'west-bengal',
    examName: 'WBJEE',
    shortExamCode: 'WBJEE',
    conductingBody: 'West Bengal Joint Entrance Examinations Board (WBJEEB)',
    officialPortalUrl: 'https://wbjeeb.nic.in/',
    officialPortalLabel: 'WBJEEB Official Portal',
    inputMode: 'rank',
    usesJeeMainAsPrimary: false,
    formulaTitle: 'WBJEE Direct GMR (General Merit Rank) Formula',
    formulaEquation: 'WBJEE Total (200) = Paper 1 Maths (100) + Paper 2 Physics & Chemistry (100) — No Normalization',
    formulaExplanation:
      'WBJEE is conducted in a single shift simultaneously for all candidates, so no shift normalization is required. GMR (General Merit Rank) is computed directly from total marks out of 200 across Paper 1 and Paper 2.',
    quotaSummary: 'West Bengal domicile required for 90%+ seats in Jadavpur University, Calcutta University, Kalyani GCE, and state govt colleges; 10% JEE Main seats in private colleges.',
    tieBreakerSummary: 'Fewer negative marks overall, then higher Maths marks, Physics marks, Chemistry marks, fewer negative marks in Maths/Physics, then older age.',
    candidatePoolEstimate: 140000,
    defaultRank: 6500,
    defaultPercentile: 95,
    tierBenchmarks: { tier1MaxRank: 3500, tier2MaxRank: 24000, tier3MaxRank: 95000 },
  },
];

export const STATE_EXAM_BY_SLUG: Record<string, StateExamConfig> = Object.fromEntries(
  STATE_EXAM_CONFIGS.map((cfg) => [cfg.stateSlug, cfg])
);

export const STATE_EXAM_BY_NAME: Record<string, StateExamConfig> = Object.fromEntries(
  STATE_EXAM_CONFIGS.map((cfg) => [cfg.stateName.toLowerCase(), cfg])
);

const CATEGORY_MULTIPLIER: Record<PredictorCategory, number> = {
  general: 1.0,
  obc_ews: 1.35,
  sc_st: 2.25,
};

/**
 * Converts Tamil Nadu TNEA 0–200 PCM cutoff score into a conservative planning rank band
 * based on historical ~1.95L applicant distributions.
 */
function estimateTneaRankRange(tneaScore: number): { min: number; max: number; median: number } {
  const bands = [
    { minScore: 198, maxScore: 200, rMin: 1, rMax: 650 },
    { minScore: 195, maxScore: 198, rMin: 651, rMax: 3200 },
    { minScore: 190, maxScore: 195, rMin: 3201, rMax: 9800 },
    { minScore: 185, maxScore: 190, rMin: 9801, rMax: 21000 },
    { minScore: 175, maxScore: 185, rMin: 21001, rMax: 44000 },
    { minScore: 160, maxScore: 175, rMin: 44001, rMax: 78000 },
    { minScore: 140, maxScore: 160, rMin: 78001, rMax: 120000 },
    { minScore: 110, maxScore: 140, rMin: 120001, rMax: 162000 },
    { minScore: 0, maxScore: 110, rMin: 162001, rMax: 195000 },
  ];
  const clamped = Math.min(200, Math.max(0, tneaScore));
  const band = bands.find((b) => clamped >= b.minScore) ?? bands[bands.length - 1];
  const span = Math.max(1, band.maxScore - band.minScore);
  const progress = (band.maxScore - clamped) / span;
  const median = Math.round(band.rMin + progress * (band.rMax - band.rMin));
  return { min: band.rMin, max: band.rMax, median };
}

function estimateRankFromPercentile(percentile: number, poolSize: number): { min: number; max: number; median: number } {
  const clamped = Math.min(99.99, Math.max(1, percentile));
  const median = Math.max(1, Math.round(((100 - clamped) / 100) * poolSize));
  const delta = Math.max(25, Math.round(median * 0.14));
  return {
    min: Math.max(1, median - delta),
    max: Math.min(poolSize, median + delta),
    median,
  };
}

function isJeeAdvancedOnly(college: PredictorCollegeSummary): boolean {
  return (
    college.institutionCategory === 'IIT' ||
    (college.admissionRoutes.includes('JA') && !college.admissionRoutes.includes('JM') && !college.admissionRoutes.includes('STATE'))
  );
}

function isSeparateOwnEntranceOnly(college: PredictorCollegeSummary): boolean {
  const routes = college.admissionRoutes;
  if (routes.length === 0) return false;
  const hasStateOrStandard = routes.some(
    (r) =>
      r === 'STATE' ||
      r.startsWith('KCET') ||
      r.startsWith('COMEDK') ||
      r === 'JM' ||
      r.includes('KEAM') ||
      r.includes('JEE Main')
  );
  return !hasStateOrStandard && routes.every((r) => r.startsWith('OWN:') || r === 'MERIT10');
}

function isJeeMainOnlyInStateCetState(college: PredictorCollegeSummary, config: StateExamConfig): boolean {
  if (config.usesJeeMainAsPrimary) return false;
  const routes = college.admissionRoutes;
  const hasStateRoute = routes.some(
    (r) => r === 'STATE' || r.startsWith('KCET') || r.startsWith('COMEDK') || r.includes('KEAM')
  );
  if (hasStateRoute) return false;
  return routes.includes('JM') || college.institutionCategory === 'NIT' || college.institutionCategory === 'NIT_NEW' || college.institutionCategory === 'IIIT_PPP';
}

function classifyCollegeTier(college: PredictorCollegeSummary): {
  tier: 1 | 2 | 3;
  tierLabel: string;
} {
  const nirf = college.nirfRank2025;
  const isIni =
    college.institutionCategory === 'NIT' ||
    college.institutionCategory === 'NIT_NEW' ||
    college.institutionCategory === 'IIIT_PPP' ||
    college.institutionCategory === 'INI_CENTRAL';
  const isGovt = college.type === 'GOVERNMENT' || college.institutionCategory === 'STATE' || college.institutionCategory === 'STATE_UNIV' || college.institutionCategory === 'CENTRAL_UNIV' || college.institutionCategory === 'CENTRAL_DEEMED' || college.institutionCategory === 'AIDED';

  if (isIni || (nirf !== null && nirf <= 50) || (college.rating !== null && college.rating >= 4.5)) {
    return { tier: 1, tierLabel: nirf ? `Tier 1 (NIRF #${nirf})` : 'Tier 1 (National / Flagship)' };
  }
  if (
    isGovt ||
    (nirf !== null && nirf <= 150) ||
    college.nirfBand2025 === '101-150' ||
    (college.rating !== null && college.rating >= 4.1)
  ) {
    return {
      tier: 2,
      tierLabel: isGovt ? 'Tier 2 (Govt / State Univ / Aided)' : 'Tier 2 (NIRF Ranked / Autonomous)',
    };
  }
  return { tier: 3, tierLabel: 'Tier 3 (State Private / Deemed)' };
}

function computePlanningCutoffRank(
  college: PredictorCollegeSummary,
  tier: 1 | 2 | 3,
  indexInTier: number,
  totalInTier: number,
  config: StateExamConfig,
  category: PredictorCategory
): number {
  const { tier1MaxRank, tier2MaxRank, tier3MaxRank } = config.tierBenchmarks;
  const catFactor = CATEGORY_MULTIPLIER[category];

  let baseMin: number;
  let baseMax: number;
  if (tier === 1) {
    baseMin = Math.max(50, Math.round(tier1MaxRank * 0.22));
    baseMax = tier1MaxRank;
  } else if (tier === 2) {
    baseMin = Math.max(tier1MaxRank + 1, Math.round(tier2MaxRank * 0.32));
    baseMax = tier2MaxRank;
  } else {
    baseMin = Math.max(tier2MaxRank + 1, Math.round(tier3MaxRank * 0.42));
    baseMax = tier3MaxRank;
  }

  // Spread colleges smoothly across the tier band using NIRF rank / rating ordering
  const ratio = totalInTier <= 1 ? 0.5 : indexInTier / (totalInTier - 1);
  const rawCutoff = baseMin + ratio * (baseMax - baseMin);
  // Slight preference for government / higher-rated institutions
  const nirfBonus = college.nirfRank2025 ? Math.min(1, college.nirfRank2025 / 150) : 0.85;
  const blended = rawCutoff * (0.85 + 0.15 * nirfBonus);
  return Math.max(50, Math.round(blended * catFactor));
}

export function predictStateExam(
  input: StateExamInput,
  stateColleges: PredictorCollegeSummary[]
): StatePredictionOutput {
  const config = STATE_EXAM_BY_SLUG[input.stateSlug] ?? STATE_EXAM_CONFIGS[0];
  const category: PredictorCategory = input.category ?? 'general';

  let computedMetricLabel = `${config.shortExamCode} Rank`;
  let computedMetricValue = '';
  let estimatedRankMin = config.defaultRank;
  let estimatedRankMax = config.defaultRank;
  let estimatedRankMedian = config.defaultRank;
  let formulaNote = '';

  if (config.inputMode === 'marks_200') {
    const m = Math.min(100, Math.max(0, Number.isFinite(input.mathsMarks) ? input.mathsMarks! : 88));
    const p = Math.min(100, Math.max(0, Number.isFinite(input.physicsMarks) ? input.physicsMarks! : 86));
    const c = Math.min(100, Math.max(0, Number.isFinite(input.chemistryMarks) ? input.chemistryMarks! : 84));
    const tneaScore = Number((m + p / 2 + c / 2).toFixed(2));
    const range = estimateTneaRankRange(tneaScore);
    estimatedRankMin = range.min;
    estimatedRankMax = range.max;
    estimatedRankMedian = range.median;
    computedMetricLabel = 'TNEA Cutoff Score';
    computedMetricValue = `${tneaScore.toFixed(2)} / 200`;
    formulaNote = `${m.toFixed(0)} (Maths) + ${(p / 2).toFixed(1)} (Physics/2) + ${(c / 2).toFixed(1)} (Chemistry/2) = ${tneaScore.toFixed(2)} / 200`;
  } else if (config.inputMode === 'percentile') {
    const pct = Math.min(99.99, Math.max(1, Number.isFinite(input.percentile) ? input.percentile! : config.defaultPercentile));
    if (config.requiresBoardPercent) {
      const board = Math.min(100, Math.max(35, Number.isFinite(input.boardPercent) ? input.boardPercent! : 84));
      const meritScore = Number((0.6 * board + 0.4 * pct).toFixed(2));
      const range = estimateRankFromPercentile(meritScore, config.candidatePoolEstimate);
      estimatedRankMin = range.min;
      estimatedRankMax = range.max;
      estimatedRankMedian = range.median;
      computedMetricLabel = 'ACPC Merit Score';
      computedMetricValue = `${meritScore.toFixed(2)} / 100`;
      formulaNote = `(0.60 × ${board.toFixed(1)}% Board PCM) + (0.40 × ${pct.toFixed(2)} GUJCET %ile) = ${meritScore.toFixed(2)}`;
    } else {
      const range = estimateRankFromPercentile(pct, config.candidatePoolEstimate);
      estimatedRankMin = range.min;
      estimatedRankMax = range.max;
      estimatedRankMedian = range.median;
      computedMetricLabel = `${config.shortExamCode} Percentile`;
      computedMetricValue = `${pct.toFixed(2)} %ile`;
      formulaNote = `(1 − ${pct.toFixed(2)} / 100) × ${config.candidatePoolEstimate.toLocaleString()} ≈ Rank ${estimatedRankMedian.toLocaleString()}`;
    }
  } else {
    const enteredRank = Math.max(1, Math.round(Number.isFinite(input.rank) && input.rank! > 0 ? input.rank! : config.defaultRank));
    estimatedRankMin = enteredRank;
    estimatedRankMax = enteredRank;
    estimatedRankMedian = enteredRank;
    computedMetricLabel = `${config.shortExamCode} Rank`;
    computedMetricValue = `#${enteredRank.toLocaleString()}`;
    formulaNote = `Direct rank-based planning estimate for ${config.shortExamCode} Rank ${enteredRank.toLocaleString()}.`;
  }

  const eligible: PredictorCollegeSummary[] = [];
  const separatePathways: SeparatePathwayCollege[] = [];

  for (const college of stateColleges) {
    if (isJeeAdvancedOnly(college)) {
      separatePathways.push({
        college,
        pathwayLabel: 'JEE Advanced (JoSAA)',
        detailNote: 'Admission strictly via JEE Advanced All-India Rank through JoSAA counselling (not state CET).',
      });
      continue;
    }
    if (isJeeMainOnlyInStateCetState(college, config)) {
      separatePathways.push({
        college,
        pathwayLabel: 'JEE Main (JoSAA / CSAB)',
        detailNote: `Central institute admitting via JEE Main CRL + 50% Home State quota (separate from ${config.shortExamCode}).`,
      });
      continue;
    }
    if (isSeparateOwnEntranceOnly(college)) {
      const labels = college.entranceExams.map((e) => e.exam).join(', ') || college.admissionRoutes.join(', ');
      separatePathways.push({
        college,
        pathwayLabel: 'Institute Entrance Exam',
        detailNote: `Admits via its own test/merit route (${labels}) rather than ${config.shortExamCode}.`,
      });
      continue;
    }
    eligible.push(college);
  }

  // Sort eligible colleges by quality proxy (NIRF rank ascending, then rating descending, then Government first)
  const sortedEligible = [...eligible].sort((a, b) => {
    const nirfA = a.nirfRank2025 ?? 9999;
    const nirfB = b.nirfRank2025 ?? 9999;
    if (nirfA !== nirfB) return nirfA - nirfB;
    const ratingA = a.rating ?? 0;
    const ratingB = b.rating ?? 0;
    if (ratingB !== ratingA) return ratingB - ratingA;
    if (a.type === 'GOVERNMENT' && b.type !== 'GOVERNMENT') return -1;
    if (b.type === 'GOVERNMENT' && a.type !== 'GOVERNMENT') return 1;
    return a.name.localeCompare(b.name);
  });

  const tiered = sortedEligible.map((college) => ({
    college,
    ...classifyCollegeTier(college),
  }));

  const tierGroups: Record<1 | 2 | 3, typeof tiered> = {
    1: tiered.filter((item) => item.tier === 1),
    2: tiered.filter((item) => item.tier === 2),
    3: tiered.filter((item) => item.tier === 3),
  };

  const recommendations: CollegeMatchRecommendation[] = [];

  for (const tierKey of [1, 2, 3] as const) {
    const group = tierGroups[tierKey];
    group.forEach((item, index) => {
      const estimatedCutoffRank = computePlanningCutoffRank(
        item.college,
        tierKey,
        index,
        group.length,
        config,
        category
      );

      let band: PredictorBand;
      let matchReason: string;
      if (estimatedRankMedian <= estimatedCutoffRank * 0.8) {
        band = 'Safe';
        matchReason = `Estimated rank (~${estimatedRankMedian.toLocaleString()}) sits comfortably below the ${item.tierLabel} planning benchmark (~${estimatedCutoffRank.toLocaleString()}).`;
      } else if (estimatedRankMedian <= estimatedCutoffRank * 1.18) {
        band = 'Target';
        matchReason = `Estimated rank (~${estimatedRankMedian.toLocaleString()}) aligns closely with the ${item.tierLabel} planning benchmark (~${estimatedCutoffRank.toLocaleString()}).`;
      } else {
        band = 'Reach';
        matchReason = `Ambitious relative to the ${item.tierLabel} planning benchmark (~${estimatedCutoffRank.toLocaleString()}); consider as a higher-preference choice.`;
      }

      const channel = item.college.entranceExams?.[0]?.exam || config.examName;
      recommendations.push({
        college: item.college,
        band,
        tierLabel: item.tierLabel,
        admissionChannelNote: channel,
        estimatedCutoffRank,
        matchReason,
      });
    });
  }

  // Order recommendations: Safe -> Target -> Reach, then NIRF/rating
  const bandOrder: Record<PredictorBand, number> = { Safe: 0, Target: 1, Reach: 2 };
  recommendations.sort((a, b) => {
    const diff = bandOrder[a.band] - bandOrder[b.band];
    if (diff !== 0) return diff;
    const nirfA = a.college.nirfRank2025 ?? 9999;
    const nirfB = b.college.nirfRank2025 ?? 9999;
    if (nirfA !== nirfB) return nirfA - nirfB;
    return (b.college.rating ?? 0) - (a.college.rating ?? 0);
  });

  return {
    config,
    computedMetricLabel,
    computedMetricValue,
    estimatedRankMin,
    estimatedRankMax,
    estimatedRankMedian,
    formulaNote,
    recommendations,
    separatePathways,
  };
}
