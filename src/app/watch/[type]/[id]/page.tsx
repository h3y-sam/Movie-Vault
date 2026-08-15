'use client';
// StreamVault Watch Player Component - Clean Google Meet Watch Together Integration

import { use, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle, ExternalLink, Play, Plus, Check, Loader2, Film, Tv, Search, ArrowUpDown, Volume2, VolumeX, ArrowRight, ChevronDown, Download, Users, Maximize2, PictureInPicture2, X, Star, ShieldAlert, Lightbulb, Sparkles, Flame, Zap, Radio } from 'lucide-react';
import { STREAM_SOURCES, StreamSource } from '@/lib/constants';
import { useWatchlistStore } from '@/store/watchlistStore';
import { useSettingsStore } from '@/store/settingsStore';
import { checkIsAdultContent } from '@/lib/ageRating';
import GoogleMeetModal from '@/components/content/GoogleMeetModal';
import DownloadModal from '@/components/content/DownloadModal';
import AmbientGlow from '@/components/player/AmbientGlow';
import QuickEpisodeBar from '@/components/player/QuickEpisodeBar';
import { preconnectStreamDomains, getServerSpeedBadge } from '@/lib/serverPredictor';
import { useUserStatsStore } from '@/store/userStatsStore';
import { Button, Chip, Card, Input, Tooltip, toast } from '@heroui/react';
import { getImageUrl, tmdb } from '@/lib/tmdb';

interface WatchPageProps {
  params: Promise<{ type: string; id: string }>;
}

