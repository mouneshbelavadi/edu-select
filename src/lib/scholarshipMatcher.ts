import type { Scholarship } from '@/types/scholarship';
export interface ScholarshipFilters { state: string; category: string; gender: string; course: string; income: number | null }
export function matchScholarships(schemes: Scholarship[], filters: ScholarshipFilters) {
  return schemes.flatMap(scheme => {
    if (filters.state && !scheme.states.includes('all') && !scheme.states.includes(filters.state)) return [];
    const rules = scheme.eligibility;
    let uncertain = rules.status !== 'verified';
    for (const [key, selected] of [['categories', filters.category], ['genders', filters.gender], ['courses', filters.course]] as const) {
      if (!selected) { uncertain = true; continue; }
      const allowed = rules[key];
      if (!allowed) { uncertain = true; continue; }
      if (!allowed.includes('all') && !allowed.includes(selected)) return [];
    }
    if (filters.income === null || rules.income_max === null) uncertain = true;
    else if (filters.income > rules.income_max) return [];
    return [{ scheme, uncertain }];
  });
}
