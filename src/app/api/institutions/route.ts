import { NextRequest, NextResponse } from 'next/server';
import { INSTITUTION_CATEGORIES, InstitutionCategory } from '@/types/institution';
import {
  getInstitutionRegistry,
  InstitutionSortOption,
  MAX_INSTITUTIONS_LIMIT,
  queryInstitutions,
} from '@/lib/institutions/repository';

export const dynamic = 'force-dynamic';

const ALLOWED_SORTS: readonly InstitutionSortOption[] = [
  'nirf',
  'rating',
  'fees_asc',
  'fees_desc',
  'name',
];

function parsePositiveInt(raw: string | null, fallback: number, max: number): number | null {
  if (raw === null || raw.trim() === '') return fallback;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const n = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(n) || n < 1) return null;
  return Math.min(n, max);
}

function parseOptionalBoundedNumber(
  raw: string | null,
  min: number,
  max?: number
): number | undefined | null {
  if (raw === null || raw.trim() === '') return undefined;
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num < min || (max !== undefined && num > max)) {
    return null;
  }
  return num;
}

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const rawCategory = (sp.get('category') || 'all').trim().toLowerCase();

    if (rawCategory !== 'all' && !INSTITUTION_CATEGORIES.includes(rawCategory as InstitutionCategory)) {
      return NextResponse.json(
        {
          error: {
            message: `Invalid category "${rawCategory}". Allowed: ${INSTITUTION_CATEGORIES.join(', ')}`,
          },
        },
        { status: 400 }
      );
    }

    const page = parsePositiveInt(sp.get('page'), 1, 100000);
    const limit = parsePositiveInt(sp.get('limit'), 30, MAX_INSTITUTIONS_LIMIT);
    if (page === null || limit === null) {
      return NextResponse.json(
        { error: { message: `Invalid pagination parameters. Use positive integers (limit max ${MAX_INSTITUTIONS_LIMIT}).` } },
        { status: 400 }
      );
    }

    const minFees = parseOptionalBoundedNumber(sp.get('minFees'), 0);
    const maxFees = parseOptionalBoundedNumber(sp.get('maxFees'), 0);
    if (minFees === null || maxFees === null) {
      return NextResponse.json(
        { error: { message: 'Invalid fee bounds. minFees and maxFees must be non-negative numbers.' } },
        { status: 400 }
      );
    }

    const minRating = parseOptionalBoundedNumber(sp.get('minRating'), 0, 5);
    if (minRating === null) {
      return NextResponse.json(
        { error: { message: 'Invalid minRating. Value must be between 0 and 5.' } },
        { status: 400 }
      );
    }

    const rawSort = (sp.get('sort') || 'nirf').trim().toLowerCase();
    if (!ALLOWED_SORTS.includes(rawSort as InstitutionSortOption)) {
      return NextResponse.json(
        {
          error: {
            message: `Invalid sort "${rawSort}". Allowed: ${ALLOWED_SORTS.join(', ')}`,
          },
        },
        { status: 400 }
      );
    }

    const rawSearch = sp.get('search') || undefined;
    if (rawSearch && rawSearch.length > 200) {
      return NextResponse.json(
        { error: { message: 'Search query must be 200 characters or fewer.' } },
        { status: 400 }
      );
    }

    const detail = sp.get('detail') === 'full' ? 'full' : 'summary';

    const result = queryInstitutions({
      category: rawCategory as InstitutionCategory | 'all',
      state: sp.get('state') || undefined,
      city: sp.get('city') || undefined,
      district: sp.get('district') || undefined,
      discipline: sp.get('discipline') || undefined,
      management: sp.get('management') || undefined,
      type: sp.get('type') || undefined,
      collegeCategory: sp.get('collegeCategory') || undefined,
      exam: sp.get('exam') || undefined,
      branch: sp.get('branch') || undefined,
      minFees,
      maxFees,
      minRating,
      sort: rawSort as InstitutionSortOption,
      stream: sp.get('stream') || undefined,
      search: rawSearch,
      page,
      limit,
      detail,
    });

    const registry = getInstitutionRegistry();

    return NextResponse.json(
      {
        ...result,
        registry: {
          version: registry.version,
          generatedAt: registry.generatedAt,
          totalInstitutions: registry.totalInstitutions,
        },
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    console.error('Error querying unified institutions API:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: { message: 'Failed to fetch institutions' } },
      { status: 500 }
    );
  }
}
