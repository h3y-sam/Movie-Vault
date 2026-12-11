import { NextRequest, NextResponse } from 'next/server';
import { PLAYER_PROVIDERS } from '@/lib/providers';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbIdStr = searchParams.get('id') || searchParams.get('tmdbId');
  const type = (searchParams.get('type') as 'movie' | 'tv') || 'movie';
  const season = parseInt(searchParams.get('s') || searchParams.get('season') || '1', 10);
  const episode = parseInt(searchParams.get('e') || searchParams.get('episode') || '1', 10);

  if (!tmdbIdStr) {
    return NextResponse.json({ error: 'TMDB movie/TV ID is required' }, { status: 400 });
  }

  const tmdbId = parseInt(tmdbIdStr, 10);
  if (isNaN(tmdbId)) {
    return NextResponse.json({ error: 'Invalid TMDB ID' }, { status: 400 });
  }

  const streams = PLAYER_PROVIDERS.map((p) => ({
    id: p.id,
    name: p.name,
    languages: p.languages,
    dubSupport: p.dubSupport,
    streamUrl: p.getUrl(tmdbId, type, season, episode),
  }));

  return NextResponse.json({
    status: 'success',
    engine: 'VaultPlayer v1.0',
    tmdbId,
    type,
    season: type === 'tv' ? season : undefined,
    episode: type === 'tv' ? episode : undefined,
    count: streams.length,
    streams,
  });
}
