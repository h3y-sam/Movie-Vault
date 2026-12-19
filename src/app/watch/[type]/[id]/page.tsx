'use client';
// StremioTV Watch Player Component - Clean Google Meet Watch Together Integration

import { use, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowLeft, Play, Plus, Check, Loader2, Film, Tv, ArrowUpDown, ArrowRight, ChevronDown, Maximize2, PictureInPicture2, Star, ShieldAlert } from 'lucide-react';
import { useWatchlistStore } from '@/store/watchlistStore';
import { useSettingsStore } from '@/store/settingsStore';
import { checkIsAdultContent } from '@/lib/ageRating';
import GoogleMeetModal from '@/components/content/GoogleMeetModal';
import AmbientGlow from '@/components/player/AmbientGlow';
import MovieBoxPlayer from '@/components/player/MovieBoxPlayer';
import { EMBED_FALLBACK_PROVIDERS, getEmbedProvider } from '@/lib/embedProviders';
import QuickEpisodeBar from '@/components/player/QuickEpisodeBar';
import { useUserStatsStore } from '@/store/userStatsStore';
import { Button, Chip, Input, Tooltip, toast } from '@heroui/react';
import { getImageUrl, tmdb } from '@/lib/tmdb';

interface WatchPageProps {
  params: Promise<{ type: string; id: string }>;
}

