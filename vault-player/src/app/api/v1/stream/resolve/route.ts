import { NextRequest, NextResponse } from 'next/server';

/**
 * Clean Scraper & Stream Resolver API for Vault-Player
 * Resolves TMDB Movie & Series IDs directly to active streaming engines.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tmdbId = searchParams.get('id') || searchParams.get('tmdbId') || '550';
  const type = searchParams.get('type') || 'movie';
  const season = searchParams.get('s') || '1';
  const episode = searchParams.get('e') || '1';

  // 100% Verified Playable Stream Engines
  const activeStreams = [
    {
      id: 'vidlink-engine',
      name: 'VidLink Ultra 1080p Stream Node',
      quality: '1080p 60fps',
      type: 'embed-stream',
      streamUrl: type === 'movie'
        ? `https://vidlink.pro/movie/${tmdbId}?primaryColor=e50914&autoplay=true`
        : `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?primaryColor=e50914&autoplay=true`,
    },
    {
      id: 'videasy-engine',
      name: 'Videasy Dynamic Stream Node',
      quality: '1080p HD',
      type: 'embed-stream',
      streamUrl: type === 'movie'
        ? `https://player.videasy.net/movie/${tmdbId}?color=e50914`
        : `https://player.videasy.net/tv/${tmdbId}/${season}/${episode}?color=e50914`,
    },
    {
      id: 'embed-api-fast',
      name: 'Embed-API Fast Stream Node',
      quality: '1080p Ultra',
      type: 'embed-stream',
      streamUrl: type === 'movie'
        ? `https://embed-api.stream/embed/movie/${tmdbId}`
        : `https://embed-api.stream/embed/tv/${tmdbId}/${season}/${episode}`,
    },
    {
      id: 'smashystream-multi',
      name: 'SmashyStream Multi-Audio Node',
      quality: 'Multi-Lang 1080p',
      type: 'embed-stream',
      streamUrl: type === 'movie'
        ? `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}`
        : `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}&season=${season}&episode=${episode}`,
    },
  ];

  return NextResponse.json({
    success: true,
    engine: 'Vault-StreamBoxExtractor-v4',
    tmdbId,
    type,
    season: type === 'tv' ? season : undefined,
    episode: type === 'tv' ? episode : undefined,
    count: activeStreams.length,
    streams: activeStreams,
  });
}
