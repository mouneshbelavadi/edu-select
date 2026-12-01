import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ALL_INDIAN_STATES } from '@/lib/constants';
import { getInstitutionRegistry } from '@/lib/institutions/repository';
import { INSTITUTION_CATEGORIES, InstitutionCategory } from '@/types/institution';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const categoryParam = (request.nextUrl.searchParams.get('category') || 'engineering')
    .trim()
    .toLowerCase();

  // Optional category-isolated state breakdown from our sharded institution registry
  if (categoryParam === 'all' || INSTITUTION_CATEGORIES.includes(categoryParam as InstitutionCategory)) {
    const registry = getInstitutionRegistry();

    if (categoryParam === 'all') {
      const states = ALL_INDIAN_STATES.map((state) => {
        const categoryBreakdown: Record<string, number> = {};
        let total = 0;
        for (const cat of INSTITUTION_CATEGORIES) {
          const count = registry.categories[cat]?.states?.[state]?.count || 0;
          if (count > 0) categoryBreakdown[cat] = count;
          total += count;
        }
        return {
          name: state,
          collegeCount: total,
          categoryBreakdown,
          slug: encodeURIComponent(state),
        };
      });

      return NextResponse.json({
        success: true,
        category: 'all',
        totalStates: ALL_INDIAN_STATES.length,
        data: states,
      });
    }

    if (categoryParam !== 'engineering') {
      const catEntry = registry.categories[categoryParam as InstitutionCategory];
      const states = ALL_INDIAN_STATES.map((state) => ({
        name: state,
        collegeCount: catEntry?.states?.[state]?.count || 0,
        slug: encodeURIComponent(state),
      }));

      return NextResponse.json({
        success: true,
        category: categoryParam,
        totalStates: ALL_INDIAN_STATES.length,
        data: states,
      });
    }
  }

  try {
    const stateCounts = await db.college.groupBy({
      by: ['state'],
      _count: {
        id: true,
      },
    });

    if (stateCounts.length > 0) {
      const countsMap = new Map<string, number>();
      stateCounts.forEach((item) => {
        countsMap.set(item.state.toLowerCase(), item._count.id);
      });

      const statesWithCounts = ALL_INDIAN_STATES.map((state) => {
        const count = countsMap.get(state.toLowerCase()) || 0;
        return {
          name: state,
          collegeCount: count,
          slug: encodeURIComponent(state),
        };
      });

      return NextResponse.json({
        success: true,
        category: 'engineering',
        totalStates: ALL_INDIAN_STATES.length,
        data: statesWithCounts,
      });
    }
  } catch {
    console.warn('DB state counts query failed, using sharded engineering registry counts');
  }

  // Authoritative counts directly from sharded institution registry (engineering)
  const engStates = getInstitutionRegistry().categories.engineering?.states || {};
  const states = ALL_INDIAN_STATES.map((state) => ({
    name: state,
    collegeCount: engStates[state]?.count || 0,
    slug: encodeURIComponent(state),
  }));

  return NextResponse.json({
    success: true,
    category: 'engineering',
    totalStates: ALL_INDIAN_STATES.length,
    data: states,
  });
}
