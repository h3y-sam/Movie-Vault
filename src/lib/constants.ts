// Movie Vault Constants

export const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

export const IMAGE_SIZES = {
  poster: {
    small: 'w185',
    medium: 'w342',
    large: 'w500',
    original: 'original',
  },
  backdrop: {
    small: 'w300',
    medium: 'w780',
    large: 'w1280',
    original: 'original',
  },
  profile: {
    small: 'w45',
    medium: 'w185',
    large: 'h632',
    original: 'original',
  },
} as const;

export const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

export const TV_GENRE_MAP: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
};

export const LANGUAGE_FILTERS: Record<string, { code: string; label: string }> = {
  bollywood: { code: 'hi', label: 'Hindi' },
  hollywood: { code: 'en', label: 'English' },
  tamil: { code: 'ta', label: 'Tamil' },
  telugu: { code: 'te', label: 'Telugu' },
  malayalam: { code: 'ml', label: 'Malayalam' },
  kannada: { code: 'kn', label: 'Kannada' },
  bengali: { code: 'bn', label: 'Bengali' },
  marathi: { code: 'mr', label: 'Marathi' },
  punjabi: { code: 'pa', label: 'Punjabi' },
  japanese: { code: 'ja', label: 'Japanese' },
  korean: { code: 'ko', label: 'Korean' },
  chinese: { code: 'zh', label: 'Chinese' },
  spanish: { code: 'es', label: 'Spanish' },
  french: { code: 'fr', label: 'French' },
};

export interface StreamSource {
  name: string;
  url: (tmdbId: number, s?: number, e?: number) => string;
}

