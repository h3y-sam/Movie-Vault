export interface ProviderSource {
  id: string;
  name: string;
  type: 'embed' | 'hls' | 'torrent';
  languages: string[];
  dubSupport: boolean;
  getUrl: (tmdbId: number, type: 'movie' | 'tv', season?: number, episode?: number, lang?: string) => string;
}

export const PROVIDER_REGISTRY: ProviderSource[] = [
  {
    id: 'peachify-hindi',
    name: 'Peachify (Hindi Dubbed)',
    type: 'embed',
    languages: ['Hindi', 'English'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://peachify.top/embed/movie/${tmdbId}?accent=e50914&dub=Hindi&quality=1080`
        : `https://peachify.top/embed/tv/${tmdbId}/${season}/${episode}?accent=e50914&dub=Hindi&quality=1080`,
  },
  {
    id: 'peachify-eng',
    name: 'Peachify (English / Original)',
    type: 'embed',
    languages: ['English'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://peachify.top/embed/movie/${tmdbId}?accent=e50914&quality=1080`
        : `https://peachify.top/embed/tv/${tmdbId}/${season}/${episode}?accent=e50914&quality=1080`,
  },
  {
    id: 'embed-api',
    name: 'Server 3 (Embed-API)',
    type: 'embed',
    languages: ['English', 'Multi'],
    dubSupport: false,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://embed-api.stream/embed/movie/${tmdbId}`
        : `https://embed-api.stream/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'filmu',
    name: 'Server 1 (FilmU Embed)',
    type: 'embed',
    languages: ['Hindi', 'English', 'Tamil', 'Telugu'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://embed.filmu.in/embed/movie/${tmdbId}`
        : `https://embed.filmu.in/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'vidlink',
    name: 'VidLink (Ultra HD)',
    type: 'embed',
    languages: ['English', 'Multi'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://vidlink.pro/movie/${tmdbId}?primaryColor=e50914&nextbutton=true&autoplay=true`
        : `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?primaryColor=e50914&nextbutton=true&autoplay=true`,
  },
  {
    id: 'videasy',
    name: 'Videasy Engine',
    type: 'embed',
    languages: ['English', 'Multi'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://player.videasy.net/movie/${tmdbId}?color=e50914&overlay=true`
        : `https://player.videasy.net/tv/${tmdbId}/${season}/${episode}?color=e50914&overlay=true`,
  },
  {
    id: 'vidsrc-to',
    name: 'VidSrc Primary',
    type: 'embed',
    languages: ['English'],
    dubSupport: false,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://vidsrc.to/embed/movie/${tmdbId}`
        : `https://vidsrc.to/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'smashystream',
    name: 'SmashyStream',
    type: 'embed',
    languages: ['English', 'Multi'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}`
        : `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}&season=${season}&episode=${episode}`,
  },
  {
    id: '2embed',
    name: '2Embed Engine',
    type: 'embed',
    languages: ['English'],
    dubSupport: false,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://www.2embed.cc/embed/${tmdbId}`
        : `https://www.2embed.cc/embedtv/${tmdbId}&s=${season}&e=${episode}`,
  },
  {
    id: 'cinesrc',
    name: 'CineSrc Server',
    type: 'embed',
    languages: ['English'],
    dubSupport: false,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://cinesrc.st/embed/movie/${tmdbId}`
        : `https://cinesrc.st/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'torrentio-gateway',
    name: 'Torrentio P2P Gateway',
    type: 'embed',
    languages: ['Multi-Lang', 'English', 'Hindi'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://torrentio.strem.fun/stream/movie/${tmdbId}.json`
        : `https://torrentio.strem.fun/stream/series/${tmdbId}:${season}:${episode}.json`,
  },
  {
    id: 'autoembed-4k',
    name: 'AutoEmbed 4K Engine',
    type: 'embed',
    languages: ['English', 'Multi-Lang'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://autoembed.co/movie/tmdb/${tmdbId}`
        : `https://autoembed.co/tv/tmdb/${tmdbId}-${season}-${episode}`,
  },
  {
    id: 'vidsrc-hair',
    name: 'VidSrc Hair (Multi-Lang)',
    type: 'embed',
    languages: ['Hindi', 'English', 'Multi-Lang'],
    dubSupport: true,
    getUrl: (tmdbId, type, season, episode) =>
      type === 'movie'
        ? `https://vidsrc.hair/embed/movie/${tmdbId}`
        : `https://vidsrc.hair/embed/tv/${tmdbId}/${season}/${episode}`,
  },
];
