// Watchmode API Client — fetches streaming availability & deep links from Watchmode API

const WATCHMODE_API_KEY = process.env.WATCHMODE_API_KEY || '5UOJaHhvVvtSs4IsTlIu0pxQmdYYa8fXauM4IHgi';
const WATCHMODE_BASE = 'https://api.watchmode.com/v1';

export interface WatchmodeSource {
  source_id: number;
  name: string;
  type: 'sub' | 'rent' | 'buy' | 'free' | 'tve';
  region: string;
  ios_url: string | null;
  android_url: string | null;
  web_url: string | null;
  format: string | null;
  price: number | null;
  seasons?: number | null;
  episodes?: number | null;
}

// In-memory cache for API quota optimization
const cache = new Map<string, { data: WatchmodeSource[]; timestamp: number }>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function fetchWatchmodeSources(
  tmdbId: number,
  type: 'movie' | 'tv',
  region: string = 'US'
): Promise<WatchmodeSource[]> {
  const titleId = `${type === 'movie' ? 'movie' : 'tv'}-${tmdbId}`;
  const cacheKey = `${titleId}_${region}`;

  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `${WATCHMODE_BASE}/title/${titleId}/sources/?regions=${region}&apiKey=${WATCHMODE_API_KEY}`;
    const res = await fetch(url, {
      headers: {
        'Accept': 'application/json',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      console.warn(`Watchmode API error (${res.status}): ${res.statusText}`);
      return [];
    }

    const data: WatchmodeSource[] = await res.json();
    if (Array.isArray(data)) {
      // Deduplicate sources by name and type
      const uniqueMap = new Map<string, WatchmodeSource>();
      data.forEach((source) => {
        const key = `${source.name.toLowerCase()}_${source.type}`;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, source);
        }
      });
      const result = Array.from(uniqueMap.values());
      cache.set(cacheKey, { data: result, timestamp: Date.now() });
      return result;
    }
    return [];
  } catch (err) {
    console.error('Failed to fetch Watchmode sources:', err);
    return [];
  }
}
