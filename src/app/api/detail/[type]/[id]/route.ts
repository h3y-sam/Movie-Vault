import { NextRequest, NextResponse } from 'next/server';
import { tmdb } from '@/lib/tmdb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ type: string; id: string }> }
) {
  const { type, id } = await params;
  const numericId = parseInt(id);

  if (isNaN(numericId) || (type !== 'movie' && type !== 'tv')) {
    return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 });
  }

  try {
    const data = type === 'movie'
      ? await tmdb.getMovieDetail(numericId)
      : await tmdb.getTVDetail(numericId);

    if (!data) {
      return NextResponse.json({ error: 'Detail not found' }, { status: 404 });
    }

    const response = NextResponse.json(data);
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return response;
  } catch (err: any) {
    console.warn('Detail API route notice:', err?.message || err);
    return NextResponse.json({ error: 'Failed to load details' }, { status: 500 });
  }
}
