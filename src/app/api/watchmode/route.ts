import { NextRequest, NextResponse } from 'next/server';
import { fetchWatchmodeSources } from '@/lib/watchmode';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbId = parseInt(searchParams.get('tmdbId') || '0', 10);
  const type = (searchParams.get('type') || 'movie') as 'movie' | 'tv';
  const region = searchParams.get('region') || 'US';

  if (!tmdbId) {
    return NextResponse.json({ error: 'Missing or invalid tmdbId parameter' }, { status: 400 });
  }

  try {
    const sources = await fetchWatchmodeSources(tmdbId, type, region);
    return NextResponse.json({
      tmdbId,
      type,
      region,
      sources,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch Watchmode sources' },
      { status: 500 }
    );
  }
}
