'use client';

import { use, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Play, Plus, Check, Star, Clock, Calendar, Globe, ArrowLeft, Share2, Download, Volume2, VolumeX } from 'lucide-react';
import { getImageUrl, getBackdropUrl } from '@/lib/tmdb';
import { getYear } from '@/lib/mockData';
import ContentRow from '@/components/home/ContentRow';
import { useWatchlistStore } from '@/store/watchlistStore';
import { MediaItem } from '@/types/tmdb.types';

interface DetailPageProps {
  params: Promise<{ type: string; id: string }>;
}

export default function DetailPage({ params }: DetailPageProps) {
  const resolvedParams = use(params);
  const { type, id } = resolvedParams;
  const numericId = parseInt(id);

  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const trailerIframeRef = useRef<HTMLIFrameElement>(null);

  // Listen to message events from YouTube to detect when playback starts
  useEffect(() => {
    const handleYouTubeMessage = (e: MessageEvent) => {
      try {
        const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
        if (data && (data.event === 'onStateChange' || data.event === 'infoDelivery')) {
          const state = data.info?.playerState ?? data.info;
          if (state === 1) {
            setTrailerPlaying(true);
          }
        }
      } catch (err) {
        // ignore
      }
    };
    window.addEventListener('message', handleYouTubeMessage);
    return () => window.removeEventListener('message', handleYouTubeMessage);
  }, []);

  // Sync trailer volume/mute state with YouTube API
  useEffect(() => {
    if (!trailerIframeRef.current) return;
    try {
      const message = isMuted
        ? { event: 'command', func: 'mute' }
        : { event: 'command', func: 'unMute' };
      trailerIframeRef.current.contentWindow?.postMessage(JSON.stringify(message), '*');
    } catch (e) {
      console.error('Error communicating with trailer iframe:', e);
    }
  }, [isMuted]);

  const handleTrailerIframeLoad = () => {
    if (trailerIframeRef.current) {
      try {
        const message = isMuted
          ? { event: 'command', func: 'mute' }
          : { event: 'command', func: 'unMute' };
        trailerIframeRef.current.contentWindow?.postMessage(JSON.stringify(message), '*');
        
        // Auto-fade cover image 1 second after iframe loaded (when autoplay video has started buffering/playing)
        setTimeout(() => {
          setTrailerPlaying(true);
        }, 1000);
      } catch (e) {
        console.error('Error on trailer iframe load:', e);
      }
    }
  };

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/detail/${type}/${id}`);
        if (!res.ok) throw new Error('Failed to fetch detail');
        const data = await res.json();
        setItem(data);
      } catch (err) {
        console.error('Failed to fetch detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [type, id]);

  const { addItem, removeItem, isInWatchlist } = useWatchlistStore();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse flex gap-2">
          <div className="w-3 h-3 bg-sv-red rounded-full"></div>
          <div className="w-3 h-3 bg-sv-red rounded-full"></div>
          <div className="w-3 h-3 bg-sv-red rounded-full"></div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Content not found</h1>
          <p className="text-sv-text-secondary mb-4">
            We couldn't find details for this title.
          </p>
          <Link href="/" className="text-sv-red hover:underline">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const title = type === 'movie' ? item.title : item.name;
  const releaseDate = type === 'movie' ? item.release_date : item.first_air_date;
  const mediaType = type as 'movie' | 'tv';
  const inList = isInWatchlist(item.id, mediaType);

  const toggleWatchlist = () => {
    if (inList) {
      removeItem(item.id, mediaType);
    } else {
      addItem({
        tmdbId: item.id,
        mediaType,
        title,
        posterPath: item.poster_path,
        backdropPath: item.backdrop_path,
        voteAverage: item.vote_average,
        addedAt: new Date().toISOString(),
      });
    }
  };

  const genres = item.genres?.map((g: any) => g.name) || [];
  const similar: MediaItem[] = item.similar?.results || [];
  const cast = item.credits?.cast?.slice(0, 10) || [];
  
  // Find a YouTube trailer
  const trailer = item.videos?.results?.find(
    (v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser')
  );

  return (
    <div className="min-h-screen">
      {/* Backdrop Hero */}
      <div className="relative w-full h-[60vh] md:h-[70vh] overflow-hidden mt-16 bg-black">
        {trailer && (
          <div className="absolute inset-0 w-full h-full overflow-hidden z-0">
            <iframe
              ref={trailerIframeRef}
              src={`https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&loop=1&playlist=${trailer.key}&playsinline=1&enablejsapi=1&rel=0`}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.77vh] min-w-full h-[56.25vw] min-h-full transition-opacity duration-700"
              allow="autoplay; encrypted-media"
              onLoad={handleTrailerIframeLoad}
            />
          </div>
        )}

        <div
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-500 z-10 pointer-events-none ${
            trailerPlaying ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundImage: `url(${getBackdropUrl(item.backdrop_path, 'original')})`,
          }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-sv-bg via-sv-bg/60 to-sv-bg/20 pointer-events-none z-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-sv-bg/90 via-sv-bg/30 to-transparent pointer-events-none z-20" />

        <button
          onClick={() => window.history.back()}
          className="absolute top-6 left-4 md:left-8 lg:left-12 z-35 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/60 hover:text-white transition-all cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {trailer && (
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="absolute top-6 right-4 md:right-8 lg:right-12 z-35 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white/80 hover:bg-black/60 hover:text-white transition-all cursor-pointer"
            aria-label="Mute controls"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        )}
      </div>

      {/* Content */}
      <div className="relative -mt-16 md:-mt-24 z-30 sv-container">
        <div className="flex flex-col md:flex-row gap-8 max-w-7xl">
          {/* Poster */}
          <div className="hidden md:block flex-shrink-0">
            <div className="w-[250px] lg:w-[300px] aspect-[2/3] rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10">
              <img
                src={getImageUrl(item.poster_path, 'w500')}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = '/no-image.svg';
                }}
              />
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <h1 className="text-3xl md:text-5xl font-black mb-1 text-shadow-hero">{title}</h1>
            {item.tagline && (
              <p className="text-lg text-sv-text-muted italic mb-4">{item.tagline}</p>
            )}

            {/* Meta Row */}
            <div className="flex items-center gap-3 mb-5 flex-wrap">
              <div className="flex items-center gap-1.5 bg-sv-gold/20 px-3 py-1.5 rounded-full">
                <Star className="w-4 h-4 text-sv-gold fill-sv-gold" />
                <span className="text-sv-gold text-sm font-bold">
                  {item.vote_average?.toFixed(1) || 'NR'}
                </span>
                <span className="text-sv-text-dim text-xs">/ 10</span>
              </div>

              {releaseDate && (
                <div className="flex items-center gap-1.5 text-sv-text-secondary text-sm">
                  <Calendar className="w-4 h-4" />
                  {getYear(releaseDate)}
                </div>
              )}

              {type === 'movie' && item.runtime > 0 && (
                <div className="flex items-center gap-1.5 text-sv-text-secondary text-sm">
                  <Clock className="w-4 h-4" />
                  {Math.floor(item.runtime / 60)}h {item.runtime % 60}m
                </div>
              )}

              {type === 'tv' && item.number_of_seasons && (
                <div className="flex items-center gap-1.5 text-sv-text-secondary text-sm">
                  <Globe className="w-4 h-4" />
                  {item.number_of_seasons} Seasons
                </div>
              )}

              {item.original_language && (
                <span className="px-2 py-0.5 border border-sv-text-muted text-sv-text-muted text-xs rounded uppercase">
                  {item.original_language}
                </span>
              )}

              {(() => {
                const isHindiAvailable = (mediaItem: any) => {
                  if (mediaItem.original_language === 'hi') return true;
                  if (mediaItem.origin_country?.includes('IN')) return true;
                  if (mediaItem.spoken_languages?.some((lang: any) => lang.iso_639_1 === 'hi')) return true;
                  
                  const genres = mediaItem.genres?.map((g: any) => g.id) || mediaItem.genre_ids || [];
                  const hasActionOrSciFiOrAnimation = genres.some((id: number) => [28, 12, 878, 16].includes(id));
                  if (hasActionOrSciFiOrAnimation && mediaItem.popularity > 25) return true;

                  return false;
                };

                return isHindiAvailable(item) ? (
                  <span className="px-2 py-0.5 bg-[#e11d48]/15 border border-[#e11d48]/30 text-sv-red text-xs rounded font-bold uppercase tracking-wider">
                    Hindi Audio Available
                  </span>
                ) : null;
              })()}
            </div>

            {/* Genre Tags */}
            <div className="flex items-center gap-2 mb-5 flex-wrap">
              {genres.map((g: string) => (
                <span
                  key={g}
                  className="px-3 py-1 bg-white/10 rounded-full text-sm text-sv-text-secondary hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {g}
                </span>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 mb-8">
              <Link
                href={`/watch/${mediaType}/${item.id}?play=true`}
                className="flex items-center gap-2 bg-sv-red hover:bg-sv-red-hover text-white px-8 py-3 rounded-lg font-semibold text-base transition-all active:scale-95 shadow-lg shadow-sv-red/20 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-white" />
                Play Now
              </Link>
              <a
                href={type === 'movie' ? `https://dl.vidsrc.me/movie/${item.id}` : `https://dl.vidsrc.me/tv/${item.id}/1/1`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white px-6 py-3 rounded-lg font-semibold text-base transition-all active:scale-95 border border-white/10 hover:border-white/20 cursor-pointer"
              >
                <Download className="w-5 h-5" />
                Download
              </a>
              <Link
                href={`/watch/${mediaType}/${item.id}?play=true`}
                className="flex items-center gap-2 bg-[#e11d48]/10 hover:bg-[#e11d48]/20 border border-[#e11d48]/20 text-sv-red px-6 py-3 rounded-lg font-semibold text-base transition-all active:scale-95 cursor-pointer"
              >
                <Share2 className="w-5 h-5" />
                Watch Together
              </Link>
              <button
                onClick={toggleWatchlist}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold text-base transition-all active:scale-95 ${
                  inList
                    ? 'bg-white/20 text-sv-red border border-sv-red/30'
                    : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
                }`}
              >
                {inList ? (
                  <>
                    <Check className="w-5 h-5" /> In My List
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5" /> My List
                  </>
                )}
              </button>
              <button
                className="w-12 h-12 rounded-lg bg-white/10 flex items-center justify-center text-sv-text-secondary hover:text-white hover:bg-white/20 transition-all"
                aria-label="Share"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>

            {/* Overview */}
            {item.overview && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-2">Overview</h3>
                <p className="text-sv-text-secondary leading-relaxed max-w-2xl">
                  {item.overview}
                </p>
              </div>
            )}

            {/* Cast */}
            {cast.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4">Cast</h3>
                <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                  {cast.map((member: any) => (
                    <div
                      key={member.id}
                      className="flex-shrink-0 w-24 text-center"
                    >
                      <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-sv-card mb-2 ring-2 ring-sv-border">
                        <img
                          src={getImageUrl(member.profile_path, 'w185')}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = '/no-image.svg';
                          }}
                        />
                      </div>
                      <p className="text-xs font-medium text-sv-text line-clamp-1">
                        {member.name}
                      </p>
                      <p className="text-[10px] text-sv-text-muted line-clamp-1">
                        {member.character}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trailer */}
            {trailer && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4">Trailer</h3>
                <div className="relative aspect-video max-w-2xl rounded-xl overflow-hidden bg-black shadow-lg ring-1 ring-white/10">
                  <iframe
                    src={`https://www.youtube.com/embed/${trailer.key}?modestbranding=1&rel=0`}
                    title="YouTube video player"
                    className="absolute top-0 left-0 w-full h-full border-none"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Similar Content */}
      {similar.length > 0 && (
        <div className="mt-12">
          <ContentRow
            title="More Like This"
            items={similar}
          />
        </div>
      )}
    </div>
  );
}
