import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title') || '';
  const imdbId = searchParams.get('imdbId') || '';
  const mediaType = searchParams.get('type') || 'movie';
  const tmdbId = searchParams.get('tmdbId') || '';

  if (!title && !imdbId && !tmdbId) {
    return NextResponse.json({ success: false, error: 'Missing media title or ID' }, { status: 400 });
  }

  try {
    const torrentQualities: any[] = [];
    const archiveItems: any[] = [];
    const isUnknownTitle = !title || title === 'Unknown Movie' || title === 'Unknown Media';
    const cleanTitle = isUnknownTitle
      ? ''
      : title.replace(/\[.*?\]|\(.*?\)/g, '').replace(/[^a-zA-Z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

    // 1. Fetch YTS Torrents if movie using multi-term search fallback with timeout and silent error handling
    if (mediaType === 'movie' && (imdbId || cleanTitle)) {
      try {
        const searchTerms = [imdbId, cleanTitle].filter((t): t is string => Boolean(t && t.length > 1));

        for (const term of searchTerms) {
          if (torrentQualities.length > 0) break;
          try {
            const ytsRes = await fetch(
              `https://yts.mx/api/v2/list_movies.json?query_term=${encodeURIComponent(term)}`,
              {
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
                signal: AbortSignal.timeout(2000),
              }
            );
            if (ytsRes.ok) {
              const ytsData = await ytsRes.json();
              const movie = ytsData?.data?.movies?.[0];
              if (movie?.torrents) {
                movie.torrents.forEach((t: any) => {
                  const magnet = `magnet:?xt=urn:btih:${t.hash}&dn=${encodeURIComponent(
                    movie.title || cleanTitle || 'Movie'
                  )}&tr=udp://open.demonii.com:1337/announce&tr=udp://tracker.openbittorrent.com:80&tr=udp://tracker.coppersurfer.tk:6969&tr=udp://glotorrents.pw:6969/announce&tr=udp://tracker.opentrackr.org:1337/announce`;

                  torrentQualities.push({
                    quality: t.quality === '2160p' ? '4K Ultra HD (2160p)' : t.quality === '1080p' ? '1080p Full HD' : `${t.quality} HD`,
                    rawQuality: t.quality,
                    size: t.size,
                    type: t.type ? t.type.toUpperCase() : 'WEB',
                    seeds: t.seeds || 0,
                    peers: t.peers || 0,
                    torrentUrl: t.url,
                    magnetUrl: magnet,
                  });
                });
              }
            }
          } catch {
            // Ignore DNS/network errors for YTS in blocked regions
          }
        }
      } catch {}
    }

    // 2. Direct Quality Download Servers (Always available for 480p, 720p, 1080p, 4K)
    const directQualities = [
      {
        quality: '4K Ultra HD (2160p)',
        badge: '4K 2160p',
        size: '~4.5 GB - 8 GB',
        format: 'MKV / MP4',
        serverName: 'MultiEmbed 4K Direct Server',
        downloadUrl: mediaType === 'movie'
          ? `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1`
          : `https://multiembed.mov/directstream.php?video_id=${tmdbId}&tmdb=1&s=1&e=1`,
        mirrorUrl: `https://vegamovies.net/?s=${encodeURIComponent(cleanTitle)}`,
        mirrorName: 'Vegamovies 4K GDrive',
        color: 'rose',
      },
      {
        quality: '1080p Full HD',
        badge: '1080p FHD',
        size: '~1.8 GB - 2.5 GB',
        format: 'MP4 / MKV',
        serverName: 'VidLink 1080p Direct Server',
        downloadUrl: mediaType === 'movie'
          ? `https://vidlink.pro/movie/${tmdbId}`
          : `https://vidlink.pro/tv/${tmdbId}/1/1`,
        mirrorUrl: `https://hdhub4u.tv/?s=${encodeURIComponent(cleanTitle)}`,
        mirrorName: 'HDHub4u 1080p Cloud',
        color: 'blue',
      },
      {
        quality: '720p HD',
        badge: '720p HD',
        size: '~850 MB - 1.2 GB',
        format: 'MP4',
        serverName: 'Videasy 720p Direct Server',
        downloadUrl: mediaType === 'movie'
          ? `https://player.videasy.net/movie/${tmdbId}`
          : `https://player.videasy.net/tv/${tmdbId}/1/1`,
        mirrorUrl: `https://moviesdrive.org/?s=${encodeURIComponent(cleanTitle)}`,
        mirrorName: 'MoviesDrive 720p V-Cloud',
        color: 'emerald',
      },
      {
        quality: '480p SD (Mobile)',
        badge: '480p SD',
        size: '~350 MB - 500 MB',
        format: 'Compact MP4',
        serverName: 'SkyMovies Mobile MP4 Server',
        downloadUrl: `https://skymovieshd.ink/search.php?q=${encodeURIComponent(cleanTitle)}`,
        mirrorUrl: `https://videodownloader.site/?utm_source=MB_Official_Website&q=${encodeURIComponent(cleanTitle)}`,
        mirrorName: 'OmniSave Downloader Tool',
        color: 'amber',
      },
    ];

    // 3. Construct Direct Working Portals
    const directMirrors = [
      {
        name: 'Vegamovies Direct',
        url: `https://vegamovies.net/?s=${encodeURIComponent(cleanTitle)}`,
        tag: '480p · 720p · 1080p · 4K GDrive',
        badge: 'Google Drive',
        color: 'emerald',
      },
      {
        name: 'HDHub4u Official',
        url: `https://new3.hdhub4u.cl/search.html?q=${encodeURIComponent(cleanTitle)}`,
        tag: 'Multi-Quality Fast Cloud',
        badge: 'HDHub4u.cl ⭐',
        color: 'blue',
      },
      {
        name: 'MoviesDrive G-Drive',
        url: `https://moviesdrive.org/?s=${encodeURIComponent(cleanTitle)}`,
        tag: 'High Speed V-Cloud Direct',
        badge: 'V-Cloud',
        color: 'amber',
      },
      {
        name: '123Movies Direct Search',
        url: `https://rosmovies.com/search/${encodeURIComponent(cleanTitle)}/`,
        tag: 'HD Streams & Direct Downloads',
        badge: 'RosMovies',
        color: 'cyan',
      },
      {
        name: 'SkyMoviesHD Direct',
        url: `https://skymovieshd.ink/search.php?q=${encodeURIComponent(cleanTitle)}`,
        tag: 'Mobile Direct MP4 480p/720p',
        badge: 'Mobile MP4',
        color: 'purple',
      },
      {
        name: 'OmniSave Downloader',
        url: `https://videodownloader.site/?utm_source=MB_Official_Website&q=${encodeURIComponent(cleanTitle)}`,
        tag: 'Online Video Downloader',
        badge: 'Video Tool',
        color: 'teal',
      },
    ];

    return NextResponse.json({
      success: true,
      title: cleanTitle,
      type: mediaType,
      directQualities,
      torrentQualities,
      archiveItems,
      directMirrors,
    });
  } catch (err: any) {
    console.error('[Download API] Server Error:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