export const STREAM_SOURCES: { movie: StreamSource[]; tv: StreamSource[] } = {
  movie: [
    {
      name: 'Server 1 (Peachify)',
      url: (tmdbId: number) => `https://peachify.top/embed/movie/${tmdbId}?accent=e50914&dub=Hindi&quality=1080`,
    },
    {
      name: 'Server 2 (StreamIMDB)',
      url: (tmdbId: number) => `https://streamimdb.ru/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 3 (VSEmbed)',
      url: (tmdbId: number) => `https://vsembed.su/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 4 (VidLink)',
      url: (tmdbId: number) => `https://vidlink.pro/movie/${tmdbId}?primaryColor=e50914&nextbutton=true&autoplay=true`,
    },
    {
      name: 'Server 5 (VidKing)',
      url: (tmdbId: number) => `https://www.vidking.net/embed/movie/${tmdbId}?color=e50914&autoPlay=true`,
    },
    {
      name: 'Server 6 (VidRock)',
      url: (tmdbId: number) => `https://vidrock.ru/movie/${tmdbId}`,
    },
    {
      name: 'Server 7 (Videasy)',
      url: (tmdbId: number) => `https://player.videasy.net/movie/${tmdbId}?color=e50914&overlay=true`,
    },
    {
      name: 'Server 8 (2Embed)',
      url: (tmdbId: number) => `https://www.2embed.cc/embed/${tmdbId}`,
    },
    {
      name: 'Server 9 (VidSrc)',
      url: (tmdbId: number) => `https://vidsrc.to/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 10 (111Movies)',
      url: (tmdbId: number) => `https://111movies.net/movie/${tmdbId}`,
    },
    {
      name: 'Server 11 (VidNest)',
      url: (tmdbId: number) => `https://vidnest.fun/movie/${tmdbId}`,
    },
    {
      name: 'Server 12 (EmbedMaster)',
      url: (tmdbId: number) => `https://embedmaster.link/movie/${tmdbId}`,
    },
    {
      name: 'Server 13 (VidFast 4k)',
      url: (tmdbId: number) => `https://vidfast.pro/movie/${tmdbId}`,
    },
    {
      name: 'Server 14 (NontonGo)',
      url: (tmdbId: number) => `https://www.nontongo.win/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 15 (Vidora)',
      url: (tmdbId: number) => `https://vidora.stream/movie/${tmdbId}`,
    },
    {
      name: 'Server 16 (AutoEmbed)',
      url: (tmdbId: number) => `https://player.autoembed.cc/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 17 (VidSrcSu)',
      url: (tmdbId: number) => `https://vidsrc.su/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 18 (123Embed)',
      url: (tmdbId: number) => `https://play.123embed.net/movie/${tmdbId}`,
    },
    {
      name: 'Server 19 (Flicky)',
      url: (tmdbId: number) => `https://flicky.host/embed/movie/?id=${tmdbId}`,
    },
    {
      name: 'Server 20 (EmbedSu)',
      url: (tmdbId: number) => `https://embed.su/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 21 (SuperEmbed)',
      url: (tmdbId: number) => `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1`,
    },
    {
      name: 'Server 22 (SmashyStream)',
      url: (tmdbId: number) => `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}`,
    },
    {
      name: 'Server 23 (FilmU Embed)',
      url: (tmdbId: number) => `https://embed.filmu.in/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 24 (Vidcore)',
      url: (tmdbId: number) => `https://vidcore.org/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 25 (MoviesAPI)',
      url: (tmdbId: number) => `https://moviesapi.club/tv/${tmdbId}`,
    },
    {
      name: 'Server 26 (CineSrc)',
      url: (tmdbId: number) => `https://cinesrc.st/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 27 (Embed-API)',
      url: (tmdbId: number) => `https://embed-api.stream/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 28 (Vidapi)',
      url: (tmdbId: number) => `https://vidapi.xyz/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 29 (VidSrc Hair)',
      url: (tmdbId: number) => `https://vidsrc.hair/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 30 (AutoEmbed App)',
      url: (tmdbId: number) => `https://player.autoembed.app/embed/movie/${tmdbId}`,
    },
  ],
  tv: [
    {
      name: 'Server 1 (Peachify)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://peachify.top/embed/tv/${tmdbId}/${s}/${e}?accent=e50914&dub=Hindi&quality=1080&autoNext=true&showNextBtn=true`,
    },
    {
      name: 'Server 2 (StreamIMDB)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://streamimdb.ru/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 3 (VSEmbed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vsembed.su/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 4 (VidLink)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidlink.pro/tv/${tmdbId}/${s}/${e}?primaryColor=e50914&nextbutton=true&autoplay=true`,
    },
    {
      name: 'Server 5 (VidKing)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://www.vidking.net/embed/tv/${tmdbId}/${s}/${e}?color=e50914&autoPlay=true&nextEpisode=true&episodeSelector=true`,
    },
    {
      name: 'Server 6 (VidRock)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidrock.ru/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 7 (Videasy)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://player.videasy.net/tv/${tmdbId}/${s}/${e}?color=e50914&nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true&overlay=true`,
    },
    {
      name: 'Server 8 (2Embed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://www.2embed.cc/embedtv/${tmdbId}&s=${s}&e=${e}`,
    },
    {
      name: 'Server 9 (VidSrc)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidsrc.to/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 10 (111Movies)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://111movies.net/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 11 (VidNest)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidnest.fun/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 12 (EmbedMaster)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://embedmaster.link/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 13 (VidFast 4k)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidfast.pro/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 14 (NontonGo)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://www.nontongo.win/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 15 (Vidora)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidora.stream/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 16 (AutoEmbed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://player.autoembed.cc/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 17 (VidSrcSu)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidsrc.su/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 18 (123Embed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://play.123embed.net/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 19 (Flicky)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://flicky.host/embed/tv/?id=${tmdbId}&s=${s}&e=${e}`,
    },
    {
      name: 'Server 20 (EmbedSu)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://embed.su/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 21 (SuperEmbed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1&s=${s}&e=${e}`,
    },
    {
      name: 'Server 22 (SmashyStream)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}&season=${s}&episode=${e}`,
    },
    {
      name: 'Server 23 (FilmU Embed)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://embed.filmu.in/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 24 (Vidcore)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidcore.org/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 25 (MoviesAPI)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://moviesapi.club/tv/${tmdbId}-${s}-${e}`,
    },
    {
      name: 'Server 26 (CineSrc)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://cinesrc.st/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 27 (Embed-API)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://embed-api.stream/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 28 (Vidapi)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidapi.xyz/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 29 (VidSrc Hair)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://vidsrc.hair/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 30 (AutoEmbed App)',
      url: (tmdbId: number, s?: number, e?: number) =>
        `https://player.autoembed.app/embed/tv/${tmdbId}/${s}/${e}`,
    },
  ],
};

export const NAV_LINKS = [
  { label: 'Home', href: '/browse' },
  { label: 'Trending', href: '/trending' },
  { label: 'Movies', href: '/movies' },
  { label: 'TV Shows', href: '/series' },
  { label: 'Anime', href: '/anime' },
  { label: 'Live TV', href: '/livetv' },
];

export const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'primary_release_date.desc', label: 'Newest First' },
  { value: 'primary_release_date.asc', label: 'Oldest First' },
  { value: 'original_title.asc', label: 'Title A-Z' },
];
