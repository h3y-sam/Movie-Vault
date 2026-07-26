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

export const STREAM_SOURCES = {
  movie: [
    {
      name: 'Server 1 (VidSrc - Multi-Audio)',
      url: (tmdbId: number) => `https://vidsrc.me/embed/movie?tmdb=${tmdbId}`,
    },
    {
      name: 'Server 2 (VidKing)',
      url: (tmdbId: number) => `https://www.vidking.net/embed/movie/${tmdbId}?color=e50914&autoPlay=true`,
    },
    {
      name: 'Server 3 (Videasy - Dual Audio)',
      url: (tmdbId: number) => `https://player.videasy.net/movie/${tmdbId}?color=e50914&overlay=true`,
    },
    {
      name: 'Server 4 (CinemaOS)',
      url: (tmdbId: number) => `https://cinemaos.net/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 5 (VidRock)',
      url: (tmdbId: number) => `https://vidrock.ru/movie/${tmdbId}`,
    },
    {
      name: 'Server 6 (VsEmbed)',
      url: (tmdbId: number) => `https://vsembed.su/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 7 (MultiEmbed - Hindi & Dual Audio)',
      url: (tmdbId: number) => `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1`,
    },
    {
      name: 'Server 8 (VidSrc.to)',
      url: (tmdbId: number) => `https://vidsrc.to/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 9 (VidLink - Dual Audio)',
      url: (tmdbId: number) => `https://vidlink.pro/movie/${tmdbId}?primaryColor=e50914&nextbutton=true&autoplay=true`,
    },
    {
      name: 'Server 10 (AutoEmbed - Hindi Dub)',
      url: (tmdbId: number) => `https://player.autoembed.cc/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 11 (VidFast)',
      url: (tmdbId: number) => `https://vidfast.pro/movie/${tmdbId}`,
    },
    {
      name: 'Server 12 (111Movies)',
      url: (tmdbId: number) => `https://111movies.net/movie/${tmdbId}`,
    },
    {
      name: 'Server 13 (VidOra)',
      url: (tmdbId: number) => `https://vidora.stream/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 14 (SmashyStream - Hindi & Dual Audio)',
      url: (tmdbId: number) => `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}`,
    },
    {
      name: 'Server 15 (VidSrc.cc - Dual Audio)',
      url: (tmdbId: number) => `https://vidsrc.cc/v2/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 16 (VidSrc.xyz)',
      url: (tmdbId: number) => `https://vidsrc.xyz/embed/movie?tmdb=${tmdbId}`,
    },
    {
      name: 'Server 17 (VidSrc.icu - Multi-Language)',
      url: (tmdbId: number) => `https://vidsrc.icu/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 18 (Embed.su)',
      url: (tmdbId: number) => `https://embed.su/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 19 (2Embed - Dual Audio)',
      url: (tmdbId: number) => `https://www.2embed.cc/embed/${tmdbId}`,
    },
    {
      name: 'Server 20 (VidBinge)',
      url: (tmdbId: number) => `https://vidbinge.dev/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 21 (VidSrc.vip)',
      url: (tmdbId: number) => `https://vidsrc.vip/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 22 (VidSrc.net)',
      url: (tmdbId: number) => `https://vidsrc.net/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 23 (AutoEmbed.co - Hindi Dub)',
      url: (tmdbId: number) => `https://autoembed.co/movie/tmdb/${tmdbId}`,
    },
    {
      name: 'Server 24 (Frembed)',
      url: (tmdbId: number) => `https://frembed.live/api/film.php?id=${tmdbId}`,
    },
    {
      name: 'Server 25 (HydraHD)',
      url: (tmdbId: number) => `https://hydrahd.com/embed/${tmdbId}`,
    },
    {
      name: 'Server 26 (Peachify)',
      url: (tmdbId: number) => `https://peachify.top/embed/movie/${tmdbId}`,
    },
    {
      name: 'Server 27 (MovieAPI - Hindi & Dual Audio)',
      url: (tmdbId: number) => `https://movieapi.club/movie/${tmdbId}`,
    },
    {
      name: 'Server 28 (FlixHQ - Multi-Audio)',
      url: (tmdbId: number) => `https://embed.flixhq.to/movie/${tmdbId}`,
    },
    {
      name: 'Server 29 (EmbedClan - Dual Audio)',
      url: (tmdbId: number) => `https://embedclan.com/embed/movie/${tmdbId}`,
    },
  ],
  tv: [
    {
      name: 'Server 1 (VidSrc - Multi-Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.me/embed/tv?tmdb=${tmdbId}&season=${s}&episode=${e}`,
    },
    {
      name: 'Server 2 (VidKing)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://www.vidking.net/embed/tv/${tmdbId}/${s}/${e}?color=e50914&autoPlay=true&nextEpisode=true&episodeSelector=true`,
    },
    {
      name: 'Server 3 (Videasy - Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://player.videasy.net/tv/${tmdbId}/${s}/${e}?color=e50914&nextEpisode=true&autoplayNextEpisode=true&episodeSelector=true&overlay=true`,
    },
    {
      name: 'Server 4 (CinemaOS)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://cinemaos.net/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 5 (VidRock)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidrock.ru/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 6 (VsEmbed)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vsembed.su/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 7 (MultiEmbed - Hindi & Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1&s=${s}&e=${e}`,
    },
    {
      name: 'Server 8 (VidSrc.to)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.to/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 9 (VidLink - Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidlink.pro/tv/${tmdbId}/${s}/${e}?primaryColor=e50914&nextbutton=true&autoplay=true`,
    },
    {
      name: 'Server 10 (AutoEmbed - Hindi Dub)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://player.autoembed.cc/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 11 (VidFast)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidfast.pro/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 12 (111Movies)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://111movies.net/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 13 (VidOra)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidora.stream/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 14 (SmashyStream - Hindi & Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}&season=${s}&episode=${e}`,
    },
    {
      name: 'Server 15 (VidSrc.cc - Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.cc/v2/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 16 (VidSrc.xyz)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.xyz/embed/tv?tmdb=${tmdbId}&season=${s}&episode=${e}`,
    },
    {
      name: 'Server 17 (VidSrc.icu - Multi-Language)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.icu/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 18 (Embed.su)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://embed.su/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 19 (2Embed - Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://www.2embed.cc/embedtv/${tmdbId}&s=${s}&e=${e}`,
    },
    {
      name: 'Server 20 (VidBinge)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidbinge.dev/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 21 (VidSrc.vip)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.vip/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 22 (VidSrc.net)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://vidsrc.net/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 23 (AutoEmbed.co - Hindi Dub)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://autoembed.co/tv/tmdb/${tmdbId}-${s}-${e}`,
    },
    {
      name: 'Server 24 (Frembed)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://frembed.live/api/serie.php?id=${tmdbId}&s=${s}&e=${e}`,
    },
    {
      name: 'Server 25 (HydraHD)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://hydrahd.com/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 26 (Peachify)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://peachify.top/embed/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 27 (MovieAPI - Hindi & Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://movieapi.club/tv/${tmdbId}-${s}-${e}`,
    },
    {
      name: 'Server 28 (FlixHQ - Multi-Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://embed.flixhq.to/tv/${tmdbId}/${s}/${e}`,
    },
    {
      name: 'Server 29 (EmbedClan - Dual Audio)',
      url: (tmdbId: number, s: number, e: number) =>
        `https://embedclan.com/embed/tv/${tmdbId}/${s}/${e}`,
    },
  ],
} as const;

export const NAV_LINKS = [
  { label: 'Home', href: '/browse' },
  { label: 'Movies', href: '/movies' },
  { label: 'Series', href: '/series' },
  { label: 'Anime', href: '/anime' },
  { label: 'Bollywood', href: '/bollywood' },
  { label: 'Live TV', href: '/livetv' },
  { label: 'My List', href: '/watchlist' },
];

export const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'primary_release_date.desc', label: 'Newest First' },
  { value: 'primary_release_date.asc', label: 'Oldest First' },
  { value: 'original_title.asc', label: 'Title A-Z' },
];
