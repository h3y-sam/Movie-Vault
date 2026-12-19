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
  return process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '';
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

  if (!token && !apiKey) {
    return { page: 1, results: [], total_pages: 1, total_results: 0 } as unknown as T;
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

export function getYear(dateStr?: string | null): string {
  return dateStr ? dateStr.split('-')[0] : 'TBA';
}

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbKeyword {
  id: number;
  name: string;
}

// --- Public API ---

const serverTmdb = {
  // Trending
  async getTrending(type: string = 'all', period: string = 'week'): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/trending/${type}/${period}`);
  },

  async getGenres(type: 'movie' | 'tv' = 'movie'): Promise<{ genres: TmdbGenre[] }> {
    return tmdbFetch<{ genres: TmdbGenre[] }>(`/genre/${type}/list`, { language: 'en-US' });
  },

  async searchKeywords(query: string, page: number = 1): Promise<PaginatedResponse<TmdbKeyword>> {
    const q = query.trim();
    if (!q) return { page: 1, results: [], total_pages: 1, total_results: 0 };
    return tmdbFetch<PaginatedResponse<TmdbKeyword>>('/search/keyword', {
      query: q,
      page: page.toString(),
    });
  },

  // Movies
  async getMovies(category: string = 'popular', page: number = 1): Promise<PaginatedResponse<TMDBMovie>> {
    return tmdbFetch<PaginatedResponse<TMDBMovie>>(`/movie/${category}`, {
      page: page.toString(),
    });
  },

  // Movie Detail
  async getMovieDetail(id: number) {
    return tmdbFetch<TMDBMovie>(`/movie/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations,watch/providers',
    });
  },

  // TV Shows
  async getTVShows(category: string = 'popular', page: number = 1): Promise<PaginatedResponse<TMDBTVShow>> {
    return tmdbFetch<PaginatedResponse<TMDBTVShow>>(`/tv/${category}`, {
      page: page.toString(),
    });
  },

  // TV Detail
  async getTVDetail(id: number) {
    return tmdbFetch<TMDBTVShow>(`/tv/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations,watch/providers',
    });
  },

  // TV Season Detail
  async getTVSeason(tvId: number, seasonNumber: number) {
    return tmdbFetch<{ episodes: any[] }>(`/tv/${tvId}/season/${seasonNumber}`);
  },

  // Discover
  async discover(type: 'movie' | 'tv', filters: Record<string, string>): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/discover/${type}`, filters);
  },

  // Get Official Watch Providers List from TMDB
  async getWatchProviders(type: 'movie' | 'tv' = 'movie', region: string = 'US'): Promise<{ results: any[] }> {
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
    return tmdbFetch<PaginatedResponse<TMDBMovie>>('/discover/movie', {
      with_original_language: 'hi',
      sort_by: 'popularity.desc',
      page: page.toString(),
    });
  },

  // Anime
  async getAnime(page: number = 1, kidsMode: boolean = false): Promise<PaginatedResponse<TMDBTVShow>> {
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
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(
      `/${type}/top_rated`,
      { page: page.toString() }
    );
  },

  // Similar titles
  async getSimilar(type: 'movie' | 'tv', id: number): Promise<PaginatedResponse<TMDBMovie | TMDBTVShow>> {
    return tmdbFetch<PaginatedResponse<TMDBMovie | TMDBTVShow>>(`/${type}/${id}/similar`);
  },
};

export const tmdb = new Proxy(serverTmdb, {
  get(target, prop: string) {
    if (typeof window !== 'undefined') {
      return async (...args: any[]) => {
        try {
          const res = await fetch('/api/tmdb', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: prop, args }),
            cache: 'no-store',
          });

          if (!res.ok) {
            console.warn(`TMDB client action ${prop} returned ${res.status}`);
            return { page: 1, results: [], total_pages: 1, total_results: 0 };
          }

          return await res.json();
        } catch (err) {
          console.warn(`TMDB client call error on ${prop}:`, err);
          return { page: 1, results: [], total_pages: 1, total_results: 0 };
        }
      };
    }
    return Reflect.get(target, prop);
  },
}) as typeof serverTmdb;

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  badge_color?: string;
  bg_gradient?: string;
}


