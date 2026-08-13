// TMDB API Client — fetches dynamically from TMDB API with server token

import { TMDBMovie, TMDBTVShow, PaginatedResponse } from '@/types/tmdb.types';
import { getQueryCandidates, rankSearchResults } from '@/lib/searchEngine';

if (typeof window === 'undefined') {
  try {
    const dns = require('dns');
    if (dns && typeof dns.setDefaultResultOrder === 'function') {
      dns.setDefaultResultOrder('ipv4first');
    }
  } catch {}
}

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMAGE = 'https://image.tmdb.org/t/p';

function getAccessToken(): string {
  return (
    process.env.TMDB_ACCESS_TOKEN ||
    process.env.NEXT_PUBLIC_TMDB_ACCESS_TOKEN ||
    ''
  );
}

function getApiKey(): string {
  const token = getAccessToken();
  if (token) {
    try {
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        if (payload.aud) return payload.aud;
      }
    } catch {}
  }
  return (
    process.env.TMDB_API_KEY ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY ||
    '1a0702c7144ead37ffebf356c21fa17b'
  );
}

function shouldEnableMock(): boolean {
  return !getAccessToken() && !process.env.TMDB_API_KEY;
}

// Lazy-loaded mock data if env credentials are missing
let cachedMock: any = null;
async function getMock() {
  if (!cachedMock) {
    cachedMock = await import('./mockData');
  }
  return cachedMock;
}

export function getImageUrl(path: string | null, size: string = 'w342'): string {
  if (!path) return '/no-image.svg';
  if (path.startsWith('http')) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${TMDB_IMAGE}/${size}${cleanPath}`;
}

export function getBackdropUrl(path: string | null, size: string = 'w780'): string {
  if (!path) return '/no-backdrop.svg';
  if (path.startsWith('http')) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${TMDB_IMAGE}/${size}${cleanPath}`;
}

async function tmdbFetch<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const token = getAccessToken();
  const apiKey = getApiKey();

  const url = new URL(`${TMDB_BASE}${endpoint}`);

  if (apiKey) {
    url.searchParams.set('api_key', apiKey);
  }

  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }

  const headers: Record<string, string> = {
    accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url.toString(), {
        headers,
        cache: 'no-store',
      });

      if (res.ok) {
        return await res.json();
      }
    } catch (err: any) {
      await new Promise((resolve) => setTimeout(resolve, 80));
    }
  }

  return { page: 1, results: [], total_pages: 1, total_results: 0 } as unknown as T;
}

// --- Mock response helpers ---
function mockPaginated<T>(items: T[]): PaginatedResponse<T> {
  return {
    page: 1,
    results: items,
    total_pages: 1,
    total_results: items.length,
  };
}

// --- Public API ---

