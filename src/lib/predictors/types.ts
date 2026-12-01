import type { Provenance } from '@/types/provenance';

export type PredictionBand = 'Safe' | 'Target' | 'Reach';
export interface CutoffRecord extends Partial<Provenance> {
  branchCode: string;
  rating: number;
  cutoffs: Record<string, number | undefined>;
}
export interface ExamConfig extends Provenance {
  id: string;
  name: string;
  normalization: { kind: 'weighted-score'; groups: { key: string; maximum: number; weight: number }[] } | { kind: 'rank' } | null;
  categories: string[];
  defaultCategory: string;
  categoryFallbacks: Record<string, string[]>;
  rounds: string[] | null;
  /** Official equal-score tie-breaking rules, not recommendation ordering. */
  tieBreakers: string[] | null;
  rankBands: { minimumScore: number; upperScore: number; scoreSpan: number; rankMin: number; rankMax: number; scoreFloor?: number }[];
  quotas: Record<string, { multiplier: number; label: string }>;
  bands: { band: PredictionBand; multiplier: number; reason: string }[];
  recommendationOrder: 'band-then-rating';
}
export interface ExamInput {
  scores?: Record<string, number[]>;
  rank?: number;
  category: string;
  quota?: string;
  preferredBranches?: string[];
}
export interface ExamPrediction<T extends CutoffRecord> {
  status: 'ready' | 'data_coming';
  message: string;
  compositeScore: number | null;
  percentages: Record<string, number>;
  estimatedRankMin: number | null;
  estimatedRankMax: number | null;
  predictedRankMedian: number | null;
  category: string;
  quota: string;
  recommendations: { college: T; cutoff: number; band: PredictionBand; matchReason: string }[];
}
