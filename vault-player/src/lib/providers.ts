export interface StreamProvider {
  id: string;
  name: string;
  languages: string[];
  dubSupport: boolean;
  getUrl: (tmdbId: number, type: 'movie' | 'tv', season?: number, episode?: number) => string;
}

export const PLAYER_PROVIDERS: StreamProvider[] = [
  {
    id: 'vidlink-ultra',
    name: 'VidLink Ultra 1080p Stream Node',
    languages: ['English', 'Multi'],
    dubSupport: true,
    getUrl: (id, type, s = 1, e = 1) =>
      type === 'movie'
        ? `https://vidlink.pro/movie/${id}?primaryColor=e50914&autoplay=true`
        : `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=e50914&autoplay=true`,
  },
  {
    id: 'videasy-engine',
    name: 'Videasy Dynamic Stream Node',
    languages: ['English', 'Multi'],
    dubSupport: false,
    getUrl: (id, type, s = 1, e = 1) =>
      type === 'movie'
        ? `https://player.videasy.net/movie/${id}?color=e50914`
        : `https://player.videasy.net/tv/${id}/${s}/${e}?color=e50914`,
  },
  {
    id: 'embed-api-fast',
    name: 'Embed-API Fast Stream Node',
    languages: ['English', 'Multi'],
    dubSupport: false,
    getUrl: (id, type, s = 1, e = 1) =>
      type === 'movie'
        ? `https://embed-api.stream/embed/movie/${id}`
        : `https://embed-api.stream/embed/tv/${id}/${s}/${e}`,
  },
  {
    id: 'peachify-hindi',
    name: 'Peachify (Hindi Dubbed Stream)',
    languages: ['Hindi', 'English'],
    dubSupport: true,
    getUrl: (id, type, s = 1, e = 1) =>
      type === 'movie'
        ? `https://peachify.top/embed/movie/${id}?accent=e50914&dub=Hindi`
        : `https://peachify.top/embed/tv/${id}/${s}/${e}?accent=e50914&dub=Hindi`,
  },
  {
    id: 'smashystream-multi',
    name: 'SmashyStream Multi-Audio Node',
    languages: ['Multi-Lang'],
    dubSupport: true,
    getUrl: (id, type, s = 1, e = 1) =>
      type === 'movie'
        ? `https://embed.smashystream.com/playere.php?tmdb=${id}`
        : `https://embed.smashystream.com/playere.php?tmdb=${id}&season=${s}&episode=${e}`,
  },
];
