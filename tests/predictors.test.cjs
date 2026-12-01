const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./load-ts.cjs');
const old = loadTs('tests/fixtures/kcetLegacy.ts');
const current = loadTs('src/lib/kcetPredictor.ts');
const { predictExam } = loadTs('src/lib/predictors/engine.ts');
const { KCET_CONFIG } = loadTs('src/lib/predictors/kcet.ts');
const { PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS } = loadTs('src/lib/predictors/pending.ts');

test('KCET adapter matches frozen legacy outputs across thresholds, categories, quotas and branches', () => {
  let cases = 0;
  const scores = [0, 20, 100, -5, 110, ...[48, 54, 60, 66, 72, 78, 83, 88, 92, 96].flatMap(n => [n - 0.01, n, n + 0.01])];
  for (const score of scores) for (const category of KCET_CONFIG.categories) for (const quota of [undefined, 'general', 'rural', 'kannada']) for (const preferredBranches of [undefined, [], ['CSE'], ['ECE', 'ME'], ['NO_SUCH_BRANCH']]) {
    const input = { physicsKCET: score * 0.6, chemistryKCET: score * 0.6, mathsKCET: score * 0.6, physicsBoard: score, chemistryBoard: score, mathsBoard: score, category, quota, preferredBranches };
    assert.deepEqual(current.calculateKCET2026Prediction(input), old.calculateKCET2026Prediction(input), JSON.stringify(input));
    cases++;
  }
  assert.equal(cases, 5600);
  // Unequal group scores catch premature rounding and weighting changes.
  for (let i = 0; i < 100; i++) {
    const input = { physicsKCET: i % 61, chemistryKCET: (i * 7) % 61, mathsKCET: (i * 13) % 61, physicsBoard: (i * 17) % 101, chemistryBoard: (i * 19) % 101, mathsBoard: (i * 23) % 101, category: '1' };
    assert.deepEqual(current.calculateKCET2026Prediction(input), old.calculateKCET2026Prediction(input));
  }
});

test('generic rank-input exam uses configured bands, category fallback, stable ordering and branch filter', () => {
  // Synthetic test fixture, never served as admissions data.
  const config = { ...KCET_CONFIG, normalization: { kind: 'rank' } };
  const dataset = [
    { branchCode: 'A', rating: 5, cutoffs: { GM: 100, '2A': 200 } },
    { branchCode: 'B', rating: 1, cutoffs: { GM: 200 } },
  ];
  assert.deepEqual(predictExam(config, dataset, { rank: 85, category: 'GM' }).recommendations.map(x => x.band), ['Safe', 'Safe']);
  for (const [rank, expected] of [[85, 'Safe'], [86, 'Target'], [112, 'Target'], [113, 'Reach'], [135, 'Reach']]) {
    assert.equal(predictExam(config, dataset, { rank, category: 'GM', preferredBranches: ['A'] }).recommendations[0].band, expected);
  }
  assert.equal(predictExam(config, dataset, { rank: 136, category: 'GM', preferredBranches: ['A'] }).recommendations.length, 0);
  assert.equal(predictExam(config, dataset, { rank: 150, category: '1', preferredBranches: ['A'] }).recommendations[0].cutoff, 200);
  assert.throws(() => predictExam(config, dataset, { rank: NaN, category: 'GM' }));
});

test('pending configs and empty datasets produce no prediction', () => {
  for (const [config, data] of [[PENDING_EXAM_CONFIG, PENDING_EXAM_CUTOFFS], [KCET_CONFIG, []]]) {
    const result = predictExam(config, data, { category: 'GM' });
    assert.equal(result.status, 'data_coming');
    assert.equal(result.predictedRankMedian, null);
    assert.deepEqual(result.recommendations, []);
  }
});
