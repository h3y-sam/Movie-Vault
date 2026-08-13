'use client';

import { use, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Play, Plus, Check, Star, Clock, Calendar, Globe, ArrowLeft, Share2, Download, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { tmdb, getImageUrl, getBackdropUrl } from '@/lib/tmdb';
import { getYear } from '@/lib/mockData';
import WhereToWatch from '@/components/content/WhereToWatch';
import GoogleMeetModal from '@/components/content/GoogleMeetModal';
import DownloadModal from '@/components/content/DownloadModal';
import { useWatchlistStore } from '@/store/watchlistStore';
import { MediaItem } from '@/types/tmdb.types';
import { Button, Chip, Card, Skeleton, Avatar, toast } from '@heroui/react';
import ContentRow from '@/components/home/ContentRow';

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
        if (res.ok) {
          const data = await res.json();
          setItem(data);
          return;
        }
        
        // Fallback to client-side TMDB API client
        const numericId = parseInt(id);
        const fallbackData = type === 'movie'
          ? await tmdb.getMovieDetail(numericId)
          : await tmdb.getTVDetail(numericId);
        if (fallbackData) {
          setItem(fallbackData);
        }
      } catch (err) {
        console.error('Notice loading detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [type, id]);

  const { addItem, removeItem, isInWatchlist } = useWatchlistStore();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#03040a] p-8 pt-24 max-w-7xl mx-auto space-y-8">
        <Skeleton className="w-full h-[400px] rounded-3xl bg-white/5" />
        <div className="flex gap-8">
          <Skeleton className="w-[240px] h-[360px] rounded-2xl bg-white/5 shrink-0" />
          <div className="flex-1 space-y-4">
            <Skeleton className="w-2/3 h-10 rounded-xl bg-white/5" />
            <Skeleton className="w-1/2 h-6 rounded-lg bg-white/5" />
            <div className="flex gap-2">
              <Skeleton className="w-20 h-8 rounded-lg bg-white/5" />
              <Skeleton className="w-20 h-8 rounded-lg bg-white/5" />
              <Skeleton className="w-20 h-8 rounded-lg bg-white/5" />
            </div>
            <Skeleton className="w-full h-24 rounded-xl bg-white/5" />
          </div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#03040a]">
        <Card className="text-center p-6 bg-white/[0.02] border border-white/[0.05] rounded-2xl max-w-sm">
          <Card.Header className="flex flex-col gap-1 items-center">
            <Card.Title className="text-xl font-bold">Content not found</Card.Title>
            <Card.Description className="text-[var(--sv-text-secondary)] text-sm">
              We couldn&apos;t find details for this title.
            </Card.Description>
          </Card.Header>
          <Card.Footer className="justify-center mt-4">
            <Button render={(props) => <Link href="/" {...(props as any)} />} size="sm" className="bg-[var(--sv-red)] text-white font-bold uppercase">
              Go Home
            </Button>
          </Card.Footer>
        </Card>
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
      toast('Removed from My List', { variant: 'default' });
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
      toast.success('Added to My List');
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
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden">
      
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
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={() => window.history.back()}
          className="absolute top-6 left-4 md:left-8 lg:left-12 z-35 min-w-0 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white/80 hover:bg-black/60 hover:text-white"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4.5 h-4.5" />
        </Button>

        {/* Volume Toggle */}
        {trailer && (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => setIsMuted(!isMuted)}
            className="absolute top-6 right-4 md:right-8 lg:right-12 z-35 min-w-0 w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-white/80 hover:bg-black/60 hover:text-white"
            aria-label="Toggle mute"
          >
            {isMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
          </Button>
        )}
      </div>

      {/* ── Main Details Layout ── */}
      <div className="relative -mt-20 md:-mt-28 z-30 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        <div className="flex flex-col md:flex-row gap-8 lg:gap-10">
          
          {/* Left: Poster Column */}
          <div className="hidden md:block flex-shrink-0 animate-scale-in">
            <Card variant="transparent" className="p-0 w-[240px] lg:w-[280px] aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/[0.06]">
              <img
                src={getImageUrl(item.poster_path, 'w500')}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
              />
            </Card>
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
              <Chip size="sm" variant="soft" color="warning" className="font-bold bg-[var(--sv-gold)]/10 text-[var(--sv-gold)] border border-[var(--sv-gold)]/20 shadow-[0_0_8px_rgba(245,158,11,0.12)]">
                <Star className="w-3.5 h-3.5 fill-current inline-block mr-1" />
                {item.vote_average?.toFixed(1) || 'NR'}
                <span className="text-[var(--sv-text-muted)] text-[10px] font-normal ml-1">/ 10</span>
              </Chip>

              {/* Year */}
              {releaseDate && (
                <Chip size="sm" variant="soft" color="default" className="font-semibold text-[var(--sv-text-secondary)] bg-white/[0.05]">
                  <Calendar className="w-3.5 h-3.5 inline-block mr-1" />
                  {getYear(releaseDate)}
                </Chip>
              )}

              {/* Runtime / Seasons */}
              {type === 'movie' && item.runtime > 0 && (
                <Chip size="sm" variant="soft" color="default" className="font-semibold text-[var(--sv-text-secondary)] bg-white/[0.05]">
                  <Clock className="w-3.5 h-3.5 inline-block mr-1" />
                  {Math.floor(item.runtime / 60)}h {item.runtime % 60}m
                </Chip>
              )}
              {type === 'tv' && item.number_of_seasons && (
                <Chip size="sm" variant="soft" color="default" className="font-semibold text-[var(--sv-text-secondary)] bg-white/[0.05]">
                  <Globe className="w-3.5 h-3.5 inline-block mr-1" />
                  {item.number_of_seasons} Season{item.number_of_seasons > 1 ? 's' : ''}
                </Chip>
              )}

              {/* Language */}
              {item.original_language && (
                <Chip size="sm" variant="soft" color="default" className="font-bold uppercase text-[10px] bg-white/[0.03]">
                  {item.original_language}
                </Chip>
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
                  <Chip size="sm" variant="soft" color="danger" className="font-black text-[9px] tracking-wider">
                    <Sparkles className="w-3 h-3 text-[var(--sv-red)] animate-pulse inline-block mr-1" />
                    Hindi Audio
                  </Chip>
                ) : null;
              })()}
            </div>

            {/* Overview */}
            {item.overview && (
              <div className="mb-6">
                <p className="text-[var(--sv-text-secondary)] leading-relaxed max-w-3xl text-sm font-medium">
                  {item.overview}
                </p>
              </div>
            )}

            {/* ── Actions Bar ── */}
            <div className="flex items-center gap-3 mb-6 flex-wrap">
              <Button
                size="lg"
                className="bg-amber-400 hover:bg-amber-500 text-black font-black text-sm px-7 py-3 rounded-full shadow-lg shadow-amber-500/20 flex items-center gap-2"
                id="detail-action-play"
              >
                <Link href={`/watch/${mediaType}/${item.id}?play=true`} className="flex items-center gap-2 w-full h-full">
                  <Play className="w-5 h-5 fill-black text-black" />
                  Watch Now
                </Link>
              </Button>
              
              <DownloadModal
                title={title}
                mediaType={type as 'movie' | 'tv'}
                tmdbId={item.id}
              />

              <Button
                onPress={toggleWatchlist}
                variant={inList ? 'secondary' : 'ghost'}
                size="lg"
                id="detail-action-watchlist"
                className={`font-bold rounded-full transition-all duration-200 ${
                  inList
                    ? 'bg-[var(--sv-violet)] text-white shadow-[0_0_12px_rgba(139,92,246,0.2)]'
                    : 'bg-white/10 text-white border border-white/10 hover:bg-white/20'
                }`}
              >
                {inList ? (
                  <>
                    <Check className="w-4.5 h-4.5" /> Saved
                  </>
                ) : (
                  <>
                    <Plus className="w-4.5 h-4.5" /> Save to Watchlist
                  </>
                )}
              </Button>

              <GoogleMeetModal title={title} mediaType={type as 'movie' | 'tv'} />
            </div>

            {/* Genres Row */}
            <div className="flex items-center gap-2 mb-10 flex-wrap">
              {genres.map((g: string) => (
                <Chip
                  key={g}
                  size="sm"
                  variant="secondary"
                  className="bg-white/10 hover:bg-white/20 text-xs text-gray-200 font-bold px-3 py-1 rounded-full cursor-pointer border border-white/10"
                >
                  {g}
                </Chip>
              ))}
            </div>

            {/* ── Where to Watch ── */}
            <div className="mb-10 pt-4">
              <h2 className="text-xl font-black mb-4 text-white">Where to watch</h2>
              <WhereToWatch tmdbId={item.id} type={mediaType} title={title} />
            </div>

            {/* ── Trailers & Videos ── */}
            {trailer && (
              <div className="mb-10 pt-2">
                <h2 className="text-xl font-black mb-4 text-white">Trailers & Videos</h2>
                <Card variant="transparent" className="p-0 relative aspect-video max-w-2xl rounded-2xl overflow-hidden bg-black shadow-2xl border border-white/10">
                  <iframe
                    src={`https://www.youtube.com/embed/${trailer.key}?modestbranding=1&rel=0`}
                    title={`${title} official trailer`}
                    className="absolute top-0 left-0 w-full h-full border-none"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </Card>
              </div>
            )}

            {/* ── Cast & Crew ── */}
            {cast.length > 0 && (
              <div className="mb-12 pt-4 border-t border-white/10">
                <h2 className="text-xl md:text-2xl font-black mb-6 text-white tracking-tight">Cast & Crew</h2>
                <div className="flex gap-6 overflow-x-auto hide-scrollbar pb-4 pt-1">
                  {cast.map((member: any) => (
                    <div
                      key={member.id}
                      className="flex-shrink-0 w-28 md:w-32 text-center group cursor-pointer"
                    >
                      <div className="w-24 h-24 md:w-28 md:h-28 mx-auto mb-3 rounded-full overflow-hidden border-2 border-white/10 group-hover:border-amber-400 group-hover:scale-105 transition-all duration-300 shadow-xl bg-slate-900 flex items-center justify-center">
                        {member.profile_path ? (
                          <img
                            src={getImageUrl(member.profile_path, 'w185')}
                            alt={member.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
                          />
                        ) : (
                          <span className="text-xl font-bold text-gray-400">{member.name[0]}</span>
                        )}
                      </div>
                      <p className="text-xs md:text-sm font-bold text-white line-clamp-1 group-hover:text-amber-400 transition-colors">
                        {member.name}
                      </p>
                      {member.character && (
                        <p className="text-[11px] text-gray-400 line-clamp-1 mt-0.5 font-medium">
                          {member.character}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── More Like This ── */}
      {similar.length > 0 && (
        <div className="mt-12 border-t border-white/10 pt-8 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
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
