import { NextRequest, NextResponse } from 'next/server';
import { searchEngine } from '@/lib/search/searchEngine';
import { trackEmptySearch } from '@/lib/search/emptySearch';
import { SearchDomain } from '@/lib/search/types';

export const dynamic = 'force-dynamic';

const ALLOWED_DOMAINS: readonly SearchDomain[] = ['all', 'colleges', 'puc', 'medical', 'careers'];

function parseStrictInt(raw: string | null, fallback: number, min: number, max: number): number | null {
  if (raw === null || raw.trim() === '') return fallback;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(value) || value < min || value > max) return null;
  return value;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = (searchParams.get('q') || searchParams.get('search') || '').trim();
    const domain = (searchParams.get('domain') || 'all').trim() as SearchDomain;

    if (!ALLOWED_DOMAINS.includes(domain) || query.length > 200) {
      return NextResponse.json({ error: 'Invalid search.' }, { status: 400 });
    }

    const limit = parseStrictInt(searchParams.get('limit'), 20, 1, 100);
    const page = parseStrictInt(searchParams.get('page'), 1, 1, 10000);
    if (limit === null || page === null) {
      return NextResponse.json({ error: 'Invalid pagination.' }, { status: 400 });
    }

    const result = searchEngine.search(query, {
      domain,
      limit,
      page,
    });

    if (query && result.totalMatches === 0) trackEmptySearch(query, domain);

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, max-age=30, stale-while-revalidate=120',
      },
    });
  } catch (error: unknown) {
    console.error('Search API error:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Internal search engine failure' },
      { status: 500 }
    );
  }
}
