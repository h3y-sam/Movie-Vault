import { NextRequest, NextResponse } from 'next/server';
import { PROVIDER_REGISTRY } from '@/lib/providers/streamRegistry';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbIdStr = searchParams.get('tmdbId');
  const type = (searchParams.get('type') as 'movie' | 'tv') || 'movie';
  const season = parseInt(searchParams.get('season') || '1', 10);
  const episode = parseInt(searchParams.get('episode') || '1', 10);

  if (!tmdbIdStr) {
    return NextResponse.json({ error: 'tmdbId parameter is required' }, { status: 400 });
  }

  const tmdbId = parseInt(tmdbIdStr, 10);
  if (isNaN(tmdbId)) {
    return NextResponse.json({ error: 'Invalid tmdbId' }, { status: 400 });
  }

  // Aggregate active streaming sources
  const streams = PROVIDER_REGISTRY.map((provider) => ({
    id: provider.id,
    name: provider.name,
    type: provider.type,
    languages: provider.languages,
    embedUrl: provider.getUrl(tmdbId, type, season, episode),
  }));

  return NextResponse.json({
    success: true,
    engine: 'VaultEmbed-v1',
    tmdbId,
    type,
    season: type === 'tv' ? season : undefined,
    episode: type === 'tv' ? episode : undefined,
    count: streams.length,
    streams,
  });
}
