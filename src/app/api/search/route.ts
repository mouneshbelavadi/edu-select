import { NextRequest, NextResponse } from 'next/server';
import { searchEngine } from '@/lib/search/searchEngine';
import { trackEmptySearch } from '@/lib/search/emptySearch';
import { SearchDomain } from '@/lib/search/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = (searchParams.get('q') || searchParams.get('search') || '').trim();
    const domain = (searchParams.get('domain') || 'all') as SearchDomain;
    if (!['all', 'colleges', 'puc', 'medical', 'careers'].includes(domain) || query.length > 200) return NextResponse.json({ error: 'Invalid search.' }, { status: 400 });
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(page) || page < 1 || page > 10000) return NextResponse.json({ error: 'Invalid pagination.' }, { status: 400 });
    const result = searchEngine.search(query, {
      domain,
      limit,
      page,
    });

    if (query && result.totalMatches === 0) trackEmptySearch(query, domain);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Search API error:', error);
    return NextResponse.json(
      { error: 'Internal search engine failure' },
      { status: 500 }
    );
  }
}
