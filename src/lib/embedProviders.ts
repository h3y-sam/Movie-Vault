export interface EmbedProvider {
  id: string;
  name: string;
  note?: string;
  movieUrl: (tmdbId: number) => string;
  tvUrl: (tmdbId: number, season: number, episode: number) => string;
}

/**
 * Third-party embed fallbacks (multi-server / multilingual where available).
 * MovieBox (local backend) remains the primary/default playback source.
 */
export const EMBED_FALLBACK_PROVIDERS: EmbedProvider[] = [
  {
    id: 'vidora',
    name: 'Vidora (Multi-server / 4K)',
    note: 'Fast multi-source player (4K/subs/dubs)',
    movieUrl: (id) => `https://vidora.ac/movie/${id}?nextbutton=true&autoplay=false`,
    tvUrl: (id, s, e) => `https://vidora.ac/tv/${id}/${s}/${e}?nextbutton=true&autoplay=false`,
  },
  {
    id: 'embedmaster',
    name: 'EmbedMaster (Multi-server)',
    note: 'Multi-server embed (TMDB/IMDb)',
    movieUrl: (id) => `https://embedmaster.link/movie/${id}`,
    tvUrl: (id, s, e) => `https://embedmaster.link/tv/${id}/${s}/${e}`,
  },
  {
    id: 'filmu',
    name: 'FilmU (Multi-server)',
    note: 'Multi-server embed',
    movieUrl: (id) => `https://embed.filmu.in/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://embed.filmu.in/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'smashystream',
    name: 'SmashyStream (Multi-server)',
    note: 'Multi-server embed',
    movieUrl: (id) => `https://embed.smashystream.com/playere.php?tmdb=${id}`,
    tvUrl: (id, s, e) => `https://embed.smashystream.com/playere.php?tmdb=${id}&season=${s}&episode=${e}`,
  },
  {
    id: 'cinesrc',
    name: 'CineSrc (Multi-server)',
    note: 'Multi-source embed',
    movieUrl: (id) => `https://cinesrc.st/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://cinesrc.st/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'peachify',
    name: 'Peachify (Multi-server)',
    note: 'Multi-server / multilingual embed',
    movieUrl: (id) => `https://peachify.net/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://peachify.net/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: '2embed',
    name: '2Embed (Multi-server)',
    note: 'Multi-server embed',
    movieUrl: (id) => `https://www.2embed.cc/embed/${id}`,
    tvUrl: (id, s, e) => `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}`,
  },
  {
    id: 'vidsrc',
    name: 'VidSrc (Multi-server)',
    note: 'Multi-source embed',
    movieUrl: (id) => `https://vidsrc.to/embed/movie/${id}`,
    tvUrl: (id, s, e) => `https://vidsrc.to/embed/tv/${id}/${s}/${e}`,
  },
];

export function getEmbedProvider(id: string): EmbedProvider | undefined {
  return EMBED_FALLBACK_PROVIDERS.find((provider) => provider.id === id);
}