export default function WatchPage({ params }: WatchPageProps) {
  const resolvedParams = use(params);
  const { type, id } = resolvedParams;
  const numericId = parseInt(id);

  const sources = type === 'movie' ? STREAM_SOURCES.movie : STREAM_SOURCES.tv;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    preconnectStreamDomains();
  }, []);

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSource, setActiveSource] = useState(0);
  const [serverSearch, setServerSearch] = useState('');
  const [serverCategory, setServerCategory] = useState<'all' | 'best' | 'multilanguage' | 'premium' | '4k' | 'hindi' | 'fast'>('all');
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [selectedDub, setSelectedDub] = useState('Hindi');

  const [title, setTitle] = useState('Loading...');
  const [mediaDetail, setMediaDetail] = useState<any>(null);

  const { kidsMode, setActiveProfile } = useSettingsStore();
  const ratingCheck = checkIsAdultContent(mediaDetail);
  const isRestrictedInKids = kidsMode && ratingCheck.isAdult;
  const [seasonsData, setSeasonsData] = useState<{ season_number: number; episode_count: number }[]>([]);
  const [episodesList, setEpisodesList] = useState<any[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [similar, setSimilar] = useState<any[]>([]);


  // Search & Sort episodes states
  const [episodeSearch, setEpisodeSearch] = useState('');
  const [episodeSort, setEpisodeSort] = useState<'asc' | 'desc'>('asc');

  // Volume controls overlay
  const [isMuted, setIsMuted] = useState(false);
  const [trailerPlaying, setTrailerPlaying] = useState(false);
  const trailerIframeRef = useRef<HTMLIFrameElement>(null);

  const currentSource = sources[activeSource] || sources[0];

  let rawEmbedUrl = type === 'movie'
    ? currentSource.url(numericId)
    : currentSource.url(numericId, season, episode);

  const langCodeMap: Record<string, string> = {
    Hindi: 'hi',
    English: 'en',
    Tamil: 'ta',
    Telugu: 'te',
    Spanish: 'es',
    French: 'fr',
  };

  if (selectedDub && langCodeMap[selectedDub]) {
    const langCode = langCodeMap[selectedDub];
    const sep = rawEmbedUrl.includes('?') ? '&' : '?';
    rawEmbedUrl = `${rawEmbedUrl}${sep}ds_lang=${langCode}&lang=${langCode}&audio=${langCode}&caption=${selectedDub.toLowerCase()}&multiLang=true`;
  }

  const embedUrl = rawEmbedUrl;

  // ── Ad Redirect Interceptor ──────────────────────────────────────────
  // Strategy: block every method an embedded ad/player uses to redirect:
  //   1. Navigation API  – fully cancels cross-origin pushState/navigate
  //   2. window.open     – silently swallows popup-window calls
  //   3. history guards  – stops top-frame URL hijacking via pushState
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Modern Navigation API (Chrome 102+) – best method, zero UX disruption
    const nav = (window as any).navigation;
    let navHandler: ((e: any) => void) | null = null;
    if (nav) {
      navHandler = (e: any) => {
        try {
          const dest: string = e.destination?.url ?? '';
          // Cancel any navigation that leads outside our own origin
          if (dest && !dest.startsWith(window.location.origin)) {
            e.preventDefault();
          }
        } catch {
          // ignore – some browsers throw on preventDefault for certain navigations
        }
      };
      nav.addEventListener('navigate', navHandler);
    }

    // 2. Intercept window.open popup ads while allowing Google Meet & trusted links
    const _origOpen = window.open;
    (window as any).open = (url?: string | URL, target?: string, features?: string) => {
      const strUrl = String(url || '');
      if (strUrl.includes('meet.google.com') || strUrl.includes('google.com') || strUrl.startsWith(window.location.origin)) {
        return _origOpen.call(window, url, target, features);
      }
      return null;
    };

    // 3. Guard history.pushState / replaceState so the embed cannot hijack the URL bar
    const _origPush = history.pushState.bind(history);
    const _origReplace = history.replaceState.bind(history);
    history.pushState = (state, title, url) => {
      if (url && !String(url).startsWith(window.location.origin) && !String(url).startsWith('/')) return;
      _origPush(state, title, url);
    };
    history.replaceState = (state, title, url) => {
      if (url && !String(url).startsWith(window.location.origin) && !String(url).startsWith('/')) return;
      _origReplace(state, title, url);
    };

    return () => {
      if (nav && navHandler) nav.removeEventListener('navigate', navHandler);
      (window as any).open = _origOpen;
      history.pushState = _origPush;
      history.replaceState = _origReplace;
    };
  }, [isPlaying]);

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

  // Sync watch progress from VidSrcSu (MEDIA_DATA postMessage)
  useEffect(() => {
    const handleVidsrcProgress = (event: MessageEvent) => {
      try {
        if (event.data?.type === 'MEDIA_DATA') {
          const mediaData = event.data.data;
          if (mediaData?.id && (mediaData.type === 'movie' || mediaData.type === 'tv')) {
            const STORAGE_KEY = 'watch_progress';
            const watchProgress = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            watchProgress[mediaData.id] = {
              ...watchProgress[mediaData.id],
              ...mediaData,
              last_updated: Date.now(),
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(watchProgress));
          }
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener('message', handleVidsrcProgress);
    return () => window.removeEventListener('message', handleVidsrcProgress);
  }, []);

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

  // Split layout states
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [autoNext, setAutoNext] = useState(true);

  // Auto-switch failover states
  const [autoSwitch, setAutoSwitch] = useState(true);
  const [consecutiveTimeouts, setConsecutiveTimeouts] = useState(0);
  const failoverTimerRef = useRef<any>(null);

  const [clickShieldActive, setClickShieldActive] = useState(false);
  const clickShieldRef = useRef<HTMLDivElement>(null);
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
    setIframeLoading(true);
    setClickShieldActive(true);
    setHasError(false);
    const dismissTimer = setTimeout(() => {
      setIframeLoading(false);
    }, 2500);

    if (failoverTimerRef.current) clearTimeout(failoverTimerRef.current);
    failoverTimerRef.current = setTimeout(() => {
      toast.warning('Stream taking longer than usual. If playback fails, please switch servers below!');
    }, 12000);

    return () => {
      clearTimeout(dismissTimer);
      if (failoverTimerRef.current) clearTimeout(failoverTimerRef.current);
    };
  }, [activeSource, season, episode, selectedDub, embedUrl]);

  useEffect(() => {
    if (isPlaying) setClickShieldActive(true);
  }, [isPlaying]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const s = urlParams.get('season');
      const e = urlParams.get('episode');
      const play = urlParams.get('play');
      if (s) setSeason(parseInt(s));
      if (e) setEpisode(parseInt(e));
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
        setHasError(false);
        if (type === 'movie') {
          const res = await tmdb.getMovieDetail(numericId);
          if (!res) { setHasError(true); return; }
          setMediaDetail(res);
          const itemTitle = res?.title || res?.name || res?.original_title || res?.original_name || '';
          if (itemTitle) {
            setTitle(itemTitle);
            if (typeof document !== 'undefined') {
              document.title = `Watch ${itemTitle} Online - StreamVault`;
            }
            useUserStatsStore.getState().recordWatch({ id: numericId, title: itemTitle, mediaType: 'movie' });
          }
        } else {
          const res = await tmdb.getTVDetail(numericId);
          if (!res) { setHasError(true); return; }
          setMediaDetail(res);
          const itemTitle = res?.name || res?.title || res?.original_name || res?.original_title || '';
          if (itemTitle) {
            setTitle(itemTitle);
            if (typeof document !== 'undefined') {
              document.title = `Watch ${itemTitle} Online - StreamVault`;
            }
            useUserStatsStore.getState().recordWatch({ id: numericId, title: itemTitle, mediaType: 'tv' });
          }
          if (res?.seasons) {
            const validSeasons = res.seasons.filter((s: any) => s.season_number > 0);
            setSeasonsData(validSeasons);
            if (validSeasons.length > 0 && !validSeasons.find((s: any) => s.season_number === season)) {
              setSeason(validSeasons[0].season_number);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load title details:', err);
        setHasError(true);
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
        <p className="text-sm font-bold text-white/80">Loading StreamVault...</p>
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
        <div className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 space-y-8" style={{ paddingTop: '100px', paddingBottom: '2rem' }}>
          <div className="glass-card p-6 md:p-8 rounded-3xl space-y-6">
            <div className="flex items-center gap-3">
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                onPress={() => window.history.back()}
                className="w-9 h-9 min-w-0 rounded-full bg-white/10 hover:bg-white/20 text-white"
                aria-label="Back"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </Button>
              <h1 className="text-2xl md:text-3xl font-black text-white">{title}</h1>
            </div>

            {/* Meta row */}
            <div className="flex items-center gap-3 flex-wrap">
              {mediaDetail?.vote_average && (
                <Chip size="sm" variant="soft" color="warning" className="font-bold">
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {mediaDetail.vote_average.toFixed(1)} / 10
                  </span>
                </Chip>
              )}
              {type === 'movie' ? (
                <Chip size="sm" variant="soft" color="danger" className="font-bold uppercase">Movie</Chip>
              ) : (
                <Chip size="sm" variant="soft" color="accent" className="font-bold uppercase">Series</Chip>
              )}
              <span className="text-xs text-[var(--sv-text-muted)]">{genresLabel}</span>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3 flex-wrap pt-2">
              <Button
                onPress={() => setIsPlaying(true)}
                size="lg"
                className="bg-[var(--sv-red)] hover:bg-[var(--sv-red-hover)] text-white font-bold shadow-lg shadow-red-900/30"
              >
                <Play className="w-4 h-4 fill-white" /> Play
              </Button>

              <Button
                onPress={toggleWatchlist}
                isIconOnly
                size="lg"
                variant={inList ? 'secondary' : 'ghost'}
                className={`rounded-xl border ${inList ? 'bg-[var(--sv-violet)] text-white' : 'border-white/20 bg-white/5 text-white'}`}
                aria-label="Add to watchlist"
              >
                {inList ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              </Button>

              <DownloadModal
                title={title}
                mediaType={type as 'movie' | 'tv'}
                tmdbId={numericId}
                season={season}
                episode={episode}
              />

              {type === 'tv' && (
                <Button
                  onPress={() => scrollToSection('episodes-section')}
                  variant="outline"
                  size="lg"
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <Tv className="w-4 h-4" /> Episodes
                </Button>
              )}

              <Button
                onPress={() => scrollToSection('similars-section')}
                variant="outline"
                size="lg"
                className="border-white/20 text-white hover:bg-white/10"
              >
                <Film className="w-4 h-4" /> Similars
              </Button>

              <GoogleMeetModal title={title} mediaType={type as 'movie' | 'tv'} />
            </div>
          </div>
        </div>
      ) : (
        /* Theatre Player Layout */
        <div className="max-w-6xl mx-auto px-4 md:px-6 w-full relative z-30" style={{ paddingTop: 'calc(var(--sv-navbar-height) + 2rem)', paddingBottom: '2.5rem' }}>
          {/* Header Controls & Title Bar */}
          <div className="relative z-40 flex flex-col gap-3.5 mb-6 animate-fade-in">
            {/* Top Title Line */}
            <div className="flex items-center gap-3">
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
                    <h1 className="text-xl md:text-2xl font-black dark:text-white text-gray-900 tracking-tight drop-shadow-md">
                      {displayTitle}
                    </h1>
                  ) : (
                    <div className="h-7 w-48 dark:bg-white/20 bg-gray-300 rounded-lg animate-pulse" />
                  );
                })()}
                {type === 'tv' && (
                  <Chip size="sm" variant="soft" color="accent" className="font-bold text-xs uppercase tracking-wider">
                    Season {season} · Episode {episode}
                  </Chip>
                )}
              </div>
            </div>

            {/* Server Category Filters & Dropdown Bar */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap bg-[#101221] p-1 rounded-xl border border-white/10">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'best', label: '⭐ Best' },
                    { key: 'multilanguage', label: '🌐 Multi-Lang' },
                    { key: 'hindi', label: '🇮🇳 Hindi' },
                    { key: '4k', label: '⚡ 4K' },
                    { key: 'premium', label: '💎 Premium' },
                  ] as const
                ).map((cat) => (
                  <Button
                    key={cat.key}
                    size="sm"
                    variant={serverCategory === cat.key ? 'secondary' : 'ghost'}
                    onPress={() => setServerCategory(cat.key)}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all ${
                      serverCategory === cat.key
                        ? 'bg-red-600 text-white shadow-md'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {cat.label}
                  </Button>
                ))}
              </div>

              <div className="relative">
                <select
                  value={activeSource}
                  onChange={(e) => {
                    const newIdx = parseInt(e.target.value);
                    setActiveSource(newIdx);
                    toast.success(`Switched to ${sources[newIdx]?.name}`);
                  }}
                  className="bg-[#141727] dark:bg-[#141727] border border-red-500/40 text-white rounded-xl pl-8 pr-9 py-2 text-xs font-bold outline-none cursor-pointer hover:bg-[#1a1e35] appearance-none transition-all duration-200 shadow-lg shadow-red-950/30"
                >
                  {sources
                    .map((s, originalIndex) => ({ ...s, originalIndex }))
                    .filter((s) => {
                      if (serverCategory === 'all') return true;
                      const cats = getServerCategory(s.name);
                      return cats.includes(serverCategory as any);
                    })
                    .map((s) => (
                      <option key={s.name} value={s.originalIndex} className="bg-[#0b0c15] text-white py-1">
                        {s.name} {getServerCategory(s.name).includes('multilanguage') ? '• [Multi-Language]' : ''}
                      </option>
                    ))}
                </select>
                <Radio className="w-3.5 h-3.5 text-red-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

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
                className="dark:bg-[#1a1d30] dark:border-white/20 dark:text-white bg-white border border-gray-300 text-gray-900 hover:bg-gray-100 font-bold shadow-md opacity-100 px-3.5"
              >
                <ArrowLeft className="w-4 h-4" /> Details
              </Button>
            </div>
          </div>

          <div className="relative w-full max-w-5xl mx-auto mt-12 md:mt-16 flex flex-col items-center">
            <AmbientGlow backdropPath={mediaDetail?.backdrop_path} posterPath={mediaDetail?.poster_path} />
            <div
              ref={playerContainerRef}
              className="relative z-10 w-full aspect-video rounded-3xl md:rounded-[36px] overflow-hidden isolate transform-gpu border border-white/15 shadow-[0_15px_60px_rgba(0,0,0,0.9)] bg-black"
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
              ) : (
                <div className="relative w-full h-full bg-black">
                  {iframeLoading && (
                    <div
                      onClick={() => setIframeLoading(false)}
                      className="absolute inset-0 bg-[#0b0b0f]/90 flex flex-col items-center justify-center z-10 p-4 text-center cursor-pointer"
                      title="Click to dismiss loading screen"
                    >
                      <Loader2 className="w-10 h-10 text-[var(--sv-red)] animate-spin mb-3" />
                      <p className="text-sm text-white font-semibold">Resolving stream link...</p>
                      <p className="text-xs text-[#9ca3af] mt-1 font-medium">Source: {currentSource.name}</p>
                      <div className="mt-4 px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs font-bold text-amber-300 shadow-lg max-w-sm">
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>If video fails or buffers, please switch to another server below!</span>
                      </div>
                    </div>
                  )}

                  {clickShieldActive && !iframeLoading && (
                    <div
                      ref={clickShieldRef}
                      className="absolute inset-0 z-20 cursor-pointer"
                      style={{ background: 'transparent' }}
                      title="Click to start player"
                      onClick={(e) => {
                        e.stopPropagation();
                        setClickShieldActive(false);
                      }}
                    />
                  )}

                  <iframe
                    src={embedUrl}
                    className="w-full h-full border-none absolute inset-0"
                    allowFullScreen
                    referrerPolicy="no-referrer"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    onLoad={() => {
                      setIframeLoading(false);
                      if (failoverTimerRef.current) {
                        clearTimeout(failoverTimerRef.current);
                        failoverTimerRef.current = null;
                      }
                    }}
                  />

                  {/* Ad-zone ghost shield */}
                  {!iframeLoading && (
                    <>
                      <div className="absolute top-0 left-0 right-0 h-10 z-30" style={{ pointerEvents: 'all' }}
                        onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
                      <div className="absolute bottom-0 left-0 right-0 h-10 z-30" style={{ pointerEvents: 'all' }}
                        onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
                      <div className="absolute top-10 bottom-10 left-0 w-8 z-30" style={{ pointerEvents: 'all' }}
                        onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
                      <div className="absolute top-10 bottom-10 right-0 w-8 z-30" style={{ pointerEvents: 'all' }}
                        onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
                    </>
                  )}

                </div>
              )}
            </div>

            {/* Ultra Small Minimal Server Tag OUTSIDE the player window (Bottom Right) */}
            <div className="w-full flex justify-end mt-2 px-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[10px] font-bold text-emerald-400 tracking-tight shadow-md backdrop-blur-md">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>{currentSource?.name || 'Server 1'}</span>
              </span>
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

      {/* Source Selector & Controls */}
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 lg:px-16 mb-24" style={{ marginTop: '1.5rem', paddingTop: '1rem' }}>
        <div className="max-w-4xl mx-auto space-y-8">
          {isPlaying && (
            <Card variant="transparent" className="glass-card flex flex-col gap-4 p-5 border border-amber-500/20 bg-gradient-to-b from-amber-500/[0.04] via-transparent to-transparent">
              {/* Highlighted Server Advisory Banner */}
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 shadow-md">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="text-xs leading-relaxed font-medium">
                  <div className="flex items-center gap-1.5 font-black text-amber-400 uppercase tracking-wide">
                    <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Video Not Playing or Movie Not Found?</span>
                  </div>
                  <p className="text-white/80 text-[11px] mt-0.5">
                    If your current server buffers or fails to load, simply use the <strong className="text-amber-300 font-bold underline decoration-amber-400">Server Selector Dropdown at the top-right of the player</strong> to switch to another mirror instantly.
                  </p>
                </div>
              </div>

              {/* Conditional DUB Audio Language Controls */}
              {(() => {
                const currentNameLower = (currentSource?.name || '').toLowerCase();
                const supportsDub =
                  currentNameLower.includes('peachify') ||
                  currentNameLower.includes('videasy') ||
                  currentNameLower.includes('vidnest') ||
                  currentNameLower.includes('peach') ||
                  currentNameLower.includes('hair') ||
                  currentNameLower.includes('filmu') ||
                  currentNameLower.includes('film u');

                if (!supportsDub) return null;

                return (
                  <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-[var(--sv-red)] font-black uppercase tracking-widest flex items-center gap-1.5">
                        <span>DUB Audio Language</span>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30 font-bold lowercase tracking-normal">
                          {currentSource.name} supported
                        </span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {['Hindi', 'English', 'Tamil', 'Telugu', 'Spanish', 'French'].map((dub) => (
                        <Button
                          key={dub}
                          onPress={() => {
                            setSelectedDub(dub);
                            toast.success(`Audio set to ${dub} on ${currentSource.name}`);
                          }}
                          size="sm"
                          variant={selectedDub === dub ? 'secondary' : 'ghost'}
                          className={`rounded-full text-[10px] font-bold uppercase tracking-wider ${selectedDub === dub
                            ? 'bg-[var(--sv-red)] text-white shadow-md'
                            : 'bg-[var(--sv-border)] text-[var(--sv-text-secondary)] hover:text-white'
                            }`}
                        >
                          {dub}
                        </Button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </Card>
          )}

          {/* Netfilm Style Direct Video Downloader Banner */}
          <Card variant="transparent" className="glass-card p-5 border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-black/60 to-black/80 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-400 shrink-0">
                <Download className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
                  Direct Video Downloader for "{title}"
                </h4>
                <p className="text-xs text-[var(--sv-text-muted)] font-medium mt-0.5">
                  Download HD MP4 video streams & qualities directly using OmniSave Online Downloader.
                </p>
              </div>
            </div>
            <DownloadModal
              title={title}
              mediaType={type as 'movie' | 'tv'}
              tmdbId={numericId}
              season={season}
              episode={episode}
              triggerText="Download Video Now"
              triggerClassName="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl shadow-lg shadow-emerald-900/40 shrink-0 flex items-center justify-center gap-2 transition-all cursor-pointer"
            />
          </Card>

          {/* AdBlocker warning */}
          {/* AdBlock Warning banner */}
          <Card variant="transparent" className="glass-card bg-gradient-to-r from-[var(--sv-red)]/10 via-[var(--sv-red)]/[0.03] to-transparent border-[var(--sv-red)]/20 p-6">
            <div className="flex gap-4">
              <AlertCircle className="w-5 h-5 text-[var(--sv-red)] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-black dark:text-white text-gray-900 mb-1 uppercase tracking-wider">AdBlocker Highly Recommended</h4>
                <p className="text-xs dark:text-[var(--sv-text-secondary)] text-gray-700 leading-relaxed font-medium">
                  StremioTV does not host any video content. All streams are retrieved from open third-party indexing
                  embed services. These networks may trigger redirects or popups. We highly suggest using an extension
                  like <strong className="text-[var(--sv-red)]">uBlock Origin</strong> or the <strong className="text-[var(--sv-red)]">Brave Browser</strong> to enjoy a perfectly clean, ad-free streaming experience.
                </p>
              </div>
            </div>
          </Card>

          {/* TV Episodes Section */}
          {type === 'tv' && (
            <div id="episodes-section" className="space-y-4 pt-4">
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

          {/* Direct Movie Download Section */}
          <div id="download-section" className="space-y-6 pt-4">
            <div className="flex items-center justify-between border-l-[3px] border-[var(--sv-red)] pl-3">
              <div className="flex items-center gap-2">
                <Download className="w-5 h-5 text-[var(--sv-red)]" />
                <h2 className="text-lg md:text-xl font-bold dark:text-white text-gray-900 uppercase tracking-wider">
                  Direct Movie Download & Qualities
                </h2>
              </div>
              <Chip size="sm" variant="soft" color="danger" className="font-bold">
                480p · 720p · 1080p · 4K
              </Chip>
            </div>

            {/* Popular Direct Movie Download Sites */}
            {(() => {
              const cleanSearchQuery = (title && title !== 'Loading...' && title !== 'Unknown Title')
                ? title.replace(/\[.*?\]|\(.*?\)/g, '').trim()
                : (mediaDetail?.title || mediaDetail?.name || 'Movie');

              return (
                <Card variant="transparent" className="p-6 md:p-8 rounded-2xl border dark:border-white/10 border-gray-200 dark:bg-[#0b0e17]/95 bg-slate-900 text-white shadow-2xl">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base md:text-lg font-bold text-white flex items-center gap-2">
                        <ExternalLink className="w-5 h-5 text-emerald-400" /> Popular Direct Movie Download Portals (All Qualities)
                      </h3>
                      <p className="text-xs text-slate-300 mt-1 font-medium">
                        Download "{cleanSearchQuery}" directly in 480p, 720p, 1080p & 4K 2160p (Google Drive, V-Cloud & Fast Servers).
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 pt-2">
                      <a
                        href={`https://vegamovies.net/?s=${encodeURIComponent(cleanSearchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-500/40 hover:border-emerald-400 hover:bg-emerald-950 transition-all group shadow-md"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-emerald-400 group-hover:text-white transition-colors">Vegamovies Direct</p>
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded font-black">GDrive</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">480p · 720p · 1080p · 4K Direct</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-emerald-400 group-hover:text-white shrink-0" />
                      </a>

                      <a
                        href={`https://new3.hdhub4u.cl/search.html?q=${encodeURIComponent(cleanSearchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-blue-950/80 to-slate-900 border border-blue-500/40 hover:border-blue-400 hover:bg-blue-950 transition-all group shadow-md"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-blue-400 group-hover:text-white transition-colors">HDHub4u Official</p>
                            <span className="inline-flex items-center gap-1 text-[9px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-black">
                              HDHub4u.cl <Star className="w-2.5 h-2.5 fill-blue-300 text-blue-300" />
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">480p · 720p · 1080p · 4K Direct</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-blue-400 group-hover:text-white shrink-0" />
                      </a>

                      <a
                        href={`https://moviesdrive.org/?s=${encodeURIComponent(cleanSearchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-amber-950/80 to-slate-900 border border-amber-500/40 hover:border-amber-400 hover:bg-amber-950 transition-all group shadow-md"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-amber-400 group-hover:text-white transition-colors">MoviesDrive G-Drive</p>
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-black">V-Cloud</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">High Speed Direct Links</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-amber-400 group-hover:text-white shrink-0" />
                      </a>

                      <a
                        href={`https://rosmovies.com/search/${encodeURIComponent(cleanSearchQuery)}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-cyan-950/80 to-slate-900 border border-cyan-500/40 hover:border-cyan-400 hover:bg-cyan-950 transition-all group shadow-md"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-cyan-400 group-hover:text-white transition-colors">123Movies Direct Search</p>
                            <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded font-black">RosMovies</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5">HD Streams & Direct Downloads</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-cyan-400 group-hover:text-white shrink-0" />
                      </a>

                      <a
                        href={`https://videodownloader.site/?utm_source=MB_Official_Website&q=${encodeURIComponent(cleanSearchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-teal-950/80 to-slate-900 border border-teal-500/40 hover:border-teal-400 hover:bg-teal-950 transition-all group shadow-md"
                      >
                        <div>
                          <p className="text-xs font-bold text-teal-400 group-hover:text-white transition-colors">OmniSave Downloader</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">Direct Online Video Downloader</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-teal-400 group-hover:text-white shrink-0" />
                      </a>

                      <a
                        href={`https://1337x.to/search/${encodeURIComponent(cleanSearchQuery)}/1/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 rounded-xl bg-slate-800/90 border border-slate-700 hover:border-amber-500/50 hover:bg-slate-700 transition-all group shadow-md"
                      >
                        <div>
                          <p className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors">1337x Torrent Search</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">P2P Magnets & Torrents</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-white shrink-0" />
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })()}
          </div>
        </div>
      </div>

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

function getServerCategory(name: string): ('best' | 'premium' | '4k' | 'hindi' | 'multilanguage' | 'fast' | 'standard')[] {
  const categories: ('best' | 'premium' | '4k' | 'hindi' | 'multilanguage' | 'fast' | 'standard')[] = [];
  const lower = name.toLowerCase();

  if (
    lower.includes('filmu') ||
    lower.includes('film u') ||
    lower.includes('vidcore') ||
    lower.includes('embed-api') ||
    lower.includes('peachify') ||
    lower.includes('streamimdb') ||
    lower.includes('vidlink') ||
    lower.includes('vidsrc')
  ) {
    categories.push('best');
  }
  if (lower.includes('4k') || lower.includes('frembed') || lower.includes('vidzee')) {
    categories.push('4k');
  }
  if (lower.includes('filmu') || lower.includes('film u') || lower.includes('peachify') || lower.includes('videasy') || lower.includes('vidnest') || lower.includes('peach') || lower.includes('hair')) {
    categories.push('multilanguage');
  }
  if (lower.includes('peachify') || lower.includes('videasy') || lower.includes('vidnest') || lower.includes('peach') || lower.includes('hair') || lower.includes('filmu') || lower.includes('film u')) {
    categories.push('hindi');
  }
  if (lower.includes('peachify') || lower.includes('streamimdb') || lower.includes('vsembed') || lower.includes('vidlink') || lower.includes('vidsrc') || lower.includes('filmu')) {
    categories.push('premium');
    categories.push('fast');
  }
  if (lower.includes('fast') || lower.includes('stream') || lower.includes('link')) {
    categories.push('fast');
  }
  if (categories.length === 0) {
    categories.push('standard');
  }

  return categories;
}

function getServerInfo(name: string) {
  const speed = getServerSpeedBadge(name);
  const speedPrefix = speed.badge ? `[${speed.badge}] ` : '';

  let labelSuffix = '';
  let IconComponent = Radio;
  let iconColor = 'text-red-400';

  if (name.includes('Embed-API')) {
    labelSuffix = ' (Best • Default Server)';
    IconComponent = Star;
    iconColor = 'fill-amber-400 text-amber-400';
  } else if (name.includes('FilmU') || name.includes('filmu')) {
    labelSuffix = ' (Multi-Language • Fast)';
    IconComponent = Sparkles;
    iconColor = 'text-cyan-400';
  } else if (name.includes('Vidcore')) {
    labelSuffix = ' (Fast • 2nd Choice)';
    IconComponent = Sparkles;
    iconColor = 'text-cyan-400';
  } else if (name.includes('Peachify')) {
    labelSuffix = ' (Recommended • Hindi Dub)';
    IconComponent = Star;
    iconColor = 'fill-amber-400 text-amber-400';
  } else if (name.includes('StreamIMDB')) {
    labelSuffix = ' (Ultra Smooth & Clean)';
    IconComponent = Sparkles;
    iconColor = 'text-cyan-400';
  } else if (name.includes('VSEmbed')) {
    labelSuffix = ' (High Quality)';
    IconComponent = Flame;
    iconColor = 'text-orange-400';
  } else if (name.includes('VidLink')) {
    labelSuffix = ' (Fast & Auto-Play)';
    IconComponent = Zap;
    iconColor = 'text-yellow-400';
  } else if (name.includes('VidSrc')) {
    labelSuffix = ' (Fast & Reliable)';
    IconComponent = Zap;
    iconColor = 'text-yellow-400';
  } else if (name.includes('Videasy') || name.includes('VidNest')) {
    labelSuffix = ' (Hindi Audio Available)';
  }

  return {
    label: `${speedPrefix}${name}${labelSuffix}`,
    Icon: IconComponent,
    iconColor,
  };
}

function getServerLabel(name: string): string {
  return getServerInfo(name).label;
}