const serverTmdb = {
  // Trending
  async getTrending(type: string = 'all', period: string = 'week'): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return mockPaginated([...mock.MOCK_TRENDING_MOVIES, ...mock.MOCK_TV_SHOWS.slice(0, 4)]);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/trending/${type}/${period}`);
  },

  // Movies
  async getMovies(category: string = 'popular', page: number = 1): Promise<PaginatedResponse<TMDBMovie>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return mockPaginated(mock.MOCK_TRENDING_MOVIES);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie>>(`/movie/${category}`, {
      page: page.toString(),
    });
  },

  // Movie Detail
  async getMovieDetail(id: number) {
    if (shouldEnableMock()) {
      const mock = await getMock();
      const movie = [...mock.MOCK_TRENDING_MOVIES, ...mock.MOCK_TOP_RATED_MOVIES, ...mock.MOCK_BOLLYWOOD_MOVIES].find(
        (m: any) => m.id === id
      );
      if (movie) {
        return {
          ...movie,
          runtime: 148,
          tagline: 'An epic cinematic experience',
          credits: { cast: mock.MOCK_CAST, crew: [] },
          videos: {
            results: [
              {
                id: 'yt1',
                key: 'dQw4w9WgXcQ',
                name: 'Official Trailer',
                site: 'YouTube',
                type: 'Trailer',
                official: true,
              },
            ],
          },
          similar: mockPaginated(mock.MOCK_TRENDING_MOVIES.filter((m: any) => m.id !== id).slice(0, 6)),
          recommendations: mockPaginated(mock.MOCK_TOP_RATED_MOVIES.slice(0, 6)),
          genres: movie.genre_ids.map((gid: any) => ({
            id: gid,
            name: getGenreLabel(gid),
          })),
        };
      }
      return null;
    }
    return tmdbFetch<TMDBMovie>(`/movie/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations,watch/providers',
    });
  },

  // TV Shows
  async getTVShows(category: string = 'popular', page: number = 1): Promise<PaginatedResponse<TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return mockPaginated(mock.MOCK_TV_SHOWS);
    }
    return tmdbFetch<PaginatedResponse<TMDBTVShow>>(`/tv/${category}`, {
      page: page.toString(),
    });
  },

  // TV Detail
  async getTVDetail(id: number) {
    if (shouldEnableMock()) {
      const mock = await getMock();
      const show = [...mock.MOCK_TV_SHOWS, ...mock.MOCK_ANIME].find((s: any) => s.id === id);
      if (show) {
        return {
          ...show,
          tagline: 'The greatest story ever told',
          credits: { cast: mock.MOCK_CAST, crew: [] },
          videos: {
            results: [
              {
                id: 'yt2',
                key: 'dQw4w9WgXcQ',
                name: 'Official Trailer',
                site: 'YouTube',
                type: 'Trailer',
                official: true,
              },
            ],
          },
          similar: mockPaginated(mock.MOCK_TV_SHOWS.filter((s: any) => s.id !== id).slice(0, 6)),
          recommendations: mockPaginated(mock.MOCK_TV_SHOWS.slice(0, 6)),
          genres: show.genre_ids.map((gid: any) => ({
            id: gid,
            name: getGenreLabel(gid),
          })),
          seasons: [
            {
              id: 1,
              name: 'Season 1',
              overview: 'The beginning of an epic saga.',
              poster_path: show.poster_path,
              season_number: 1,
              episode_count: 10,
              air_date: show.first_air_date,
              vote_average: show.vote_average,
            },
          ],
        };
      }
      return null;
    }
    return tmdbFetch<TMDBTVShow>(`/tv/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations,watch/providers',
    });
  },

  // TV Season Detail
  async getTVSeason(tvId: number, seasonNumber: number) {
    if (shouldEnableMock()) {
      const episodes = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: `Episode ${i + 1}`,
        overview: `This is the overview for Episode ${i + 1} of Season ${seasonNumber}.`,
        still_path: null,
        episode_number: i + 1,
        air_date: '2026-01-01',
      }));
      return { episodes };
    }
    return tmdbFetch<{ episodes: any[] }>(`/tv/${tvId}/season/${seasonNumber}`);
  },

  // Discover
  async discover(type: 'movie' | 'tv', filters: Record<string, string>): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      if (type === 'movie') {
        const lang = filters.with_original_language;
        if (lang === 'hi') return mockPaginated(mock.MOCK_BOLLYWOOD_MOVIES);
        return mockPaginated(mock.MOCK_TRENDING_MOVIES);
      }
      const lang = filters.with_original_language;
      if (lang === 'ja') return mockPaginated(mock.MOCK_ANIME);
      return mockPaginated(mock.MOCK_TV_SHOWS);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/discover/${type}`, filters);
  },

  // Get Official Watch Providers List from TMDB
  async getWatchProviders(type: 'movie' | 'tv' = 'movie', region: string = 'US'): Promise<{ results: any[] }> {
    if (shouldEnableMock()) {
      return { results: FEATURED_PROVIDERS };
    }
    return tmdbFetch<{ results: any[] }>(`/watch/providers/${type}`, { watch_region: region });
  },

  // Discover Content By Watch Provider
  async discoverByProvider(
    type: 'movie' | 'tv',
    providerId: number,
    region: string = 'US',
    page: number = 1,
    filters?: Record<string, string>
  ): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return type === 'movie' ? mockPaginated(mock.MOCK_TRENDING_MOVIES) : mockPaginated(mock.MOCK_TV_SHOWS);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/discover/${type}`, {
      with_watch_providers: providerId.toString(),
      watch_region: region,
      page: page.toString(),
      sort_by: 'popularity.desc',
      ...filters,
    });
  },

  // Direct API Search with ML Fuzzy Typo Tolerance
  async search(query: string, page: number = 1): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    const q = query.trim();
    if (!q) {
      return { page: 1, results: [], total_pages: 1, total_results: 0 };
    }

    if (shouldEnableMock()) {
      const mock = await getMock();
      const allItems = [
        ...mock.MOCK_TRENDING_MOVIES.map((m: any) => ({ ...m, media_type: 'movie' as const })),
        ...mock.MOCK_TV_SHOWS.map((s: any) => ({ ...s, media_type: 'tv' as const })),
        ...mock.MOCK_BOLLYWOOD_MOVIES.map((m: any) => ({ ...m, media_type: 'movie' as const })),
        ...mock.MOCK_ANIME.map((s: any) => ({ ...s, media_type: 'tv' as const })),
      ];
      const { rankedResults } = rankSearchResults(allItems, q);
      return mockPaginated(rankedResults);
    }

    const { candidates } = getQueryCandidates(q);

    // Multi-stage Parallel Search across query candidate variations (typo expansion)
    const searchPromises = candidates.map((cand) =>
      tmdbFetch<PaginatedResponse<any>>('/search/multi', {
        query: cand,
        page: page.toString(),
        include_adult: 'true',
      }).catch(() => ({ results: [] }))
    );

    const responses = await Promise.all(searchPromises);
    const poolMap = new Map<number, any>();

    for (const data of responses) {
      if (data && data.results) {
        for (const item of data.results) {
          const type = item.media_type || (item.title ? 'movie' : item.name ? 'tv' : null);
          if (type && (type === 'movie' || type === 'tv') && !poolMap.has(item.id)) {
            poolMap.set(item.id, { ...item, media_type: type });
          }
        }
      }
    }

    let allItems = Array.from(poolMap.values());

    // Fallback: If multi-search is empty, query /search/movie directly across candidates
    if (allItems.length === 0) {
      const fallbackPromises = candidates.map((cand) =>
        tmdbFetch<PaginatedResponse<any>>('/search/movie', {
          query: cand,
          page: page.toString(),
          include_adult: 'true',
        }).catch(() => ({ results: [] }))
      );
      const fallbackResponses = await Promise.all(fallbackPromises);
      for (const data of fallbackResponses) {
        if (data && data.results) {
          for (const item of data.results) {
            if (!poolMap.has(item.id)) {
              poolMap.set(item.id, { ...item, media_type: 'movie' });
            }
          }
        }
      }
      allItems = Array.from(poolMap.values());
    }

    // Rank candidate items using Fuzzy ML Relevance Scoring
    const { rankedResults, suggestedQuery } = rankSearchResults(allItems, q);

    return {
      page: page,
      results: rankedResults,
      total_pages: 1,
      total_results: rankedResults.length,
      ...(suggestedQuery ? { suggestedQuery } : {}),
    } as any;
  },

  // Bollywood
  async getBollywood(page: number = 1): Promise<PaginatedResponse<TMDBMovie>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return mockPaginated(mock.MOCK_BOLLYWOOD_MOVIES);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie>>('/discover/movie', {
      with_original_language: 'hi',
      sort_by: 'popularity.desc',
      page: page.toString(),
    });
  },

  // Anime
  async getAnime(page: number = 1, kidsMode: boolean = false): Promise<PaginatedResponse<TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return mockPaginated(mock.MOCK_ANIME);
    }
    const params: Record<string, string> = {
      with_genres: kidsMode ? '16,10751,10762' : '16',
      with_original_language: 'ja',
      sort_by: 'popularity.desc',
      page: page.toString(),
    };
    if (kidsMode) {
      params.certification_country = 'US';
      params['certification.lte'] = 'PG';
    } else {
      params.with_keywords = '210024';
    }
    return tmdbFetch<PaginatedResponse<TMDBTVShow>>('/discover/tv', params);
  },

  // Top Rated
  async getTopRated(type: 'movie' | 'tv' = 'movie', page: number = 1): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      return type === 'movie'
        ? mockPaginated(mock.MOCK_TOP_RATED_MOVIES)
        : mockPaginated(mock.MOCK_TV_SHOWS);
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(
      `/${type}/top_rated`,
      { page: page.toString() }
    );
  },

  // Similar titles
  async getSimilar(type: 'movie' | 'tv', id: number): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    if (shouldEnableMock()) {
      const mock = await getMock();
      const items = type === 'movie' ? mock.MOCK_TRENDING_MOVIES : mock.MOCK_TV_SHOWS;
      return mockPaginated(items.filter((i: any) => i.id !== id).slice(0, 18));
    }
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/${type}/${id}/similar`);
  },
};

