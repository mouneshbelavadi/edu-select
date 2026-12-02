import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionsByScope } from '@/lib/institutions/repository';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = (searchParams.get('search') || '').toLowerCase().trim();
    const discipline = (searchParams.get('discipline') || '').trim();
    const management = (searchParams.get('management') || '').trim();
    const city = (searchParams.get('city') || '').trim();
    const state = (searchParams.get('state') || '').trim();
    const parsedPage = parseInt(searchParams.get('page') || '1', 10);
    const parsedLimit = parseInt(searchParams.get('limit') || '30', 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(10, parsedLimit)) : 30;

    // Load from clean partitioned shards: medical + separated allied categories (architecture, agriculture-veterinary)
    const panIndiaInstitutes = getInstitutionsByScope([
      'medical',
      'agriculture-veterinary',
      'architecture',
    ]);

    const states = Array.from(
      new Set(
        panIndiaInstitutes
          .map((inst) => (typeof inst.state === 'string' ? inst.state.trim() : ''))
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));

    const allInstitutes =
      state && state.toLowerCase() !== 'all'
        ? getInstitutionsByScope(['medical', 'agriculture-veterinary', 'architecture'], state)
        : panIndiaInstitutes;

    const disciplineCounts: Record<string, number> = {};
    const citiesSet = new Set<string>();
    const districtsSet = new Set<string>();

    allInstitutes.forEach((inst) => {
      if (inst.discipline) {
        disciplineCounts[inst.discipline] = (disciplineCounts[inst.discipline] || 0) + 1;
      }
      const instStateLower = (inst.state || '').trim().toLowerCase();
      if (typeof inst.city === 'string') {
        const cityName = inst.city.trim();
        if (cityName && cityName.toLowerCase() !== instStateLower) {
          citiesSet.add(cityName);
        }
      }
      if (typeof inst.district === 'string') {
        const distName = inst.district.trim();
        if (distName && distName.toLowerCase() !== instStateLower) {
          districtsSet.add(distName);
        }
      }
    });

    const cities = Array.from(citiesSet).sort((a, b) => a.localeCompare(b));
    const districts = Array.from(districtsSet).sort((a, b) => a.localeCompare(b));

    let filtered = allInstitutes;

    if (discipline && discipline.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (c) => (c.discipline || '').toLowerCase() === discipline.toLowerCase()
      );
    }

    if (management && management.toLowerCase() !== 'all') {
      filtered = filtered.filter((c) =>
        (c.managementType || c.management || c.type || '')
          .toLowerCase()
          .includes(management.toLowerCase())
      );
    }

    if (city && city.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (c) => (c.city || '').toLowerCase() === city.toLowerCase()
      );
    }

    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          (c.code || '').toLowerCase().includes(search) ||
          (c.city || '').toLowerCase().includes(search) ||
          (c.district || '').toLowerCase().includes(search) ||
          (c.state || '').toLowerCase().includes(search) ||
          (c.course || '').toLowerCase().includes(search)
      );
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const items = filtered.slice(offset, offset + limit);

    return NextResponse.json({
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
      metadata: {
        title: 'Medical, Dental, Pharmacy, Nursing & Allied Health Colleges',
        academicYear: '2025-2026',
        totalInstitutes: allInstitutes.length,
        panIndiaTotal: panIndiaInstitutes.length,
        statesCount: states.length,
        states,
        cities,
        districts,
        disciplineCounts,
      },
    });
  } catch (error) {
    console.error('Error fetching medical colleges:', error);
    return NextResponse.json(
      { error: { message: 'Failed to fetch medical colleges' } },
      { status: 500 }
    );
  }
}
