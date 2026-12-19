import { NextResponse } from 'next/server';
import { tmdb } from '@/lib/tmdb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export interface NavLinkPayload {
  label: string;
  href: string;
  icon: string;
  group: 'core' | 'genre';
}

const CORE_LINKS: NavLinkPayload[] = [
  { label: 'Home', href: '/browse', icon: 'Home', group: 'core' },
  { label: 'Trending', href: '/trending', icon: 'Flame', group: 'core' },
  { label: 'Movies', href: '/movies', icon: 'Film', group: 'core' },
  { label: 'TV Shows', href: '/series', icon: 'Tv', group: 'core' },
  { label: 'Networks', href: '/providers', icon: 'Globe', group: 'core' },
  { label: 'Anime', href: '/anime', icon: 'Castle', group: 'core' },
  { label: 'Live TV', href: '/livetv', icon: 'Tv2', group: 'core' },
];

/**
 * Live navigation taxonomy.
 * Core app routes stay stable, while the category entries are rebuilt on every
 * request from the current TMDB genre list so new/renamed genres show up
 * automatically ("as per today") without editing code.
 */
export async function GET() {
  const links: NavLinkPayload[] = [...CORE_LINKS];

  try {
    const [movieRes, tvRes] = await Promise.all([
      tmdb.getGenres('movie').catch(() => ({ genres: [] as Array<{ id: number; name: string }> })),
      tmdb.getGenres('tv').catch(() => ({ genres: [] as Array<{ id: number; name: string }> })),
    ]);

    const byName = new Map<string, { id: number; name: string; movie: boolean; tv: boolean }>();
    for (const genre of movieRes?.genres || []) {
      byName.set(genre.name.toLowerCase(), { id: genre.id, name: genre.name, movie: true, tv: false });
    }
    for (const genre of tvRes?.genres || []) {
      const key = genre.name.toLowerCase();
      const existing = byName.get(key);
      if (existing) {
        existing.tv = true;
      } else {
        byName.set(key, { id: genre.id, name: genre.name, movie: false, tv: true });
      }
    }

    for (const genre of byName.values()) {
      links.push({
        label: genre.name,
        href: genre.movie ? `/movies?genre=${genre.id}` : `/series?genre=${genre.id}`,
        icon: 'Sparkles',
        group: 'genre',
      });
    }
  } catch {
    // TMDB unreachable: keep the stable core routes only.
  }

  return NextResponse.json(
    { links, updatedAt: new Date().toISOString() },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}