export default function WatchPage({ params }: WatchPageProps) {
  const resolvedParams = use(params);
  const { type, id } = resolvedParams;
  const numericId = parseInt(id);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSource, setPlaybackSource] = useState<'moviebox' | string>('moviebox');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [title, setTitle] = useState('Loading...');
  const [mediaDetail, setMediaDetail] = useState<any>(null);

  const { kidsMode, setActiveProfile } = useSettingsStore();
  const ratingCheck = checkIsAdultContent(mediaDetail);
  const isRestrictedInKids = kidsMode && ratingCheck.isAdult;
  const [seasonsData, setSeasonsData] = useState<{ season_number: number; episode_count: number }[]>([]);
  const [episodesList, setEpisodesList] = useState<any[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [similar, setSimilar] = useState<any[]>([]);

  // Search & Sort episodes states
  const [episodeSearch, setEpisodeSearch] = useState('');
  const [episodeSort, setEpisodeSort] = useState<'asc' | 'desc'>('asc');

  // Prevent spacebar page scrolling (capture phase) when not typing in input fields
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space' || e.keyCode === 32) {
        const target = e.target as HTMLElement;
        const tagName = target?.tagName?.toUpperCase();
        const isInputField =
          tagName === 'INPUT' ||
          tagName === 'TEXTAREA' ||
          tagName === 'SELECT' ||
          tagName === 'VIDEO' ||
          target?.isContentEditable ||
          target?.getAttribute('role') === 'textbox';

        if (!isInputField) {
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  // Split layout states
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [autoNext, setAutoNext] = useState(true);

  const playerContainerRef = useRef<HTMLDivElement>(null);

  const toggleFullScreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch((err) => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const togglePiP = async () => {
    if (typeof window === 'undefined') return;
    if ('documentPictureInPicture' in window) {
      const pip = (window as any).documentPictureInPicture;
      if (pip.window) {
        pip.window.close();
        return;
      }
      try {
        const playerContainer = playerContainerRef.current;
        if (!playerContainer) return;

        const parentNode = playerContainer.parentNode;
        const nextSibling = playerContainer.nextSibling;

        const pipWindow = await pip.requestWindow({ width: 800, height: 450 });
        document.querySelectorAll('style, link[rel="stylesheet"]').forEach((styleNode) => {
          pipWindow.document.head.appendChild(styleNode.cloneNode(true));
        });
        pipWindow.document.body.appendChild(playerContainer);
        playerContainer.style.width = '100vw';
        playerContainer.style.height = '100vh';
        playerContainer.style.minHeight = '100vh';
        playerContainer.style.borderRadius = '0px';
        playerContainer.style.border = 'none';

        pipWindow.addEventListener('pagehide', () => {
          playerContainer.style.width = '';
          playerContainer.style.height = '60vh';
          playerContainer.style.minHeight = '400px';
          playerContainer.style.borderRadius = '';
          playerContainer.style.border = '';

          if (parentNode) {
            if (nextSibling && parentNode.contains(nextSibling)) {
              parentNode.insertBefore(playerContainer, nextSibling);
            } else {
              parentNode.appendChild(playerContainer);
            }
          }
        });
      } catch (err) {
        console.error('Error enabling Document Picture-in-Picture:', err);
      }
    } else {
      toast.warning('Picture-in-Picture API is not supported in this browser.');
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const s = urlParams.get('season');
      const e = urlParams.get('episode');
      const play = urlParams.get('play');
      const parsedSeason = s ? parseInt(s, 10) : NaN;
      const parsedEpisode = e ? parseInt(e, 10) : NaN;
      if (Number.isFinite(parsedSeason) && parsedSeason > 0) setSeason(parsedSeason);
      if (Number.isFinite(parsedEpisode) && parsedEpisode > 0) setEpisode(parsedEpisode);
      if (play === 'true') setIsPlaying(true);
    }
  }, []);

  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    if (type === 'tv' && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('season', season.toString());
      url.searchParams.set('episode', episode.toString());
      if (isPlaying) {
        url.searchParams.set('play', 'true');
      } else {
        url.searchParams.delete('play');
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, [type, season, episode, isPlaying]);

  useEffect(() => {
    if (isNaN(numericId) || numericId <= 0) return;
    async function loadTitle() {
      try {
        if (type === 'movie') {
          const res = await tmdb.getMovieDetail(numericId);
          if (!res) return;
          setMediaDetail(res);
          const r: any = res;
          const itemTitle = r?.title || r?.name || r?.original_title || r?.original_name || '';
          if (itemTitle) {
            setTitle(itemTitle);
            if (typeof document !== 'undefined') {
              document.title = `Watch ${itemTitle} Online - StremioTV`;
            }
            useUserStatsStore.getState().recordWatch({ id: numericId, title: itemTitle, mediaType: 'movie' });
          }
        } else {
          const res = await tmdb.getTVDetail(numericId);
          if (!res) return;
          setMediaDetail(res);
          const r: any = res;
          const itemTitle = r?.name || r?.title || r?.original_name || r?.original_title || '';
          if (itemTitle) {
            setTitle(itemTitle);
            if (typeof document !== 'undefined') {
              document.title = `Watch ${itemTitle} Online - StremioTV`;
            }
            useUserStatsStore.getState().recordWatch({ id: numericId, title: itemTitle, mediaType: 'tv' });
          }
          if (res?.seasons) {
            const validSeasons = res.seasons.filter((s: any) => s.season_number > 0);
            setSeasonsData(validSeasons);
            const urlSeason = typeof window !== 'undefined'
              ? parseInt(new URLSearchParams(window.location.search).get('season') || '', 10)
              : NaN;
            const targetSeason = Number.isFinite(urlSeason) && urlSeason > 0 ? urlSeason : season;
            if (validSeasons.length > 0 && !validSeasons.find((s: any) => s.season_number === targetSeason)) {
              setSeason(validSeasons[0].season_number);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load title details:', err);
      }
    }
    loadTitle();
  }, [type, numericId]);

  useEffect(() => {
    if (type !== 'tv' || isNaN(numericId) || numericId <= 0) return;

    async function loadEpisodes() {
      try {
        setEpisodesLoading(true);
        const res = await tmdb.getTVSeason(numericId, season);
        setEpisodesList(res?.episodes || []);
      } catch (err) {
        console.error('Failed to load episodes:', err);
        setEpisodesList([]);
      } finally {
        setEpisodesLoading(false);
      }
    }
    loadEpisodes();
  }, [numericId, season, type]);

  // Load similar / recommended content
  useEffect(() => {
    if (isNaN(numericId) || numericId <= 0) return;
    async function loadSimilar() {
      try {
        const res = await tmdb.getSimilar(type as 'movie' | 'tv', numericId);
        setSimilar(res?.results?.slice(0, 18) || []);
      } catch {
        setSimilar([]);
      }
    }
    loadSimilar();
  }, [type, numericId]);



  const { addItem, removeItem, isInWatchlist } = useWatchlistStore();
  const inList = mediaDetail ? isInWatchlist(mediaDetail.id, type as 'movie' | 'tv') : false;

  const toggleWatchlist = () => {
    if (!mediaDetail) return;
    const mediaType = type as 'movie' | 'tv';
    if (inList) {
      removeItem(mediaDetail.id, mediaType);
      toast('Removed from My List', { variant: 'default' });
    } else {
      addItem({
        tmdbId: mediaDetail.id,
        mediaType,
        title: type === 'movie' ? mediaDetail.title : mediaDetail.name,
        posterPath: mediaDetail.poster_path,
        backdropPath: mediaDetail.backdrop_path,
        voteAverage: mediaDetail.vote_average,
        addedAt: new Date().toISOString(),
      });
      toast.success('Added to My List');
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const filteredEpisodes = episodesList
    .filter((ep) =>
      ep.name?.toLowerCase().includes(episodeSearch.toLowerCase()) ||
      ep.episode_number.toString().includes(episodeSearch)
    )
    .sort((a, b) =>
      episodeSort === 'asc'
        ? a.episode_number - b.episode_number
        : b.episode_number - a.episode_number
    );

  const genresLabel = mediaDetail?.genres?.map((g: any) => g.name).join(' · ') || '';

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[var(--sv-bg-primary)] text-white flex flex-col items-center justify-center space-y-3" style={{ paddingTop: '100px' }}>
        <Loader2 className="w-10 h-10 text-[var(--sv-red)] animate-spin" />
        <p className="text-sm font-bold text-white/80">Loading StremioTV...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] text-white relative overflow-x-hidden pb-24">
      {/* Full Top Backdrop Banner */}
      {mediaDetail?.backdrop_path && (
        <div className="absolute top-0 left-0 right-0 h-[800px] pointer-events-none overflow-hidden z-0 opacity-55">
          <img
            src={getImageUrl(mediaDetail.backdrop_path, 'original')}
            alt=""
            className="w-full h-full object-cover blur-[1px] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#040508]/20 via-[#040508]/60 to-[#040508]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040508]/80 via-transparent to-[#040508]/80" />
        </div>
      )}
      {!isPlaying ? (
        <div className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 space-y-8" style={{ paddingTop: 'calc(var(--sv-navbar-height) + 2rem)', paddingBottom: '2.5rem' }}>
          {/* Unboxed Cinematic Hero Content */}
          <div className="relative z-10 space-y-5 max-w-3xl animate-fade-in">
            <div className="flex items-center gap-3">
              <button
                onClick={() => window.history.back()}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {type === 'movie' ? 'Movie' : 'TV Series'}
                </span>
                {genresLabel && (
                  <>
                    <span className="text-neutral-600">•</span>
                    <span className="text-xs font-medium text-neutral-300">{genresLabel}</span>
                  </>
                )}
              </div>
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-tight drop-shadow-md">
              {title}
            </h1>

            {/* Tagline */}
            {mediaDetail?.tagline && (
              <p className="text-sm sm:text-base italic text-neutral-400 font-medium">
                "{mediaDetail.tagline}"
              </p>
            )}

            {/* Refined Metadata Bar */}
            <div className="flex items-center gap-3 text-xs sm:text-sm text-neutral-300 font-medium flex-wrap">
              {mediaDetail?.vote_average && (
                <div className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{mediaDetail.vote_average.toFixed(1)}</span>
                </div>
              )}
              {mediaDetail?.release_date && (
                <>
                  <span className="text-neutral-600">•</span>
                  <span>{mediaDetail.release_date.split('-')[0]}</span>
                </>
              )}
              {mediaDetail?.runtime && (
                <>
                  <span className="text-neutral-600">•</span>
                  <span>{mediaDetail.runtime} mins</span>
                </>
              )}
            </div>

            {/* Overview / Description */}
            {mediaDetail?.overview && (
              <p className="text-xs sm:text-sm md:text-base text-neutral-300/90 leading-relaxed line-clamp-3 max-w-2xl font-normal">
                {mediaDetail.overview}
              </p>
            )}

            {/* Clear Action Button Hierarchy */}
            <div className="flex items-center gap-3 flex-wrap pt-3">
              {/* Primary CTA */}
              <Button
                onPress={() => setIsPlaying(true)}
                size="lg"
                className="bg-red-600 hover:bg-red-700 text-white font-extrabold px-7 py-3 rounded-xl shadow-lg shadow-red-600/30 transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" /> Watch Now
              </Button>

              {/* Watchlist */}
              <Button
                onPress={toggleWatchlist}
                isIconOnly
                size="lg"
                variant="ghost"
                className={`rounded-xl border transition-all cursor-pointer ${inList ? 'bg-white text-black font-bold' : 'border-white/20 bg-white/5 text-white hover:bg-white/10'}`}
                aria-label="Add to watchlist"
              >
                {inList ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </Button>

              {type === 'tv' && (
                <button
                  onClick={() => scrollToSection('episodes-section')}
                  className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Tv className="w-4 h-4" /> Episodes
                </button>
              )}

              <button
                onClick={() => scrollToSection('similars-section')}
                className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer"
              >
                <Film className="w-4 h-4" /> Similars
              </button>

              <GoogleMeetModal title={title} mediaType={type as 'movie' | 'tv'} />
            </div>
          </div>
        </div>
      ) : (
        /* Theatre Player Layout */
        <div className="max-w-6xl mx-auto px-4 md:px-6 w-full relative z-30" style={{ paddingTop: 'calc(var(--sv-navbar-height) + 2rem)', paddingBottom: '2.5rem' }}>
          {/* Header Controls & Title Bar */}
          <div className="relative z-40 flex items-center justify-between gap-4 mb-6 flex-wrap animate-fade-in">
            {/* Left: Back Button & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                onPress={() => setIsPlaying(false)}
                className="w-9 h-9 min-w-0 rounded-xl dark:bg-[#1a1d30] dark:border-white/20 dark:hover:bg-[#252945] dark:text-white bg-white border border-gray-300 hover:bg-gray-100 text-gray-900 shadow-md shrink-0 transition-all"
                aria-label="Back to details"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-3 flex-wrap min-w-0">
                {(() => {
                  const displayTitle =
                    mediaDetail?.title ||
                    mediaDetail?.name ||
                    mediaDetail?.original_title ||
                    mediaDetail?.original_name ||
                    (title && title !== 'Loading...' && title !== 'Movie' && title !== 'TV Show' && title !== 'Unknown Title' ? title : '');

                  return displayTitle ? (
                    <h1 className="text-xl md:text-2xl font-black dark:text-white text-gray-900 tracking-tight drop-shadow-md truncate">
                      {displayTitle}
                    </h1>
                  ) : (
                    <div className="h-7 w-48 dark:bg-white/20 bg-gray-300 rounded-lg animate-pulse" />
                  );
                })()}
                {type === 'tv' && (
                  <Chip size="sm" variant="soft" color="accent" className="font-bold text-xs uppercase tracking-wider shrink-0">
                    Season {season} · Episode {episode}
                  </Chip>
                )}
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <GoogleMeetModal title={title} mediaType={type as 'movie' | 'tv'} />

              <Tooltip>
                <Button
                  onPress={togglePiP}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  className="dark:bg-[#1a1d30] dark:border-white/20 dark:text-white bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold shadow-md opacity-100"
                  aria-label="Picture-in-Picture"
                >
                  <PictureInPicture2 className="w-4 h-4" />
                </Button>
                <Tooltip.Content>Picture-in-Picture</Tooltip.Content>
              </Tooltip>

              <Tooltip>
                <Button
                  onPress={toggleFullScreen}
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  className="dark:bg-[#1a1d30] dark:border-white/20 dark:text-white bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold shadow-md opacity-100"
                  aria-label="Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </Button>
                <Tooltip.Content>Fullscreen</Tooltip.Content>
              </Tooltip>

              <Button
                onPress={() => setIsPlaying(false)}
                size="sm"
                variant="ghost"
                className="hidden sm:inline-flex dark:bg-[#1a1d30] dark:border-white/20 dark:text-white bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold shadow-md opacity-100 px-3.5"
              >
                <ArrowLeft className="w-4 h-4" /> Details
              </Button>
            </div>
          </div>

          <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center">
            <AmbientGlow backdropPath={mediaDetail?.backdrop_path} posterPath={mediaDetail?.poster_path} />
            <div
              ref={playerContainerRef}
              className="relative z-10 w-full aspect-video rounded-2xl md:rounded-3xl overflow-hidden isolate transform-gpu bg-transparent"
            >
              {isRestrictedInKids ? (
                <div className="absolute inset-0 z-50 bg-[#07080d] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4 text-3xl shadow-lg shadow-red-950/50">
                    <ShieldAlert className="w-8 h-8 text-red-500" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white tracking-tight mb-2">
                    Restricted Content in Kids Mode
                  </h3>
                  <p className="text-gray-400 text-xs md:text-sm max-w-md mb-6 leading-relaxed">
                    "{title}" is rated 18+ / Adult ({ratingCheck.ratingLabel || 'Restricted'}) and cannot be played in Kids Mode. Switch to Adult Mode to unlock.
                  </p>
                  <div className="flex items-center gap-3 flex-wrap justify-center">
                    <Button
                      onPress={() => setActiveProfile('Adult')}
                      className="font-bold px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 shadow-lg shadow-red-900/40 text-white hover:scale-105 transition-all"
                    >
                      Unlock & Switch to Adult Mode
                    </Button>
                    <Button
                      onPress={() => setIsPlaying(false)}
                      variant="ghost"
                      className="px-5 py-2.5 rounded-xl bg-white/10 text-gray-300 font-bold hover:bg-white/15 text-xs"
                    >
                      Back to Details
                    </Button>
                  </div>
                </div>
              ) : playbackSource === 'moviebox' ? (
                <MovieBoxPlayer
                  key={`${numericId}-${type}-${season}-${episode}`}
                  tmdbId={numericId}
                  title={mediaDetail?.title || mediaDetail?.name || title}
                  mediaType={type === 'tv' ? 'tv' : 'movie'}
                  year={Number(String(mediaDetail?.release_date || mediaDetail?.first_air_date || '').slice(0, 4)) || undefined}
                  season={season}
                  episode={episode}
                  poster={mediaDetail?.poster_path ? getImageUrl(mediaDetail.poster_path, 'w780') : undefined}
                  onSeasonChange={type === 'tv' ? setSeason : undefined}
                  onEpisodeChange={type === 'tv' ? setEpisode : undefined}
                />
              ) : (
                <iframe
                  key={`${playbackSource}-${numericId}-${type}-${season}-${episode}`}
                  src={(type === 'tv'
                    ? getEmbedProvider(playbackSource)?.tvUrl(numericId, season, episode)
                    : getEmbedProvider(playbackSource)?.movieUrl(numericId)) || ''}
                  className="absolute inset-0 h-full w-full bg-black"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  title={`${title} - ${getEmbedProvider(playbackSource)?.name || 'Embed server'}`}
                />
              )}
            </div>

            <div className="relative z-10 mt-3 flex w-full flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/40">Source</span>
              <button
                onClick={() => setPlaybackSource('moviebox')}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${playbackSource === 'moviebox' ? 'border-red-500/60 bg-red-600/20 text-white' : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white'}`}
              >
                MovieBox (Local)
              </button>
              {EMBED_FALLBACK_PROVIDERS.map((provider) => (
                <button
                  key={provider.id}
                  onClick={() => setPlaybackSource(provider.id)}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${playbackSource === provider.id ? 'border-red-500/60 bg-red-600/20 text-white' : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white'}`}
                  title={provider.note}
                >
                  {provider.name}
                </button>
              ))}
            </div>

          </div>

          {type === 'tv' && (
            <div className="mt-4">
              <QuickEpisodeBar
                currentSeason={season}
                currentEpisode={episode}
                seasonsData={seasonsData}
                episodesList={episodesList}
                onSelectEpisode={(s, e) => {
                  setSeason(s);
                  setEpisode(e);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* TV Episodes Section */}
          {type === 'tv' && (
            <div id="episodes-section" className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 pb-16 space-y-4 pt-4">
              <div className="flex items-center border-l-[3px] border-[var(--sv-red)] pl-3">
                <h2 className="text-lg md:text-xl font-bold dark:text-white text-gray-900 uppercase tracking-wider">
                  Episodes
                </h2>
              </div>

              {/* Sub-Filters Toolbar */}
              <div className="flex items-center gap-3 flex-wrap mt-4 mb-6">
                <div className="relative bg-white/5 border border-white/[0.05] rounded-xl overflow-hidden hover:bg-white/10 transition-all">
                  <select
                    value={season}
                    onChange={(e) => {
                      setSeason(parseInt(e.target.value));
                      setEpisode(1);
                    }}
                    className="pl-4 pr-10 py-3 text-xs text-white outline-none cursor-pointer bg-transparent font-bold appearance-none transition-all duration-300"
                  >
                    {seasonsData.length > 0 ? (
                      seasonsData.map((s) => (
                        <option key={s.season_number} value={s.season_number} className="bg-[var(--sv-bg-card)]">
                          Season {s.season_number}
                        </option>
                      ))
                    ) : (
                      <option value={season} className="bg-[var(--sv-bg-card)]">Season {season}</option>
                    )}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[var(--sv-text-muted)] absolute right-3.5 top-4 pointer-events-none" />
                </div>

                <div className="relative flex-1 max-w-md">
                  <Input
                    type="text"
                    placeholder="Search episode..."
                    value={episodeSearch}
                    onChange={(e) => setEpisodeSearch(e.target.value)}
                    className="w-full bg-white/5 border border-white/[0.05] rounded-xl pl-4 py-3 text-xs text-white outline-none focus:border-[var(--sv-red)]/50"
                  />
                </div>

                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  onPress={() => setEpisodeSort(episodeSort === 'asc' ? 'desc' : 'asc')}
                  className="w-10 h-10 min-w-0 rounded-xl bg-white/5 border border-white/[0.05] text-[var(--sv-text-secondary)] hover:text-white"
                  aria-label="Sort episodes"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </Button>
              </div>

              {/* Episodes Cards Listing */}
              {episodesLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="w-full flex gap-4 p-4 rounded-xl border border-white/[0.05] bg-white/[0.02] animate-pulse">
                      <div className="w-36 md:w-48 aspect-video rounded-xl bg-white/5 flex-shrink-0" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 bg-white/5 rounded w-1/3" />
                        <div className="h-3 bg-white/5 rounded w-1/4" />
                        <div className="h-3 bg-white/5 rounded w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                  {filteredEpisodes.map((ep) => {
                    const isCurrent = ep.episode_number === episode;
                    return (
                      <Button
                        key={ep.id}
                        variant="ghost"
                        onPress={() => {
                          setEpisode(ep.episode_number);
                          setIsPlaying(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-full flex gap-4 p-5 h-auto rounded-2xl border text-left justify-start transition-all duration-200 ${isCurrent
                          ? 'bg-[var(--sv-red)]/[0.05] border-[var(--sv-red)]/50 shadow-[0_0_12px_rgba(225,29,72,0.15)] ring-1 ring-[var(--sv-red)]/20'
                          : 'glass-card border-white/[0.05] hover:bg-white/[0.05]'
                          }`}
                      >
                        <div className="relative w-36 md:w-48 aspect-video rounded-xl overflow-hidden flex-shrink-0 bg-white/[0.02] border border-white/[0.05] shadow-md flex items-center justify-center">
                          {ep.still_path ? (
                            <img
                              src={getImageUrl(ep.still_path, 'w300')}
                              alt={ep.name}
                              className="w-full h-full object-cover"
                              loading="lazy"
                              onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-white/[0.02] to-white/[0.05] flex flex-col items-center justify-center gap-1.5 p-3">
                              <Film className="w-5 h-5 text-[var(--sv-text-muted)]/40" />
                              <span className="text-[9px] text-[var(--sv-text-secondary)] font-black uppercase tracking-wider">Episode {ep.episode_number}</span>
                            </div>
                          )}
                          <div className="absolute bottom-2 left-2 bg-black/85 px-1.5 py-0.5 rounded text-[9px] font-black text-white border border-white/5">
                            {ep.episode_number}
                          </div>
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <Play className="w-5 h-5 text-white fill-white" />
                          </div>
                        </div>

                        <div className="flex-1 min-w-0 pr-4 flex flex-col justify-center">
                          <h4 className={`text-sm md:text-base font-bold truncate ${isCurrent ? 'text-[var(--sv-red)]' : 'text-white'}`}>
                            {ep.name || `Episode ${ep.episode_number}`}
                          </h4>
                          <p className="text-[10px] text-[var(--sv-text-muted)] mt-0.5 font-bold uppercase tracking-wider">
                            {ep.runtime ? `${ep.runtime} min` : '45 min'}
                          </p>
                          <p className="text-xs text-[var(--sv-text-secondary)] line-clamp-2 mt-2 leading-relaxed font-medium">
                            {ep.overview || 'No description available for this episode.'}
                          </p>
                        </div>

                        <div className="flex items-center shrink-0 pr-1">
                          <ArrowRight className="w-4 h-4 text-[var(--sv-text-dim)]" />
                        </div>
                      </Button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

      {/* ── Similar Content ──────────────────────────── */}
      {similar.length > 0 && (
        <div id="similars-section" className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-6 rounded-full bg-[var(--sv-red)]" />
            <h2 className="text-lg md:text-xl font-black dark:text-white text-gray-900 uppercase tracking-wider">
              More Like This
            </h2>
            <Chip size="sm" variant="soft" color="danger" className="font-bold">
              {similar.length}
            </Chip>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-9 gap-3 md:gap-4">
            {similar.map((item: any) => {
              const itemTitle = item.title || item.name || 'Untitled';
              const year = item.release_date || item.first_air_date;
              const yearLabel = year ? new Date(year).getFullYear() : '';
              return (
                <Link
                  key={item.id}
                  href={`/watch/${type}/${item.id}?play=true`}
                  className="group relative block"
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-white/[0.03] border border-white/[0.05] group-hover:border-[var(--sv-red)]/50 transition-all duration-300 shadow-md group-hover:shadow-xl group-hover:shadow-[var(--sv-red)]/10 group-hover:scale-[1.04]">
                    {item.poster_path ? (
                      <img
                        src={getImageUrl(item.poster_path, 'w342')}
                        alt={itemTitle}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-white/[0.03] to-white/[0.06]">
                        <Film className="w-6 h-6 text-white/20" />
                        <span className="text-[9px] text-white/30 font-bold uppercase tracking-wider px-2 text-center">{itemTitle}</span>
                      </div>
                    )}

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2.5">
                      <div className="flex items-center justify-center mb-2">
                        <div className="w-9 h-9 rounded-full bg-[var(--sv-red)] flex items-center justify-center shadow-lg">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </div>
                      <p className="text-[10px] text-white font-bold truncate">{itemTitle}</p>
                      {yearLabel && <p className="text-[9px] text-white/60">{yearLabel}</p>}
                    </div>

                    {/* Rating badge */}
                    {item.vote_average > 0 && (
                      <div className="absolute top-1.5 left-1.5 bg-black/70 backdrop-blur-sm px-1.5 py-0.5 rounded text-[9px] font-black text-yellow-400 border border-white/10 flex items-center gap-1">
                        <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                        <span>{item.vote_average.toFixed(1)}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-2 px-0.5">
                    <p className="text-[11px] text-white font-semibold truncate group-hover:text-[var(--sv-red)] transition-colors">{itemTitle}</p>
                    {yearLabel && <p className="text-[10px] text-[var(--sv-text-muted)] mt-0.5">{yearLabel}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}
