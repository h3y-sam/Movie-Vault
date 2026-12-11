import { NextRequest, NextResponse } from 'next/server';
import { PROVIDER_REGISTRY } from '@/lib/providers/streamRegistry';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbIdStr = searchParams.get('tmdbId');
  const type = (searchParams.get('type') as 'movie' | 'tv') || 'movie';
  const season = parseInt(searchParams.get('season') || '1', 10);
  const episode = parseInt(searchParams.get('episode') || '1', 10);
  const dub = searchParams.get('dub') || '';

  if (!tmdbIdStr) {
    return NextResponse.json({ error: 'tmdbId is required' }, { status: 400 });
  }

  const tmdbId = parseInt(tmdbIdStr, 10);
  if (isNaN(tmdbId)) {
    return NextResponse.json({ error: 'Invalid tmdbId' }, { status: 400 });
  }

  const sources = PROVIDER_REGISTRY.map((provider) => {
    return {
      id: provider.id,
      name: provider.name,
      type: provider.type,
      languages: provider.languages,
      dubSupport: provider.dubSupport,
      url: provider.getUrl(tmdbId, type, season, episode, dub),
    };
  });

  return NextResponse.json({
    success: true,
    tmdbId,
    type,
    season: type === 'tv' ? season : undefined,
    episode: type === 'tv' ? episode : undefined,
    sourcesCount: sources.length,
    sources,
  });
}
