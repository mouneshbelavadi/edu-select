export interface CostInput {
  tuition: number; hostel: number; mess: number; travel: number; books: number;
  years: number; scholarship: number; loanShare: number; annualInterest: number; repaymentYears: number;
}
export function calculateCost(input: CostInput) {
  for (const key of ['tuition', 'hostel', 'mess', 'travel', 'books', 'years', 'scholarship', 'loanShare', 'annualInterest', 'repaymentYears'] as const) {
    const value = input[key];
    if (!Number.isFinite(value) || value < 0 || value > 1e9) throw new RangeError(`Invalid ${key}`);
  }
  if (!Number.isInteger(input.years) || input.years < 1 || input.years > 10) throw new RangeError('Course duration must be 1–10 whole years.');
  if (!Number.isInteger(input.repaymentYears) || input.repaymentYears < 1 || input.repaymentYears > 30) throw new RangeError('Repayment duration must be 1–30 whole years.');
  if (input.loanShare > 100 || input.annualInterest > 100) throw new RangeError('Percentages must be between 0 and 100.');
  const yearlyGross = input.tuition + input.hostel + input.mess + input.travel + input.books;
  const yearlyScholarship = Math.min(yearlyGross, input.scholarship);
  const yearlyNet = yearlyGross - yearlyScholarship;
  const total = yearlyNet * input.years;
  const loanPrincipal = total * input.loanShare / 100;
  const months = input.repaymentYears * 12;
  const rate = input.annualInterest / 1200;
  // expm1/log1p keep tiny interest rates numerically stable.
  const emi = rate === 0 ? loanPrincipal / months : loanPrincipal * rate / -Math.expm1(-months * Math.log1p(rate));
  const loanRepayment = emi * months;
  const totalInterest = Math.max(0, loanRepayment - loanPrincipal);
  return { yearlyGross, yearlyScholarship, yearlyNet, grossTotal: yearlyGross * input.years, total, loanPrincipal, ownContribution: total - loanPrincipal, emi, loanRepayment, totalInterest, costIncludingInterest: total + totalInterest };
}
export const formatINR = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value);
