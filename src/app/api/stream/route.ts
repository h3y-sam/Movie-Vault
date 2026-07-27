import { NextResponse } from 'next/server';
import { getCineProStreams } from '@/lib/cinepro';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tmdbIdParam = searchParams.get('tmdbId');
  const typeParam = searchParams.get('type') || 'movie';
  const seasonParam = searchParams.get('season');
  const episodeParam = searchParams.get('episode');

  if (!tmdbIdParam) {
    return NextResponse.json(
      { success: false, error: 'Missing tmdbId query parameter' },
      { status: 400 }
    );
  }

  const tmdbId = parseInt(tmdbIdParam, 10);
  if (isNaN(tmdbId) || tmdbId <= 0) {
    return NextResponse.json(
      { success: false, error: 'Invalid tmdbId parameter' },
      { status: 400 }
    );
  }

  const mediaType = typeParam === 'tv' ? 'tv' : 'movie';
  const season = seasonParam ? parseInt(seasonParam, 10) : 1;
  const episode = episodeParam ? parseInt(episodeParam, 10) : 1;

  try {
    const result = await getCineProStreams(mediaType, tmdbId, season, episode);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to resolve stream link',
      },
      { status: 500 }
    );
  }
}
