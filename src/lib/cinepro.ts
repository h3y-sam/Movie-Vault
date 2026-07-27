// CinePro Core Stream Scraper Utility

export interface CineProStream {
  id: string;
  name: string;
  url: string;
  quality: string;
  type: 'hls' | 'mp4' | 'iframe';
  headers?: Record<string, string>;
}

export interface CineProResponse {
  success: boolean;
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  streams: CineProStream[];
  primaryEmbed?: string;
}

const CINEPRO_API_BASE = 'https://api.cinepro.cc/v1';

export async function getCineProStreams(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  season: number = 1,
  episode: number = 1
): Promise<CineProResponse> {
  const isMovie = mediaType === 'movie';
  const embedUrl = isMovie
    ? `https://api.cinepro.cc/embed/movie/${tmdbId}`
    : `https://api.cinepro.cc/embed/tv/${tmdbId}/${season}/${episode}`;

  try {
    const endpoint = isMovie
      ? `${CINEPRO_API_BASE}/stream/movie/${tmdbId}`
      : `${CINEPRO_API_BASE}/stream/tv/${tmdbId}/${season}/${episode}`;

    const res = await fetch(endpoint, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      next: { revalidate: 3600 },
    });

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.streams) && data.streams.length > 0) {
        return {
          success: true,
          tmdbId,
          mediaType,
          streams: data.streams,
          primaryEmbed: embedUrl,
        };
      }
    }
  } catch (err) {
    console.warn('CinePro API direct scrape fallback:', err);
  }

  // Failover response using CinePro embed gateway
  return {
    success: true,
    tmdbId,
    mediaType,
    streams: [
      {
        id: 'cinepro-primary',
        name: 'CinePro Primary Engine',
        url: embedUrl,
        quality: '1080p Auto',
        type: 'iframe',
      },
    ],
    primaryEmbed: embedUrl,
  };
}
