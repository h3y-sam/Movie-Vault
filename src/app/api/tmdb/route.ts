import { NextRequest, NextResponse } from 'next/server';
import { tmdb } from '@/lib/tmdb';
import { rateLimit } from '@/lib/rate-limiter';

const ALLOWED_ACTIONS = new Set([
  'getTrending',
  'getMovies',
  'getMovieDetail',
  'getTVShows',
  'getTVDetail',
  'getTVSeason',
  'discover',
  'search',
  'getBollywood',
  'getAnime',
  'getTopRated'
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
    return NextResponse.json(result);
  } catch (err: any) {
    console.error('TMDB Proxy Route Error:', err);
    return NextResponse.json(
      { error: err.message || 'Internal server error during TMDB operation' },
      { status: 500 }
    );
  }
}
