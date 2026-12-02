import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionsByScope } from '@/lib/institutions/repository';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = (searchParams.get('search') || '').toLowerCase().trim();
    const district = (searchParams.get('district') || '').trim();
    const management = (searchParams.get('management') || '').trim();
    const stream = (searchParams.get('stream') || '').trim();
    const state = (searchParams.get('state') || '').trim();
    const parsedPage = parseInt(searchParams.get('page') || '1', 10);
    const parsedLimit = parseInt(searchParams.get('limit') || '30', 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit = Number.isFinite(parsedLimit) ? Math.min(100, Math.max(10, parsedLimit)) : 30;

    const panIndiaPuc = getInstitutionsByScope('puc');
    const states = Array.from(
      new Set(
        panIndiaPuc
          .map((c) => (typeof c.state === 'string' ? c.state.trim() : ''))
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));

    const allPuc =
      state && state.toLowerCase() !== 'all'
        ? getInstitutionsByScope('puc', state)
        : panIndiaPuc;

    const districts = Array.from(
      new Set(
        allPuc
          .map((c) => (typeof c.district === 'string' ? c.district.trim() : ''))
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b));

    const cities = Array.from(
      new Set(
        allPuc
          .map((c) => (typeof c.city === 'string' ? c.city.trim() : ''))
          .filter((cityName) => {
            if (!cityName) return false;
            return !states.some((s) => s.toLowerCase() === cityName.toLowerCase());
          })
      )
    ).sort((a, b) => a.localeCompare(b));

    let filtered = allPuc;

    if (district && district.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (c) => (c.district || c.city || '').toLowerCase() === district.toLowerCase()
      );
    }

    if (management && management.toLowerCase() !== 'all') {
      filtered = filtered.filter((c) =>
        (c.management || c.managementType || c.type || '')
          .toLowerCase()
          .includes(management.toLowerCase())
      );
    }

    if (stream && stream.toLowerCase() !== 'all') {
      filtered = filtered.filter(
        (c) =>
          Array.isArray(c.streams) &&
          c.streams.some((s: string) => s.toLowerCase() === stream.toLowerCase())
      );
    }

    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          (c.code || '').toLowerCase().includes(search) ||
          (c.address || '').toLowerCase().includes(search) ||
          (c.district || '').toLowerCase().includes(search) ||
          (c.city || '').toLowerCase().includes(search) ||
          (c.state || '').toLowerCase().includes(search)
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
        title: 'Pre-University (PU / +2) Colleges Directory',
        academicYear: '2025-2026',
        totalColleges: allPuc.length,
        panIndiaTotal: panIndiaPuc.length,
        statesCount: states.length,
        states,
        districtsCount: districts.length,
        districts,
        cities,
      },
    });
  } catch (error) {
    console.error('Error fetching PUC colleges:', error);
    return NextResponse.json(
      { error: { message: 'Failed to fetch PUC colleges' } },
      { status: 500 }
    );
  }
}
