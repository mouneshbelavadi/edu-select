import type { ExamConfig } from './types';

/** Compatibility model copied from the existing implementation; these heuristics are NOT verified admission rules. */
export const KCET_CONFIG: ExamConfig = {
  id: 'kcet-2026', name: 'KCET',
  source_url: null, data_year: null, last_verified_at: null, confidence: 'unverified', status: 'pending_verification',
  normalization: { kind: 'weighted-score', groups: [{ key: 'kcet', maximum: 180, weight: 0.5 }, { key: 'board', maximum: 300, weight: 0.5 }] },
  categories: ['GM', '1', '2A', '2B', '3A', '3B', 'SC', 'ST'], defaultCategory: 'GM', categoryFallbacks: { '1': ['2A'] },
  rounds: null, tieBreakers: null,
  rankBands: [
    { minimumScore: 96, upperScore: 100, scoreSpan: 4, rankMin: 1, rankMax: 350 },
    { minimumScore: 92, upperScore: 96, scoreSpan: 4, rankMin: 351, rankMax: 1200 },
    { minimumScore: 88, upperScore: 92, scoreSpan: 4, rankMin: 1201, rankMax: 2800 },
    { minimumScore: 83, upperScore: 88, scoreSpan: 5, rankMin: 2801, rankMax: 5500 },
    { minimumScore: 78, upperScore: 83, scoreSpan: 5, rankMin: 5501, rankMax: 9800 },
    { minimumScore: 72, upperScore: 78, scoreSpan: 6, rankMin: 9801, rankMax: 17500 },
    { minimumScore: 66, upperScore: 72, scoreSpan: 6, rankMin: 17501, rankMax: 28000 },
    { minimumScore: 60, upperScore: 66, scoreSpan: 6, rankMin: 28001, rankMax: 44000 },
    { minimumScore: 54, upperScore: 60, scoreSpan: 6, rankMin: 44001, rankMax: 65000 },
    { minimumScore: 48, upperScore: 54, scoreSpan: 6, rankMin: 65001, rankMax: 92000 },
    { minimumScore: 0, upperScore: 48, scoreSpan: 28, rankMin: 92001, rankMax: 145000, scoreFloor: 20 },
  ],
  quotas: { general: { multiplier: 1, label: '' }, rural: { multiplier: 1.08, label: ' (Rural Quota 15%)' }, kannada: { multiplier: 1.08, label: ' (Kannada Medium Quota 5%)' } },
  bands: [
    { band: 'Safe', multiplier: 0.85, reason: 'Your estimated rank (~{rank}) is comfortably within the previous year {category} closing cutoff ({cutoff}){quota}.' },
    { band: 'Target', multiplier: 1.12, reason: 'Your estimated rank (~{rank}) is competitive with the {category} cutoff ({cutoff}){quota}. High chance in Round 2 or Extended Round.' },
    { band: 'Reach', multiplier: 1.35, reason: 'Your estimated rank is ambitious compared to the closing rank ({cutoff}){quota}. Worth adding in Round 1 option entry.' },
  ],
  recommendationOrder: 'band-then-rating',
};