const clientCache = new Map<string, { data: any; timestamp: number }>();
const CLIENT_CACHE_TTL = 0; // 0ms = Always fetch fresh dynamic data on website load

export const tmdb = new Proxy(serverTmdb, {
  get(target, prop: string) {
    if (typeof window !== 'undefined') {
      return async (...args: any[]) => {
        const cacheKey = `${prop}:${JSON.stringify(args)}`;
        const cached = clientCache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CLIENT_CACHE_TTL) {
          return cached.data;
        }

        try {
          const res = await fetch('/api/tmdb', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: prop, args }),
          });

          if (!res.ok) {
            console.warn(`TMDB client action ${prop} returned ${res.status}`);
            return { page: 1, results: [], total_pages: 1, total_results: 0 };
          }

          const data = await res.json();
          clientCache.set(cacheKey, { data, timestamp: Date.now() });
          return data;
        } catch (err) {
          console.warn(`TMDB client call error on ${prop}:`, err);
          return { page: 1, results: [], total_pages: 1, total_results: 0 };
        }
      };
    }
    return Reflect.get(target, prop);
  },
}) as typeof serverTmdb;

// Genre label helper
import { GENRE_MAP, TV_GENRE_MAP } from './constants';
import page from '@/app/page';
import { q } from 'framer-motion/client';

