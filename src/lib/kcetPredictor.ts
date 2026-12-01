import kcet2026CutoffsJson from '@/data/cutoffs/karnataka-kcet-2026.json';

export interface KCETInput {
  physicsKCET: number; // 0 - 60
  chemistryKCET: number; // 0 - 60
  mathsKCET: number; // 0 - 60
  physicsBoard: number; // 0 - 100
  chemistryBoard: number; // 0 - 100
  mathsBoard: number; // 0 - 100
  category: 'GM' | '1' | '2A' | '2B' | '3A' | '3B' | 'SC' | 'ST';
  quota?: 'general' | 'rural' | 'kannada';
  preferredBranches?: string[];
}

import type { Provenance } from '@/types/provenance';

export interface CollegeCutoff extends Partial<Provenance> {
  collegeCode?: string;
  vtuCode?: string;
  collegeName: string;
  collegeSlug: string;
  location: string;
  city?: string;
  type: 'Government' | 'Private' | 'Autonomous' | 'Deemed' | string;
  rating: number;
  branch: string;
  branchCode: string;
  cutoffs: {
    GM: number;
    '1'?: number;
    '2A': number;
    '2B': number;
    '3A': number;
    '3B': number;
    SC: number;
    ST: number;
  };
  feesPerYear: number;
  avgPackageLPA: number;
  gmClosingRank2026?: number;
  source?: string;
}

export interface PredictionResult {
  compositeScore: number; // out of 100
  kcetPercentage: number;
  boardPercentage: number;
  estimatedRankMin: number;
  estimatedRankMax: number;
  predictedRankMedian: number;
  category: string;
  quota: string;
  recommendations: {
    college: CollegeCutoff;
    cutoff: number;
    chance: 'High Chance' | 'Moderate Chance' | 'Dream / Ambitious';
    chanceColor: 'green' | 'amber' | 'purple';
    matchReason: string;
  }[];
}

// Legacy dataset retained unchanged; source provenance remains unverified.
export const KARNATAKA_COLLEGES_CUTOFFS: CollegeCutoff[] = kcet2026CutoffsJson as CollegeCutoff[];

import { predictExam } from '@/lib/predictors/engine';
import { KCET_CONFIG } from '@/lib/predictors/kcet';
import type { PredictionBand } from '@/lib/predictors/types';

export function predictionBand(chance: PredictionResult['recommendations'][number]['chance']): PredictionBand {
  return chance === 'High Chance' ? 'Safe' : chance === 'Moderate Chance' ? 'Target' : 'Reach';
}

/** Compatibility adapter: retains the legacy public shape and every valid-input result. */
export function calculateKCET2026Prediction(input: KCETInput): PredictionResult {
  const result = predictExam(KCET_CONFIG, KARNATAKA_COLLEGES_CUTOFFS, {
    scores: { kcet: [input.physicsKCET, input.chemistryKCET, input.mathsKCET], board: [input.physicsBoard, input.chemistryBoard, input.mathsBoard] },
    category: input.category, quota: input.quota, preferredBranches: input.preferredBranches,
  });
  const legacy = {
    Safe: { chance: 'High Chance', chanceColor: 'green' },
    Target: { chance: 'Moderate Chance', chanceColor: 'amber' },
    Reach: { chance: 'Dream / Ambitious', chanceColor: 'purple' },
  } as const;
  return {
    compositeScore: result.compositeScore!, kcetPercentage: result.percentages.kcet,
    boardPercentage: result.percentages.board, estimatedRankMin: result.estimatedRankMin!,
    estimatedRankMax: result.estimatedRankMax!, predictedRankMedian: result.predictedRankMedian!,
    category: result.category, quota: result.quota,
    recommendations: result.recommendations.map(({ college, cutoff, band, matchReason }) => ({ college, cutoff, ...legacy[band], matchReason })),
  };
}
