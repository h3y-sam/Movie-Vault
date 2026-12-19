import { NextRequest, NextResponse } from 'next/server';
import { tmdb } from '@/lib/tmdb';
import { rateLimit } from '@/lib/rate-limiter';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALLOWED_ACTIONS = new Set([
  'getTrending',
  'getGenres',
  'searchKeywords',
  'getMovies',
  'getMovieDetail',
  'getTVShows',
  'getTVDetail',
  'getTVSeason',
  'discover',
  'search',
  'getBollywood',
  'getAnime',
  'getTopRated',
  'getSimilar',
  'getWatchProviders',
  'discoverByProvider',
]);

export async function POST(request: NextRequest) {
  // 1. DDoS and abuse protection: max 60 requests per minute
  if (rateLimit(request, 60)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { action, args = [] } = body;

    if (!action || typeof action !== 'string') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    // 2. Prevent property pollution and directory traversal attacks on server client
    if (!ALLOWED_ACTIONS.has(action)) {
      return NextResponse.json({ error: 'Action is not authorized' }, { status: 403 });
    }

    const tmdbFunc = (tmdb as any)[action];
    if (typeof tmdbFunc !== 'function') {
      return NextResponse.json({ error: `Method ${action} not found on TMDB client` }, { status: 404 });
    }

    const result = await tmdbFunc(...args);
    const response = NextResponse.json(result);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return response;
  } catch (err: any) {
    console.warn('TMDB Proxy Route Notice (Network/API Fallback):', err?.message || err);
    // Return graceful fallback 200 response so application never crashes on network connection reset
    return NextResponse.json({
      page: 1,
      results: [],
      total_pages: 1,
      total_results: 0,
      fallback: true,
      errorNotice: err?.message || 'Network connection reset',
    }, { status: 200 });
  }
}
