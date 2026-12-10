import { redirect } from 'next/navigation';
import { INSTITUTION_CATEGORIES, InstitutionCategory } from '@/types/institution';

export const dynamic = 'force-dynamic';

type RawSearchParams = Record<string, string | string[] | undefined>;

const ENGINEERING_COLLEGE_CATEGORIES = new Set(['iit', 'nit', 'iiit', 'gfti']);
const ENGINEERING_EXAMS = new Set([
  'jee main',
  'jee advanced',
  'kcet',
  'comedk',
  'wbjee',
  'mht cet',
  'mht-cet',
  'gate',
  'keam',
  'ap eapcet',
  'tg eapcet',
  'tnea',
]);

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return (value[0] || '').trim();
  return (value || '').trim();
}

function mapSortParam(sort: string, sortBy: string, sortOrder: string): string {
  if (sort) return sort;
  switch (sortBy.toLowerCase()) {
    case 'nirf':
      return 'nirf';
    case 'rating':
      return 'rating';
    case 'fees':
      return sortOrder.toLowerCase() === 'desc' ? 'fees_desc' : 'fees_asc';
    case 'name':
      return 'name';
    default:
      return '';
  }
}

export default function CollegesRedirectPage({
  searchParams,
}: {
  searchParams?: RawSearchParams;
}) {
  const sp = searchParams || {};
  const nextParams = new URLSearchParams();

  const rawCategory = firstValue(sp.category);
  const rawCollegeCategory = firstValue(sp.collegeCategory);
  const state = firstValue(sp.state);
  const city = firstValue(sp.city);
  const district = firstValue(sp.district);
  const type = firstValue(sp.type);
  const management = firstValue(sp.management);
  const exam = firstValue(sp.exam);
  const branch = firstValue(sp.branch);
  const minFees = firstValue(sp.minFees);
  const maxFees = firstValue(sp.maxFees);
  const minRating = firstValue(sp.minRating);
  const search = firstValue(sp.search) || firstValue(sp.q);
  const page = firstValue(sp.page);
  const sort = mapSortParam(
    firstValue(sp.sort),
    firstValue(sp.sortBy),
    firstValue(sp.sortOrder)
  );

  let resolvedCategory = '';
  let resolvedCollegeCategory = rawCollegeCategory;

  if (rawCategory) {
    const lowerCat = rawCategory.toLowerCase();
    if (lowerCat === 'all' || INSTITUTION_CATEGORIES.includes(lowerCat as InstitutionCategory)) {
      if (lowerCat !== 'all') resolvedCategory = lowerCat;
    } else if (!resolvedCollegeCategory) {
      resolvedCollegeCategory = rawCategory;
    }
  }

  const hasEngineeringSpecificFilter =
    Boolean(branch) ||
    ENGINEERING_COLLEGE_CATEGORIES.has(resolvedCollegeCategory.toLowerCase()) ||
    ENGINEERING_EXAMS.has(exam.toLowerCase());

  if (!resolvedCategory && hasEngineeringSpecificFilter) {
    resolvedCategory = 'engineering';
  }

  if (resolvedCategory) nextParams.set('category', resolvedCategory);
  if (resolvedCollegeCategory) nextParams.set('collegeCategory', resolvedCollegeCategory);
  if (state) nextParams.set('state', state);
  if (city) nextParams.set('city', city);
  if (district) nextParams.set('district', district);
  if (type) nextParams.set('type', type);
  if (management) nextParams.set('management', management);
  if (exam) nextParams.set('exam', exam);
  if (branch) nextParams.set('branch', branch);
  if (minFees) nextParams.set('minFees', minFees);
  if (maxFees) nextParams.set('maxFees', maxFees);
  if (minRating) nextParams.set('minRating', minRating);
  if (sort) nextParams.set('sort', sort);
  if (search) nextParams.set('search', search);
  if (page && page !== '1') nextParams.set('page', page);

  const qs = nextParams.toString();
  redirect(qs ? `/institutions?${qs}` : '/institutions');
}
