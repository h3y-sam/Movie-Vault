'use client';

import { use, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Play, Plus, Check, Star, Clock, Calendar, Globe, ArrowLeft, Share2, Download, Volume2, VolumeX, Sparkles } from 'lucide-react';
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
      <div className="min-h-screen flex items-center justify-center bg-[#03040a]">
        <div className="animate-pulse flex gap-2">
          <div className="w-3 h-3 bg-[var(--sv-red)] rounded-full"></div>
          <div className="w-3 h-3 bg-[var(--sv-red)] rounded-full"></div>
          <div className="w-3 h-3 bg-[var(--sv-red)] rounded-full"></div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#03040a]">
        <div className="text-center p-6 bg-white/[0.02] border border-white/[0.05] rounded-2xl max-w-sm">
          <h1 className="text-xl font-bold mb-2">Content not found</h1>
          <p className="text-[var(--sv-text-secondary)] mb-6 text-sm">
            We couldn&apos;t find details for this title.
          </p>
          <Link href="/" className="btn-primary py-2.5 px-6 text-xs uppercase">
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
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-hidden">
      
      {/* ── Background Orbs ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-purple w-[600px] h-[500px] opacity-15 top-1/3 left-1/4" />
        <div className="bg-orb bg-orb-red w-[400px] h-[400px] opacity-10 bottom-10 right-10" />
      </div>

      {/* ── Backdrop Hero Frame ── */}
      <div className="relative w-full h-[55vh] md:h-[65vh] overflow-hidden mt-[var(--sv-navbar-height)] bg-black z-10">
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
          className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700 z-10 pointer-events-none ${
            trailerPlaying ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundImage: `url(${getBackdropUrl(item.backdrop_path, 'original')})`,
          }}
        />

        {/* Cinematic Vignettes */}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--sv-bg-primary)] via-[var(--sv-bg-primary)]/50 to-[var(--sv-bg-primary)]/20 pointer-events-none z-20" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--sv-bg-primary)] via-[var(--sv-bg-primary)]/30 to-transparent pointer-events-none z-20" />

        {/* Back Button */}
        <button
          onClick={() => window.history.back()}
          className="absolute top-6 left-4 md:left-8 lg:left-12 z-35 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-black/60 hover:text-white transition-all cursor-pointer"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </button>

        {/* Volume Toggle */}
        {trailer && (
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="absolute top-6 right-4 md:right-8 lg:right-12 z-35 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 hover:bg-black/60 hover:text-white transition-all cursor-pointer"
            aria-label="Toggle mute"
          >
            {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
          </button>
        )}
      </div>

      {/* ── Main Details Layout ── */}
      <div className="relative -mt-20 md:-mt-28 z-30 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-10">
          
          {/* Left: Poster Column */}
          <div className="hidden md:block flex-shrink-0 animate-scale-in">
            <div className="w-[240px] lg:w-[280px] aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/[0.06]">
              <img
                src={getImageUrl(item.poster_path, 'w500')}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
              />
            </div>
          </div>

          {/* Right: Meta & Actions Column */}
          <div className="flex-1 min-w-0 animate-fade-in-up stagger-2">
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black mb-2 text-white leading-tight text-shadow-hero">
              {title}
            </h1>
            
            {item.tagline && (
              <p className="text-base md:text-lg text-[var(--sv-text-secondary)] italic mb-5 font-medium leading-snug">
                &ldquo;{item.tagline}&rdquo;
              </p>
            )}

            {/* Meta tags line */}
            <div className="flex items-center gap-2.5 mb-6 flex-wrap">
              {/* Rating */}
              <div className="flex items-center gap-1 bg-[var(--sv-gold)]/10 border border-[var(--sv-gold)]/20 px-2.5 py-1 rounded-lg text-[var(--sv-gold)] text-xs font-bold shadow-[0_0_8px_rgba(245,158,11,0.12)]">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{item.vote_average?.toFixed(1) || 'NR'}</span>
                <span className="text-[var(--sv-text-muted)] text-[10px] font-normal">/ 10</span>
              </div>

              {/* Year */}
              {releaseDate && (
                <div className="flex items-center gap-1 text-[var(--sv-text-secondary)] bg-white/[0.05] border border-white/[0.05] px-2.5 py-1 rounded-lg text-xs font-semibold">
                  <Calendar className="w-3.5 h-3.5" />
                  {getYear(releaseDate)}
                </div>
              )}

              {/* Runtime / Seasons */}
              {type === 'movie' && item.runtime > 0 && (
                <div className="flex items-center gap-1 text-[var(--sv-text-secondary)] bg-white/[0.05] border border-white/[0.05] px-2.5 py-1 rounded-lg text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5" />
                  {Math.floor(item.runtime / 60)}h {item.runtime % 60}m
                </div>
              )}
              {type === 'tv' && item.number_of_seasons && (
                <div className="flex items-center gap-1 text-[var(--sv-text-secondary)] bg-white/[0.05] border border-white/[0.05] px-2.5 py-1 rounded-lg text-xs font-semibold">
                  <Globe className="w-3.5 h-3.5" />
                  {item.number_of_seasons} Season{item.number_of_seasons > 1 ? 's' : ''}
                </div>
              )}

              {/* Language */}
              {item.original_language && (
                <span className="px-2 py-0.5 border border-white/10 bg-white/[0.03] text-[var(--sv-text-muted)] text-[10px] rounded font-bold uppercase">
                  {item.original_language}
                </span>
              )}

              {/* Hindi Audio Badge */}
              {(() => {
                const isHindi = (mItem: any) => {
                  if (mItem.original_language === 'hi') return true;
                  if (mItem.origin_country?.includes('IN')) return true;
                  if (mItem.spoken_languages?.some((l: any) => l.iso_639_1 === 'hi')) return true;
                  const gIds = mItem.genres?.map((g: any) => g.id) || [];
                  return gIds.some((id: number) => [28, 12, 878, 16].includes(id)) && mItem.popularity > 25;
                };

                return isHindi(item) ? (
                  <span className="badge-brand text-[9px] font-black tracking-wider px-2 py-0.5">
                    <Sparkles className="w-3 h-3 text-[var(--sv-red)] animate-pulse" />
                    Hindi Audio
                  </span>
                ) : null;
              })()}
            </div>

            {/* Genres Row */}
            <div className="flex items-center gap-2 mb-6 flex-wrap">
              {genres.map((g: string) => (
                <span
                  key={g}
                  className="px-3.5 py-1 bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.05] rounded-full text-xs text-[var(--sv-text-secondary)] hover:text-white transition-all cursor-pointer font-semibold"
                >
                  {g}
                </span>
              ))}
            </div>

            {/* ── Actions Bar ── */}
            <div className="flex items-center gap-3 mb-8 flex-wrap">
              <Link
                href={`/watch/${mediaType}/${item.id}?play=true`}
                id="detail-action-play"
                className="btn-primary"
              >
                <Play className="w-4.5 h-4.5 fill-white" />
                Play Now
              </Link>
              
              <a
                href={type === 'movie' ? `https://dl.vidsrc.me/movie/${item.id}` : `https://dl.vidsrc.me/tv/${item.id}/1/1`}
                target="_blank"
                rel="noopener noreferrer"
                id="detail-action-download"
                className="btn-secondary"
              >
                <Download className="w-4.5 h-4.5" />
                Download
              </a>

              <Link
                href={`/watch/${mediaType}/${item.id}?play=true`}
                id="detail-action-watch-together"
                className="btn-secondary !text-[var(--sv-red)] hover:!bg-[var(--sv-red)]/10"
              >
                <Share2 className="w-4.5 h-4.5" />
                Watch Together
              </Link>

              <button
                onClick={toggleWatchlist}
                id="detail-action-watchlist"
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
                  inList
                    ? 'bg-[var(--sv-violet)]/10 text-[var(--sv-violet)] border border-[var(--sv-violet)]/30 shadow-[0_0_12px_rgba(139,92,246,0.12)]'
                    : 'bg-white/5 text-white border border-white/5 hover:bg-white/10'
                }`}
              >
                {inList ? (
                  <>
                    <Check className="w-4.5 h-4.5" /> In My List
                  </>
                ) : (
                  <>
                    <Plus className="w-4.5 h-4.5" /> My List
                  </>
                )}
              </button>
            </div>

            {/* ── Overview ── */}
            {item.overview && (
              <div className="mb-8 border-t border-white/[0.05] pt-6">
                <h3 className="text-base font-bold mb-2.5 text-white">Overview</h3>
                <p className="text-[var(--sv-text-secondary)] leading-relaxed max-w-2xl text-sm font-medium">
                  {item.overview}
                </p>
              </div>
            )}

            {/* ── Cast circular section ── */}
            {cast.length > 0 && (
              <div className="mb-8 border-t border-white/[0.05] pt-6">
                <h3 className="text-base font-bold mb-4 text-white">Cast</h3>
                <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                  {cast.map((member: any) => (
                    <div
                      key={member.id}
                      className="flex-shrink-0 w-20 text-center"
                    >
                      <div className="w-16 h-16 mx-auto rounded-full overflow-hidden bg-[var(--sv-bg-surface)] mb-2 ring-1 ring-white/10 hover:ring-[var(--sv-red)]/40 transition-all duration-200 hover:scale-105">
                        <img
                          src={getImageUrl(member.profile_path, 'w185')}
                          alt={member.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
                        />
                      </div>
                      <p className="text-[10px] font-bold text-white line-clamp-1">
                        {member.name}
                      </p>
                      <p className="text-[9px] text-[var(--sv-text-muted)] line-clamp-1 mt-0.5">
                        {member.character}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Trailer Block ── */}
            {trailer && (
              <div className="mb-8 border-t border-white/[0.05] pt-6">
                <h3 className="text-base font-bold mb-4 text-white">Official Trailer</h3>
                <div className="relative aspect-video max-w-2xl rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/[0.06]">
                  <iframe
                    src={`https://www.youtube.com/embed/${trailer.key}?modestbranding=1&rel=0`}
                    title={`${title} official trailer`}
                    className="absolute top-0 left-0 w-full h-full border-none"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Similar rows ── */}
      {similar.length > 0 && (
        <div className="mt-12 border-t border-white/[0.04]">
          <ContentRow
            title="More Like This"
            items={similar}
            accent="purple"
          />
        </div>
      )}
    </div>
  );
}
