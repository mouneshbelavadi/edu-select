import type { CutoffRecord, ExamConfig, ExamInput, ExamPrediction } from './types';

export const ESTIMATE_NOTICE = 'Safe / Target / Reach are estimates based on stored past data, not admission guarantees. Unverified data and model assumptions may be inaccurate. Confirm current rules and cutoffs on the official portal.';

export function predictExam<T extends CutoffRecord>(config: ExamConfig, dataset: readonly T[], input: ExamInput): ExamPrediction<T> {
  const base = { category: input.category, quota: input.quota || 'general', percentages: {}, compositeScore: null, estimatedRankMin: null, estimatedRankMax: null, predictedRankMedian: null, recommendations: [] };
  if (!config.normalization || dataset.length === 0) {
    return { ...base, status: 'data_coming', message: 'Data coming. Not yet verified, check the official site.' };
  }
  const percentages: Record<string, number> = {};
  let compositeScore: number | null = null;
  let estimatedRankMin: number;
  let estimatedRankMax: number;
  let predictedRankMedian: number;
  if (config.normalization.kind === 'rank') {
    if (!Number.isSafeInteger(input.rank) || input.rank! < 1) throw new Error('Enter a positive whole-number rank.');
    estimatedRankMin = estimatedRankMax = predictedRankMedian = input.rank!;
  } else {
    let weightedScore = 0;
    for (const group of config.normalization.groups) {
      const marks = input.scores?.[group.key];
      if (!marks?.length || marks.some(mark => !Number.isFinite(mark))) throw new Error(`Enter valid marks for ${group.key}.`);
      const total = Math.min(group.maximum, Math.max(0, marks.reduce((sum, mark) => sum + mark, 0)));
      percentages[group.key] = (total / group.maximum) * 100;
      weightedScore += percentages[group.key] * group.weight;
    }
    compositeScore = Number(weightedScore.toFixed(2));
    const rankBand = config.rankBands.find(band => compositeScore! >= band.minimumScore);
    if (!rankBand) throw new Error('The exam configuration does not cover this score.');
    estimatedRankMin = rankBand.rankMin;
    estimatedRankMax = rankBand.rankMax;
    predictedRankMedian = Math.round(rankBand.rankMin + ((rankBand.upperScore - Math.max(rankBand.scoreFloor ?? compositeScore, compositeScore)) / rankBand.scoreSpan) * (rankBand.rankMax - rankBand.rankMin));
  }
  const category = input.category || config.defaultCategory;
  const quota = config.quotas[input.quota || 'general'];
  const recommendations: ExamPrediction<T>['recommendations'] = [];
  for (const college of dataset) {
    if (input.preferredBranches?.length && !input.preferredBranches.includes(college.branchCode)) continue;
    const keys = [category, ...(config.categoryFallbacks[category] || []), config.defaultCategory];
    const rawCutoff = keys.map(key => college.cutoffs[key]).find(value => value !== undefined);
    if (rawCutoff === undefined || !Number.isFinite(rawCutoff) || rawCutoff <= 0) continue;
    const effectiveCutoff = quota && quota.multiplier !== 1 ? Math.round(rawCutoff * quota.multiplier) : rawCutoff;
    const band = config.bands.find(item => predictedRankMedian <= effectiveCutoff * item.multiplier);
    if (!band) continue;
    const values: Record<string, string> = { rank: predictedRankMedian.toLocaleString(), category, cutoff: rawCutoff.toLocaleString(), quota: quota?.label || '' };
    recommendations.push({ college, cutoff: rawCutoff, band: band.band, matchReason: band.reason.replace(/\{(rank|category|cutoff|quota)\}/g, (_, key: string) => values[key]) });
  }
  recommendations.sort((a, b) => config.bands.findIndex(item => item.band === a.band) - config.bands.findIndex(item => item.band === b.band) || b.college.rating - a.college.rating);
  return { status: 'ready', message: ESTIMATE_NOTICE, compositeScore, percentages: Object.fromEntries(Object.entries(percentages).map(([key, value]) => [key, Number(value.toFixed(2))])), estimatedRankMin, estimatedRankMax, predictedRankMedian, category: input.category, quota: input.quota || 'general', recommendations };
}
