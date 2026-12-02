const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./load-ts.cjs');
const { calculateCost, formatINR } = loadTs('src/lib/cost/calculate.ts');
const { exportCalendar, filterCalendar } = loadTs('src/lib/calendar.ts');
const { matchDocuments } = loadTs('src/lib/documentChecklist.ts');
const { matchScholarships } = loadTs('src/lib/scholarshipMatcher.ts');
const { scholarshipSchema } = loadTs('src/types/scholarship.ts');
const { calendarSchema } = loadTs('src/types/stateProfile.ts');
const input = { tuition: 100000, hostel: 30000, mess: 24000, travel: 6000, books: 10000, years: 4, scholarship: 20000, loanShare: 50, annualInterest: 10, repaymentYears: 5 };
test('cost includes living costs, annual scholarship, contribution and reducing-balance EMI', () => {
  const out = calculateCost(input);
  assert.equal(out.yearlyGross, 170000); assert.equal(out.yearlyNet, 150000); assert.equal(out.total, 600000); assert.equal(out.loanPrincipal, 300000);
  assert.ok(Math.abs(out.emi - 6374.1134) < 0.01); assert.ok(Math.abs(out.totalInterest - 82446.8035) < 0.02);
  assert.equal(out.ownContribution + out.loanPrincipal, out.total);
  assert.equal(out.costIncludingInterest, out.total + out.totalInterest);
  assert.equal(formatINR(1234567), '₹12,34,567.00');
});
test('zero interest, zero borrowing, full scholarship and tiny rates stay finite', () => {
  const zeroRate = calculateCost({ ...input, annualInterest: 0 }); assert.equal(zeroRate.emi, 5000); assert.equal(zeroRate.totalInterest, 0);
  assert.equal(calculateCost({ ...input, loanShare: 0 }).emi, 0);
  assert.equal(calculateCost({ ...input, scholarship: 200000 }).total, 0);
  assert.ok(Math.abs(calculateCost({ ...input, annualInterest: 1e-12 }).emi - 5000) < 1e-6);
});
test('cost rejects non-finite, missing, negative and out-of-range input', () => {
  for (const change of [{ tuition: undefined }, { tuition: NaN }, { tuition: Infinity }, { hostel: -1 }, { years: 0 }, { years: 2.5 }, { loanShare: 101 }, { annualInterest: 101 }, { repaymentYears: 31 }]) assert.throws(() => calculateCost({ ...input, ...change }), RangeError);
});
const events = calendarSchema.array().parse(require('../src/data/calendar/national.json'));
test('calendar filters preserve national events; ICS excludes pending entries and has exclusive end dates', () => {
  assert.equal(filterCalendar(events, { state: 'karnataka', exam: 'JEE Main' }).length, 8);
  assert.equal(filterCalendar(events, { stream: 'medical' }).length, 2);
  const ics = exportCalendar(events, new Date('2026-12-01T00:00:00Z'));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 8); assert.ok(ics.includes('DTSTART;VALUE=DATE:20270120')); assert.ok(ics.includes('DTEND;VALUE=DATE:20270121'));
  assert.equal(ics.includes('next admissions schedule'), false);
  const escaped = exportCalendar([{ ...events[0], title: 'Hello, test;\nBEGIN:BAD ' + 'ಕ'.repeat(80) }]);
  for (const line of escaped.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.ok(escaped.includes('Hello\\, test\\;\\nBEGIN:BAD')); assert.equal(escaped.includes('\r\nBEGIN:BAD'), false);
});
test('checklists require verified applicability; pending is never interpreted as all', () => {
  // Synthetic test fixture only, never published as a requirement.
  const document = { id: 'fixture', status: 'verified', confidence: 'official', categories: ['SC'], exams: ['KCET'], courses: ['engineering'] };
  assert.equal(matchDocuments([document], { category: 'SC', exam: 'kcet', course: 'engineering' }).length, 1);
  assert.equal(matchDocuments([document], { category: 'General', exam: 'KCET', course: 'engineering' }).length, 0);
  assert.equal(matchDocuments([{ ...document, status: 'pending_verification' }], { category: 'SC', exam: 'KCET', course: 'engineering' }).length, 0);
});
const schemes = scholarshipSchema.array().parse([
  ...require('../src/data/scholarships/central.json'),
  ...require('../src/data/scholarships/karnataka.json'),
  ...require('../src/data/scholarships/states.json'),
]);
test('scholarships filter known restrictions, retain unknown rules with uncertainty, and respect state', () => {
  assert.ok(schemes.length >= 30);
  const filters = { state: 'karnataka', category: 'General', gender: 'female', course: 'engineering', income: 800000 };
  const matches = matchScholarships(schemes, filters);
  assert.ok(matches.length >= 2);
  assert.equal(matches.find(m => m.scheme.id.includes('raitha')).uncertain, true);
  assert.ok(matches.some(m => m.scheme.id === 'aicte-pragati-degree'));
  const highIncomeKerala = matchScholarships(schemes, { ...filters, state: 'kerala', income: 800001 });
  assert.equal(highIncomeKerala.some(m => m.scheme.id === 'aicte-pragati-degree' || m.scheme.id === 'pm-usp-csss'), false);
  const maleKerala = matchScholarships(schemes, { ...filters, state: 'kerala', gender: 'male' });
  assert.equal(maleKerala.some(m => m.scheme.id === 'aicte-pragati-degree'), false);
  assert.ok(matchScholarships(schemes, { ...filters, category: 'SC', gender: 'male' }).some(m => m.scheme.id === 'top-class-sc'));
  assert.equal(matchScholarships(schemes, { ...filters, income: null })[0].uncertain, true);
});
