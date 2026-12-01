import { NextRequest, NextResponse } from 'next/server';
import { INSTITUTION_CATEGORIES, InstitutionCategory } from '@/types/institution';
import { getInstitutionRegistry, queryInstitutions } from '@/lib/institutions/repository';

export const dynamic = 'force-dynamic';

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

    const result = queryInstitutions({
      category: rawCategory as InstitutionCategory | 'all',
      state: sp.get('state') || undefined,
      city: sp.get('city') || undefined,
      district: sp.get('district') || undefined,
      discipline: sp.get('discipline') || undefined,
      management: sp.get('management') || undefined,
      stream: sp.get('stream') || undefined,
      search: sp.get('search') || undefined,
      page: parseInt(sp.get('page') || '1', 10) || 1,
      limit: parseInt(sp.get('limit') || '30', 10) || 30,
    });

    return NextResponse.json({
      ...result,
      registry: {
        version: getInstitutionRegistry().version,
        generatedAt: getInstitutionRegistry().generatedAt,
        totalInstitutions: getInstitutionRegistry().totalInstitutions,
      },
    });
  } catch (error) {
    console.error('Error querying unified institutions API:', error);
    return NextResponse.json(
      { error: { message: 'Failed to fetch institutions' } },
      { status: 500 }
    );
  }
}
