import type { CutoffRecord, ExamConfig } from './types';

/** No exam rules or cutoff numbers are guessed by this template. */
export const PENDING_EXAM_CONFIG: ExamConfig = {
  id: 'new-exam', name: 'Other state exams', source_url: null, data_year: null,
  last_verified_at: null, confidence: 'unverified', status: 'pending_verification',
  normalization: null, categories: [], defaultCategory: '', categoryFallbacks: {},
  rounds: null, tieBreakers: null, rankBands: [], quotas: {}, bands: [], recommendationOrder: 'band-then-rating',
};
export const PENDING_EXAM_CUTOFFS: CutoffRecord[] = [];