function getGenreLabel(id: number): string {
  return GENRE_MAP[id] || TV_GENRE_MAP[id] || 'Unknown';
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  badge_color?: string;
  bg_gradient?: string;
}

export const FEATURED_PROVIDERS: WatchProvider[] = [
  { provider_id: 8, provider_name: 'Netflix', logo_path: '/pbpMk2vYvRziZWsVzrGIWkF209X.jpg', badge_color: '#E50914', bg_gradient: 'from-red-950/80 to-slate-900' },
  { provider_id: 9, provider_name: 'Amazon Prime Video', logo_path: '/g22x99h14u7V5m6K7g71R2c3Jp8.jpg', badge_color: '#00A8E1', bg_gradient: 'from-sky-950/80 to-slate-900' },
  { provider_id: 337, provider_name: 'Disney+', logo_path: '/97yvRBwAQ2z7uoN9vIKXtFxip2g.jpg', badge_color: '#113CCF', bg_gradient: 'from-blue-950/80 to-slate-900' },
  { provider_id: 350, provider_name: 'Apple TV+', logo_path: '/2E0gLMgL2iNmZg2D54Jq9M8i3sA.jpg', badge_color: '#A2A2A2', bg_gradient: 'from-slate-800 to-slate-950' },
  { provider_id: 15, provider_name: 'Hulu', logo_path: '/vDCo8XUaH0r1XvD8R1Yn6Y1Xj1n.jpg', badge_color: '#1CE783', bg_gradient: 'from-emerald-950/80 to-slate-900' },
  { provider_id: 1968, provider_name: 'Crunchyroll', logo_path: '/mN484MvRzB0jL9QpT1pT2qV73Sg.jpg', badge_color: '#FF6400', bg_gradient: 'from-orange-950/80 to-slate-900' },
  { provider_id: 386, provider_name: 'Peacock Premium', logo_path: '/8922xN2S4A1sH3wVb9kM2eR3P1A.jpg', badge_color: '#000000', bg_gradient: 'from-purple-950/80 to-slate-900' },
  { provider_id: 1899, provider_name: 'Max (HBO)', logo_path: '/f10zF893v8v9q794g2M4kP3a.jpg', badge_color: '#002BE7', bg_gradient: 'from-indigo-950/80 to-slate-900' },
  { provider_id: 531, provider_name: 'Paramount+', logo_path: '/1aE7K3vJ9w0X2yM9sK2N3P4a.jpg', badge_color: '#0064FF', bg_gradient: 'from-blue-950/80 to-slate-900' },
  { provider_id: 283, provider_name: 'Crunchyroll Amazon Channel', logo_path: '/mN484MvRzB0jL9QpT1pT2qV73Sg.jpg', badge_color: '#FF6400', bg_gradient: 'from-amber-950/80 to-slate-900' },
  { provider_id: 3, provider_name: 'Google Play Movies', logo_path: '/pTsyhV4L3eaByCG3Vf32voMwioE.jpg', badge_color: '#4285F4', bg_gradient: 'from-blue-900/80 to-slate-900' },
  { provider_id: 192, provider_name: 'YouTube Premium', logo_path: '/vDCo8XUaH0r1XvD8R1Yn6Y1Xj1n.jpg', badge_color: '#FF0000', bg_gradient: 'from-rose-950/80 to-slate-900' },
  { provider_id: 43, provider_name: 'Starz', logo_path: '/1X397h2R2k2X3yM9sK2N3P4a.jpg', badge_color: '#000000', bg_gradient: 'from-zinc-900 to-slate-950' },
  { provider_id: 37, provider_name: 'SHOWTIME', logo_path: '/2E0gLMgL2iNmZg2D54Jq9M8i3sA.jpg', badge_color: '#FF0000', bg_gradient: 'from-red-950/80 to-slate-900' },
  { provider_id: 257, provider_name: 'fuboTV', logo_path: '/f10zF893v8v9q794g2M4kP3a.jpg', badge_color: '#FF6000', bg_gradient: 'from-orange-950/80 to-slate-900' },
  { provider_id: 268, provider_name: 'BritBox', logo_path: '/97yvRBwAQ2z7uoN9vIKXtFxip2g.jpg', badge_color: '#001A4C', bg_gradient: 'from-sky-950/80 to-slate-900' },
  { provider_id: 387, provider_name: 'Peacock', logo_path: '/8922xN2S4A1sH3wVb9kM2eR3P1A.jpg', badge_color: '#000000', bg_gradient: 'from-purple-950/80 to-slate-900' },
  { provider_id: 538, provider_name: 'Plex', logo_path: '/mN484MvRzB0jL9QpT1pT2qV73Sg.jpg', badge_color: '#E5A00D', bg_gradient: 'from-amber-950/80 to-slate-900' },
];
