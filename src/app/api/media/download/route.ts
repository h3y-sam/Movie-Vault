import { NextRequest, NextResponse } from 'next/server';
import { rankMovieBoxResults } from '@/lib/movieboxClient';
import { MOVIEBOX_SERVER_URL, searchMovieBoxServer } from '@/lib/movieboxServer';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get('title')?.trim() || '';
  const mediaType = searchParams.get('type') === 'tv' ? 'tv' : 'movie';
  const tmdbId = searchParams.get('tmdbId') || '';
  const season = Number(searchParams.get('season')) || 1;
  const episode = Number(searchParams.get('episode')) || 1;
  const quality = searchParams.get('quality') || '720p';

  if (!title && !tmdbId) {
    return NextResponse.json({ success: false, error: 'A title or TMDB ID is required' }, { status: 400 });
  }

  if (!title) {
    return NextResponse.json({
      success: false,
      error: 'MovieBox downloads require a title to resolve the matching MovieBox subject.',
    }, { status: 400 });
  }

  try {
    const results = rankMovieBoxResults(await searchMovieBoxServer(title), title, mediaType);
    const subjectId = results[0]?.subjectId || results[0]?.id;
    if (!subjectId) {
      return NextResponse.json({ success: false, error: `No MovieBox match found for “${title}”.` }, { status: 404 });
    }

    const downloadUrl = new URL(`${MOVIEBOX_SERVER_URL}/download/${encodeURIComponent(String(subjectId))}`);
    downloadUrl.searchParams.set('season', String(season));
    downloadUrl.searchParams.set('episode', String(episode));
    downloadUrl.searchParams.set('quality', quality);
    downloadUrl.searchParams.set('title', title);
    return NextResponse.redirect(downloadUrl);
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'MovieBox backend unavailable',
    }, { status: 502 });
  }
}
