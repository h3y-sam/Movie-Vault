'use client';

import Hls from 'hls.js';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Captions,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Languages,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  buildMovieBoxPlaybackUrl,
  getMovieBoxStream,
  MOVIEBOX_API_BASE,
  movieBoxSourceLabel,
  MovieBoxItem,
  MovieBoxStream,
  MovieBoxSubtitle,
  rankMovieBoxResults,
  searchMovieBox,
} from '@/lib/movieboxClient';

interface MovieBoxPlayerProps {
  tmdbId?: number;
  title: string;
  mediaType: 'movie' | 'tv';
  year?: number;
  season?: number;
  episode?: number;
  poster?: string;
  /** When set, play this MovieBox subject directly instead of searching by title. */
  subjectId?: string;
  initialItem?: MovieBoxItem;
  onSeasonChange?: (season: number) => void;
  onEpisodeChange?: (episode: number) => void;
}

interface LoadedSubtitle extends MovieBoxSubtitle {
  key: string;
  label: string;
  src: string;
}

interface AudioTrackOption {
  index: number;
  label: string;
  lang?: string;
}

type MenuKey = 'quality' | 'audio' | 'captions' | 'speed' | 'episodes' | null;

function toWebVtt(text: string): string {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r/g, '');
  if (/^WEBVTT/m.test(normalized)) return normalized;
  const body = normalized
    // SRT uses a comma before milliseconds; WebVTT requires a dot on BOTH
    // the start and end timestamp of a cue.
    .replace(/((?:\d{1,2}:)?\d{2}:\d{2}),(\d{3})/g, '$1.$2')
    // Only strip numeric cue sequence lines immediately preceding a timestamp line.
    .replace(/^\d+\s*\n(?=(?:\d{1,2}:)?\d{2}:\d{2}\.\d{3})/gm, '')
    .trim();
  return `WEBVTT\n\n${body}`;
}

function isHlsStream(stream: MovieBoxStream, playbackUrl?: string): boolean {
  return Boolean(
    stream.isHls ||
    /\.m3u8(?:$|\?)/i.test(stream.url) ||
    (playbackUrl && /\.m3u8(?:$|\?)/i.test(playbackUrl))
  );
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const remainder = whole % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
    : `${minutes}:${String(remainder).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

/* ─── Small presentational helpers ─── */

function ControlButton({
  label,
  onClick,
  children,
  className = '',
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white ${className}`}
    >
      {children}
    </button>
  );
}

function MenuTrigger({
  active,
  onClick,
  icon,
  label,
  value,
  disabled = false,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  value?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-expanded={active}
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-md transition disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'border-red-500/60 bg-red-600/25 text-white'
          : 'border-white/10 bg-black/40 text-white/75 hover:border-white/25 hover:bg-black/60 hover:text-white'
      }`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
      {value && (
        <span className="max-w-16 truncate rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-white/85">
          {value}
        </span>
      )}
      <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${active ? 'rotate-180' : ''}`} />
    </button>
  );
}

function MenuPanel({ children }: { children: ReactNode }) {
  return (
    <div className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-white/10 bg-[#0b0d16]/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl animate-fade-in">
      {children}
    </div>
  );
}

function MenuSection({ title }: { title: string }) {
  return (
    <p className="px-2.5 pb-1 pt-2 text-[9px] font-black uppercase tracking-[0.18em] text-white/35 first:pt-1">
      {title}
    </p>
  );
}

function MenuItem({
  active = false,
  onClick,
  children,
  disabled = false,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
        active ? 'bg-red-600/20 text-red-300' : 'text-white/70 hover:bg-white/[0.08] hover:text-white'
      }`}
    >
      <span className="min-w-0 truncate">{children}</span>
      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
    </button>
  );
}

function EmptyMenuNote({ children }: { children: ReactNode }) {
  return <p className="px-2.5 py-2 text-[11px] font-medium text-white/40">{children}</p>;
}

export default function MovieBoxPlayer({
  tmdbId = 0,
  title,
  mediaType,
  year,
  season = 1,
  episode = 1,
  poster,
  subjectId: directSubjectId,
  initialItem,
  onSeasonChange,
  onEpisodeChange,
}: MovieBoxPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const seekBarRef = useRef<HTMLDivElement>(null);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoplayAfterSeekRef = useRef(false);
  const hlsRef = useRef<Hls | null>(null);
  const requestIdRef = useRef(0);
  const offsetRef = useRef(0);
  const pendingSeekRef = useRef(0);
  const objectUrlsRef = useRef<string[]>([]);

  const [sources, setSources] = useState<MovieBoxItem[]>([]);
  const [selectedSource, setSelectedSource] = useState<MovieBoxItem | null>(null);
  const [stream, setStream] = useState<MovieBoxStream | null>(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [qualities, setQualities] = useState<string[]>([]);
  const [quality, setQuality] = useState('720p');
  const [subtitles, setSubtitles] = useState<MovieBoxSubtitle[]>([]);
  const [loadedSubtitles, setLoadedSubtitles] = useState<LoadedSubtitle[]>([]);
  const [selectedSubtitle, setSelectedSubtitle] = useState('off');
  const [subtitleLoading, setSubtitleLoading] = useState(false);
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [selectedAudio, setSelectedAudio] = useState(-1);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [seekPreview, setSeekPreview] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isHls, setIsHls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [isSeekReloading, setIsSeekReloading] = useState(false);
  const [loadingHintIndex, setLoadingHintIndex] = useState(0);
  const [showNextPrompt, setShowNextPrompt] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const nextTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const openMenuRef = useRef<MenuKey>(null);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const isScrubbingRef = useRef(false);
  const seekPreviewRef = useRef<number | null>(null);
  const hlsRecoveryAttemptedRef = useRef(false);

  useEffect(() => {
    openMenuRef.current = openMenu;
  }, [openMenu]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const loadStream = useCallback(async (item: MovieBoxItem, requestedQuality: string, startTime = 0) => {
    const requestId = ++requestIdRef.current;
    const subjectId = String(item.subjectId || item.id || '');
    if (!subjectId) throw new Error('StremioTV search result did not include a subject ID');

    setIsLoading(true);
    setError('');
    setStream(null);
    setMediaUrl('');
    setSubtitles([]);
    setLoadedSubtitles([]);
    setSelectedSubtitle('off');
    setAudioTracks([]);
    setSelectedAudio(-1);
    setHasStarted(false);
    setBuffered(0);
    setIsBuffering(false);
    setDuration(0);
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
    setCurrentTime(startTime);

    try {
      const resolved = await getMovieBoxStream(subjectId, season, episode, requestedQuality);
      if (requestId !== requestIdRef.current) return;

      const availableQualities = (resolved.qualityList || [])
        .map((value) => String(value).trim())
        .filter(Boolean)
        .filter((value, index, list) => list.findIndex((other) => other.toLowerCase() === value.toLowerCase()) === index);
      const resolvedQuality = resolved.quality ? String(resolved.quality).trim() : '';
      const actualQuality =
        availableQualities.find((value) => value.toLowerCase() === resolvedQuality.toLowerCase()) ||
        resolvedQuality ||
        availableQualities.find((value) => value.toLowerCase() === requestedQuality.toLowerCase()) ||
        availableQualities[0] ||
        requestedQuality;
      setQualities(availableQualities);
      setQuality(actualQuality);
      setStream(resolved);
      setSubtitles(resolved.subtitles || []);
      const nextMediaUrl = buildMovieBoxPlaybackUrl(subjectId, resolved, season, episode, actualQuality);
      setIsHls(isHlsStream(resolved, nextMediaUrl));
      setDuration(Number(resolved.duration) || 0);
      offsetRef.current = 0;
      pendingSeekRef.current = startTime;
      setMediaUrl(nextMediaUrl);
    } catch (cause) {
      if (requestId === requestIdRef.current) {
        setError(cause instanceof Error ? cause.message : 'Could not resolve a StremioTV stream.');
      }
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }, [episode, season]);

  useEffect(() => {
    if (!directSubjectId && (!title.trim() || title.trim() === 'Loading...')) {
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function resolveMovie() {
      setIsLoading(true);
      setError('');
      setMediaUrl('');
      setSources([]);
      setSelectedSource(null);
      try {
        if (directSubjectId) {
          const directId = String(directSubjectId);
          const initial: MovieBoxItem = initialItem
            ? {
                ...initialItem,
                subjectId: String(initialItem.subjectId || initialItem.id || directId),
                id: String(initialItem.id || initialItem.subjectId || directId),
                title: initialItem.title || title,
              }
            : {
                subjectId: directId,
                id: directId,
                title,
                subjectType: mediaType === 'tv' ? 2 : 1,
                poster,
                cover: poster,
              };
          setSources([initial]);
          setSelectedSource(initial);

          // Populate language/source alternatives in the background without delaying playback.
          void searchMovieBox(title, controller.signal)
            .then((found) => {
              if (cancelled) return;
              const ranked = rankMovieBoxResults(found, title, mediaType, year);
              if (ranked.length > 0) {
                const merged = [
                  initial,
                  ...ranked.filter((item) => String(item.subjectId || item.id) !== directId),
                ].slice(0, 8);
                setSources(merged);
              }
            })
            .catch(() => {});

          await loadStream(initial, quality);
          return;
        }

        const queries = Array.from(new Set([
          title,
          title.replace(/\s*\([^)]*\)\s*/g, ' ').trim(),
        ].filter(Boolean)));
        let matches: MovieBoxItem[] = [];
        for (const query of queries) {
          const found = rankMovieBoxResults(await searchMovieBox(query, controller.signal), query, mediaType, year);
          if (found.length > 0) {
            matches = found;
            break;
          }
        }
        if (cancelled) return;
        if (matches.length === 0) throw new Error(`No StremioTV match found for “${title}”`);

        setSources(matches);
        const initial = matches[0];
        setSelectedSource(initial);
        await loadStream(initial, quality);
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : 'Could not connect to StremioTV streaming server.');
          setIsLoading(false);
        }
      }
    }

    void resolveMovie();
    return () => {
      cancelled = true;
      controller.abort();
      requestIdRef.current += 1;
    };
  // Resolve again when the title/episode changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tmdbId, title, mediaType, year, season, episode, directSubjectId]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !mediaUrl) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    setIsPlaying(false);
    setIsBuffering(false);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (isHls && (!mediaUrl.includes('/play-compat/') || mediaUrl.includes('/play-compat-hls/')) && Hls.isSupported()) {
      hlsRecoveryAttemptedRef.current = false;
      const startPosition = pendingSeekRef.current > 0 ? pendingSeekRef.current : -1;
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startPosition,
        manifestLoadingTimeOut: 20000,
        fragLoadingTimeOut: 35000,
      });
      hlsRef.current = hls;
      hls.loadSource(mediaUrl);
      hls.attachMedia(video);

      const syncAudioTracks = () => {
        const tracks = hls.audioTracks.map((track, index) => ({
          index,
          label: track.name || track.lang || `Audio ${index + 1}`,
          lang: track.lang,
        }));
        setAudioTracks(tracks);
        setSelectedAudio(hls.audioTrack);
      };

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        syncAudioTracks();
        if (pendingSeekRef.current > 0 && Math.abs(video.currentTime - pendingSeekRef.current) > 1.5) {
          video.currentTime = pendingSeekRef.current;
        }
        pendingSeekRef.current = 0;
      });
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, syncAudioTracks);
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (!hlsRecoveryAttemptedRef.current) {
          hlsRecoveryAttemptedRef.current = true;
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
            return;
          }
        }
        setError(`HLS playback failed (${data.details || 'stream error'}).`);
      });
    } else {
      video.src = mediaUrl;
      video.load();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [isHls, mediaUrl]);

  const syncSubtitleModes = () => {
    const video = videoRef.current;
    if (!video) return;
    Array.from(video.textTracks).forEach((track, index) => {
      const loaded = loadedSubtitles[index];
      track.mode = loaded && loaded.key === selectedSubtitle ? 'showing' : 'disabled';
    });
  };

  useEffect(() => {
    syncSubtitleModes();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedSubtitles, selectedSubtitle]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
  }, [isMuted, playbackRate, volume]);

  useEffect(() => () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current = [];
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const showControlsTemporarily = useCallback(() => {
    setControlsVisible(true);
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    hideControlsTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !openMenuRef.current) {
        setControlsVisible(false);
        setOpenMenu(null);
      }
    }, 3200);
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      setControlsVisible(true);
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
      return;
    }
    showControlsTemporarily();
  }, [isPlaying, showControlsTemporarily]);

  useEffect(() => {
    if (openMenu) {
      setControlsVisible(true);
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    } else if (isPlaying) {
      showControlsTemporarily();
    }
  }, [openMenu, isPlaying, showControlsTemporarily]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingHintIndex(0);
      return;
    }
    const hints = 4;
    const timer = setInterval(() => setLoadingHintIndex((i) => (i + 1) % hints), 1600);
    return () => clearInterval(timer);
  }, [isLoading]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('stremiotv-auto-next');
      if (raw != null) setAutoNext(raw === '1');
    } catch {}
  }, []);

  useEffect(() => {
    setShowNextPrompt(false);
    setNextCountdown(null);
    if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
  }, [season, episode, title]);

  useEffect(() => {
    return () => {
      if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
    };
  }, []);

  const changeSource = async (subjectId: string) => {
    const item = sources.find((source) => String(source.subjectId || source.id) === subjectId);
    if (!item) return;
    autoplayAfterSeekRef.current = Boolean(videoRef.current && !videoRef.current.paused);
    setSelectedSource(item);
    await loadStream(item, quality, currentTime);
  };

  const changeQuality = async (nextQuality: string) => {
    if (nextQuality.toLowerCase() === quality.toLowerCase()) return;
    autoplayAfterSeekRef.current = Boolean(videoRef.current && !videoRef.current.paused);
    setQuality(nextQuality);
    if (selectedSource) await loadStream(selectedSource, nextQuality, currentTime);
  };

  const selectAudioTrack = (index: number) => {
    setSelectedAudio(index);
    if (hlsRef.current) {
      hlsRef.current.audioTrack = index;
      return;
    }
    const video = videoRef.current as (HTMLVideoElement & { audioTracks?: { enabled: boolean }[] }) | null;
    if (video?.audioTracks) {
      for (let i = 0; i < video.audioTracks.length; i++) {
        video.audioTracks[i].enabled = i === index;
      }
    }
  };

  const selectSubtitle = async (key: string) => {
    setSelectedSubtitle(key);
    if (key === 'off' || loadedSubtitles.some((item) => item.key === key)) return;
    const subtitle = subtitles.find((item, index) => String(item.id || item.url || index) === key);
    if (!subtitle?.url) return;

    setSubtitleLoading(true);
    try {
      const proxy = new URL(`${MOVIEBOX_API_BASE}/sub-proxy`);
      proxy.searchParams.set('u', subtitle.url);
      const response = await fetch(proxy, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Subtitle request failed (${response.status})`);
      const vtt = toWebVtt(await response.text());
      const src = URL.createObjectURL(new Blob([vtt], { type: 'text/vtt;charset=utf-8' }));
      objectUrlsRef.current.push(src);
      const loaded = {
        ...subtitle,
        key,
        label: subtitle.lanName || subtitle.lan || `Subtitle ${loadedSubtitles.length + 1}`,
        src,
      };
      setLoadedSubtitles((previous) => [...previous.filter((item) => item.key !== key), loaded]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load this subtitle.');
      setSelectedSubtitle('off');
    } finally {
      setSubtitleLoading(false);
    }
  };

  const seekTo = useCallback(async (target: number) => {
    setSeekPreview(null);
    seekPreviewRef.current = null;
    isScrubbingRef.current = false;
    if (!Number.isFinite(target) || !videoRef.current || !selectedSource) return;

    const video = videoRef.current;
    const maxDur = durationRef.current > 0
      ? durationRef.current
      : (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0);
    const next = maxDur > 0 ? Math.max(0, Math.min(target, maxDur)) : Math.max(0, target);

    if (video.readyState === 0) {
      pendingSeekRef.current = next;
      setCurrentTime(next);
      return;
    }

    pendingSeekRef.current = 0;
    video.currentTime = next;
    setCurrentTime(offsetRef.current + next);
  }, [selectedSource]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => setError('Press play to start this stream.'));
    else video.pause();
  }, []);

  const seekRelative = useCallback((seconds: number) => {
    void seekTo(currentTimeRef.current + seconds);
  }, [seekTo]);

  const changeVolume = useCallback((next: number) => {
    const clamped = Math.min(1, Math.max(0, next));
    setVolume(clamped);
    setIsMuted(clamped === 0);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void container.requestFullscreen().catch(() => {});
  }, []);

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await video.requestPictureInPicture();
    } catch {
      setError('Picture-in-Picture is unavailable for this stream.');
    }
  };

  const keyActionRef = useRef({
    togglePlay,
    seekRelative,
    changeVolume,
    toggleFullscreen,
    volume,
  });

  useEffect(() => {
    keyActionRef.current = {
      togglePlay,
      seekRelative,
      changeVolume,
      toggleFullscreen,
      volume,
    };
  }, [togglePlay, seekRelative, changeVolume, toggleFullscreen, volume]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (/^(input|select|textarea|button)$/i.test(target.tagName) || target.isContentEditable)) return;
      const actions = keyActionRef.current;
      switch (event.key.toLowerCase()) {
        case ' ':
        case 'k':
          event.preventDefault();
          actions.togglePlay();
          break;
        case 'arrowleft':
          event.preventDefault();
          actions.seekRelative(-10);
          break;
        case 'arrowright':
          event.preventDefault();
          actions.seekRelative(10);
          break;
        case 'arrowup':
          event.preventDefault();
          actions.changeVolume(actions.volume + 0.1);
          break;
        case 'arrowdown':
          event.preventDefault();
          actions.changeVolume(actions.volume - 0.1);
          break;
        case 'm':
          setIsMuted((muted) => !muted);
          break;
        case 'f':
          actions.toggleFullscreen();
          break;
        case 'c':
          setOpenMenu((menu) => (menu === 'captions' ? null : 'captions'));
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (!isScrubbingRef.current) return;
      const target = seekPreviewRef.current;
      isScrubbingRef.current = false;
      seekPreviewRef.current = null;
      setSeekPreview(null);
      if (target !== null) {
        void seekTo(target);
      }
    };
    const handleGlobalPointerCancel = () => {
      if (!isScrubbingRef.current) return;
      isScrubbingRef.current = false;
      seekPreviewRef.current = null;
      setSeekPreview(null);
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerCancel);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerCancel);
    };
  }, [seekTo]);

  const activeSubtitle = subtitles.find((item, index) => String(item.id || item.url || index) === selectedSubtitle);
  const effectiveDuration = duration;
  const displayedTime = seekPreview ?? currentTime;
  const subjectId = String(selectedSource?.subjectId || selectedSource?.id || '');
  const playedPercent = effectiveDuration > 0 ? Math.min(100, (displayedTime / effectiveDuration) * 100) : 0;
  const bufferedPercent = effectiveDuration > 0 ? Math.min(100, (buffered / effectiveDuration) * 100) : 0;
  const selectedAudioLabel = audioTracks.find((track) => track.index === selectedAudio)?.lang
    || audioTracks.find((track) => track.index === selectedAudio)?.label
    || '';
  const subtitleLabel = selectedSubtitle === 'off'
    ? 'Off'
    : activeSubtitle?.lanName || activeSubtitle?.lan || 'On';

  const handleSeekBarMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = seekBarRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setHoverPercent(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)));
  };

  const controlsClass = controlsVisible
    ? 'opacity-100'
    : 'pointer-events-none opacity-0';

  return (
    <div
      ref={containerRef}
      className="group/player relative h-full min-h-[260px] w-full overflow-hidden rounded-2xl border border-white/10 bg-black text-white"
      onMouseMove={showControlsTemporarily}
      onMouseLeave={() => {
        if (isPlaying && !openMenu) setControlsVisible(false);
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        crossOrigin="anonymous"
        className="absolute inset-0 h-full w-full bg-black object-contain"
        onClick={() => {
          if (openMenu) {
            setOpenMenu(null);
            return;
          }
          togglePlay();
        }}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setIsPlaying(true);
          setHasStarted(true);
          setIsBuffering(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onPlaying={() => setIsBuffering(false)}
        onCanPlay={() => {
          setIsBuffering(false);
          setIsSeekReloading(false);
          syncSubtitleModes();
          if (autoplayAfterSeekRef.current) {
            autoplayAfterSeekRef.current = false;
            void videoRef.current?.play().catch(() => {});
          }
        }}
        onSeeking={() => setIsBuffering(true)}
        onSeeked={() => {
          setIsBuffering(false);
          setIsSeekReloading(false);
          const video = videoRef.current;
          if (video) setCurrentTime(offsetRef.current + video.currentTime);
        }}
        onProgress={() => {
          const video = videoRef.current;
          if (!video || video.buffered.length === 0) return;
          const pos = video.currentTime;
          let bufferedEnd = video.buffered.end(video.buffered.length - 1);
          for (let i = 0; i < video.buffered.length; i++) {
            if (pos >= video.buffered.start(i) && pos <= video.buffered.end(i)) {
              bufferedEnd = video.buffered.end(i);
              break;
            }
          }
          setBuffered(offsetRef.current + bufferedEnd);
        }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (!video || isScrubbingRef.current || pendingSeekRef.current > 0) return;
          const t = offsetRef.current + video.currentTime;
          setCurrentTime(t);
          const canNext = (mediaType === 'tv' || !!onEpisodeChange) && typeof onEpisodeChange === 'function';
          if (canNext && duration > 0 && duration - t <= 30 && duration - t > 1) {
            setShowNextPrompt(true);
          } else if (canNext && duration > 0 && duration - t > 45) {
            setShowNextPrompt(false);
            setNextCountdown(null);
            if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
          }
        }}
        onEnded={() => {
          const canNext = (mediaType === 'tv' || !!onEpisodeChange) && typeof onEpisodeChange === 'function';
          if (!canNext) return;
          setShowNextPrompt(true);
          setIsPlaying(false);
          try {
            const raw = localStorage.getItem('stremiotv-auto-next');
            const enabled = raw == null ? autoNext : raw === '1';
            if (!enabled) { setNextCountdown(null); return; }
          } catch {}
          if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
          setNextCountdown(10);
          nextTimerRef.current = setInterval(() => {
            setNextCountdown((prev) => {
              if (prev == null) return prev;
              if (prev <= 1) {
                if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; }
                // trigger next
                setTimeout(() => onEpisodeChange?.(episode + 1), 0);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        }}
        onDurationChange={() => {
          const video = videoRef.current;
          if (video && Number.isFinite(video.duration) && video.duration > 0) {
            setDuration(video.duration);
          }
        }}
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (!video) return;
          if (Number.isFinite(video.duration) && video.duration > 0) {
            setDuration(video.duration);
          }
          if (pendingSeekRef.current > 0) {
            const target = Number.isFinite(video.duration) && video.duration > 0
              ? Math.min(pendingSeekRef.current, video.duration)
              : pendingSeekRef.current;
            video.currentTime = target;
            setCurrentTime(target);
            pendingSeekRef.current = 0;
          }

          if (!isHls) {
            const nativeTracks = (video as HTMLVideoElement & { audioTracks?: { enabled: boolean; label?: string; language?: string }[] }).audioTracks;
            if (nativeTracks && nativeTracks.length > 1) {
              setAudioTracks(Array.from(nativeTracks).map((track, index) => ({
                index,
                label: track.label || track.language || `Audio ${index + 1}`,
                lang: track.language,
              })));
              setSelectedAudio(0);
            }
          }
        }}
        onError={() => {
          setIsSeekReloading(false);
          if (videoRef.current?.error && !isLoading) setError(`Video playback failed (media error ${videoRef.current.error.code}).`);
        }}
      >
        {loadedSubtitles.map((subtitle) => (
          <track
            key={subtitle.key}
            kind="subtitles"
            src={subtitle.src}
            srcLang={subtitle.lan || 'und'}
            label={subtitle.label}
          />
        ))}
      </video>

      {/* Poster / paused overlay */}
      {!isLoading && !error && !isPlaying && !isSeekReloading && (
        <div
          className="absolute inset-0 z-10 cursor-pointer"
          onClick={() => {
            if (openMenu) {
              setOpenMenu(null);
              return;
            }
            togglePlay();
          }}
          onDoubleClick={toggleFullscreen}
          role="button"
          aria-label="Play"
        >
          {!hasStarted && poster && (
            <>
              <img src={poster} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl" />
              <div className="absolute inset-0 flex items-center justify-center p-8">
                <img
                  src={poster}
                  alt=""
                  className="max-h-[72%] max-w-[42%] rounded-xl object-contain shadow-2xl shadow-black/80 ring-1 ring-white/10"
                />
              </div>
            </>
          )}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600/90 shadow-[0_0_45px_rgba(225,29,72,0.55)] transition-transform duration-200 hover:scale-105 hover:bg-red-500">
              <Play className="ml-1 h-7 w-7 fill-white text-white" />
            </span>
          </div>
        </div>
      )}

      {/* Buffering spinner */}
      {(isSeekReloading || (isBuffering && isPlaying)) && !isLoading && !error && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm">
            <Loader2 className="h-7 w-7 animate-spin text-white" />
          </span>
        </div>
      )}

      {/* Loading / error overlay */}
      {(isLoading || error) && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/85 p-6 text-center">
          {isLoading ? (
            <>
              <div className="relative flex h-14 w-14 items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-white/10" />
                <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-red-500 border-r-red-500/40" />
                <Play className="ml-0.5 h-5 w-5 fill-white/90 text-white/90" />
              </div>
              <p className="text-sm font-semibold text-white">Finding the best stream for you…</p>
              <p className="max-w-md text-[11px] font-medium text-white/45 transition-opacity duration-300">
                {[
                  'Connecting to StremioTV servers…',
                  'Matching the best quality source…',
                  'Loading subtitles & audio tracks…',
                  'Almost ready — hang tight…',
                ][loadingHintIndex]}
              </p>
              <div className="mt-1 h-1 w-44 overflow-hidden rounded-full bg-white/10">
                <div className="animate-loader-slide h-full w-1/3 rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-400" />
              </div>
            </>
          ) : (
            <>
              <AlertTriangle className="h-9 w-9 text-amber-400" />
              <p className="max-w-xl text-sm font-semibold text-white">{error}</p>
              <button
                onClick={() => selectedSource && void loadStream(selectedSource, quality, currentTime)}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold transition hover:bg-red-500"
              >
                Retry
              </button>
            </>
          )}
        </div>
      )}

      {stream && !isLoading && !error && (
        <>
          {/* ── Top bar: title + quality / audio / captions / speed ── */}
          <div
            className={`absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/90 via-black/55 to-transparent px-3 pb-10 pt-3 transition-opacity duration-300 ${controlsClass}`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black tracking-tight text-white md:text-base">
                  {selectedSource?.title || title}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[9px] font-bold uppercase tracking-wide text-white/60">
                  {(mediaType === 'tv' || !!onEpisodeChange) && (
                    <span className="rounded bg-white/10 px-1.5 py-0.5">S{season} · E{episode}</span>
                  )}
                  {isHls && <span className="rounded bg-white/10 px-1.5 py-0.5">HLS</span>}
                  {activeSubtitle && (
                    <span className="flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5">
                      <Captions className="h-2.5 w-2.5" />
                      {activeSubtitle.lanName || activeSubtitle.lan || 'Subtitle'}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-1.5">
                {/* Quality */}
                <div className="relative">
                  <MenuTrigger
                    active={openMenu === 'quality'}
                    onClick={() => setOpenMenu((menu) => (menu === 'quality' ? null : 'quality'))}
                    icon={<Gauge className="h-3.5 w-3.5" />}
                    label="Quality"
                    value={(quality || '').toUpperCase()}
                  />
                  {openMenu === 'quality' && (
                    <MenuPanel>
                      <MenuSection title="Video quality" />
                      {qualities.length > 0 ? (
                        qualities.map((item) => (
                          <MenuItem
                            key={item}
                            active={item.toLowerCase() === quality.toLowerCase()}
                            onClick={() => {
                              setOpenMenu(null);
                              void changeQuality(item);
                            }}
                          >
                            {item.toUpperCase()}
                          </MenuItem>
                        ))
                      ) : (
                        <EmptyMenuNote>Only one quality is available.</EmptyMenuNote>
                      )}
                    </MenuPanel>
                  )}
                </div>

                {/* Audio */}
                <div className="relative hidden sm:block">
                  <MenuTrigger
                    active={openMenu === 'audio'}
                    onClick={() => setOpenMenu((menu) => (menu === 'audio' ? null : 'audio'))}
                    icon={<Languages className="h-3.5 w-3.5" />}
                    label="Audio"
                    value={selectedAudioLabel}
                  />
                  {openMenu === 'audio' && (
                    <MenuPanel>
                      <MenuSection title="Audio track" />
                      {audioTracks.length > 0 ? (
                        audioTracks.map((track) => (
                          <MenuItem
                            key={track.index}
                            active={track.index === selectedAudio}
                            onClick={() => {
                              setOpenMenu(null);
                              selectAudioTrack(track.index);
                            }}
                          >
                            {track.label}
                          </MenuItem>
                        ))
                      ) : (
                        <EmptyMenuNote>Single audio track in this stream.</EmptyMenuNote>
                      )}

                      {sources.length > 1 && (
                        <>
                          <MenuSection title="Language / source" />
                          {sources.map((source) => {
                            const id = String(source.subjectId || source.id);
                            return (
                              <MenuItem
                                key={id}
                                active={id === subjectId}
                                onClick={() => {
                                  setOpenMenu(null);
                                  void changeSource(id);
                                }}
                              >
                                {movieBoxSourceLabel(source)}
                              </MenuItem>
                            );
                          })}
                        </>
                      )}

                      <MenuSection title="Output" />
                      <MenuItem
                        active={isMuted}
                        onClick={() => {
                          setOpenMenu(null);
                          setIsMuted((muted) => !muted);
                        }}
                      >
                        {isMuted ? 'Unmute' : 'Mute'}
                      </MenuItem>
                    </MenuPanel>
                  )}
                </div>

                {/* Captions */}
                <div className="relative">
                  <MenuTrigger
                    active={openMenu === 'captions'}
                    onClick={() => setOpenMenu((menu) => (menu === 'captions' ? null : 'captions'))}
                    icon={subtitleLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Captions className="h-3.5 w-3.5" />}
                    label="Captions"
                    value={subtitleLabel}
                  />
                  {openMenu === 'captions' && (
                    <MenuPanel>
                      <MenuSection title="Subtitles" />
                      <MenuItem
                        active={selectedSubtitle === 'off'}
                        onClick={() => {
                          setOpenMenu(null);
                          void selectSubtitle('off');
                        }}
                      >
                        Off
                      </MenuItem>
                      {subtitles.map((item, index) => {
                        const key = String(item.id || item.url || index);
                        return (
                          <MenuItem
                            key={key}
                            active={key === selectedSubtitle}
                            onClick={() => {
                              setOpenMenu(null);
                              void selectSubtitle(key);
                            }}
                          >
                            {item.lanName || item.lan || `Subtitle ${index + 1}`}
                          </MenuItem>
                        );
                      })}
                      {subtitles.length === 0 && <EmptyMenuNote>No subtitles for this stream.</EmptyMenuNote>}
                    </MenuPanel>
                  )}
                </div>

                {/* Speed */}
                <div className="relative hidden sm:block">
                  <MenuTrigger
                    active={openMenu === 'speed'}
                    onClick={() => setOpenMenu((menu) => (menu === 'speed' ? null : 'speed'))}
                    icon={<Gauge className="h-3.5 w-3.5" />}
                    label="Speed"
                    value={`${playbackRate}×`}
                  />
                  {openMenu === 'speed' && (
                    <MenuPanel>
                      <MenuSection title="Playback speed" />
                      {SPEED_OPTIONS.map((rate) => (
                        <MenuItem
                          key={rate}
                          active={rate === playbackRate}
                          onClick={() => {
                            setPlaybackRate(rate);
                            setOpenMenu(null);
                          }}
                        >
                          {rate}× {rate === 1 ? '(Normal)' : ''}
                        </MenuItem>
                      ))}
                    </MenuPanel>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── Next episode prompt ── */}
          {(mediaType === 'tv' || !!onEpisodeChange) && showNextPrompt && onEpisodeChange && (
            <div className="absolute bottom-20 right-3 z-30 w-[min(320px,calc(100%-1.5rem))] rounded-2xl border border-white/10 bg-[#0b0d16]/95 p-3 shadow-2xl shadow-black/70 backdrop-blur-xl animate-fade-in" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">Up next</p>
                  <p className="mt-1 text-sm font-bold text-white">S{season} · Episode {episode + 1}</p>
                  <p className="mt-0.5 text-[11px] text-white/50">{nextCountdown != null ? `Playing next episode in ${nextCountdown}s` : 'Ready when you are'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setShowNextPrompt(false); setNextCountdown(null); if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; } }}
                  className="rounded-lg p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { if (nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; } setNextCountdown(null); onEpisodeChange(episode + 1); }}
                  className="flex-1 rounded-xl bg-white px-3 py-2 text-xs font-black text-black hover:bg-white/90"
                >
                  {nextCountdown != null ? `Next episode (${nextCountdown})` : 'Play next episode'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoNext;
                    setAutoNext(next);
                    try { localStorage.setItem('stremiotv-auto-next', next ? '1' : '0'); } catch {}
                    if (!next && nextTimerRef.current) { clearInterval(nextTimerRef.current); nextTimerRef.current = null; setNextCountdown(null); }
                  }}
                  className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${autoNext ? 'border-red-500/50 bg-red-600/15 text-red-200' : 'border-white/10 bg-white/5 text-white/70'}`}
                  title="Auto-play next episode"
                >
                  Auto {autoNext ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {/* ── Bottom bar: seek + transport ── */}
          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-3 pb-2.5 pt-12 transition-opacity duration-300 ${controlsClass}`}
            onClick={(event) => event.stopPropagation()}
          >
            {/* Seek bar */}
            <div
              ref={seekBarRef}
              className="group/seek relative flex h-5 w-full cursor-pointer items-center"
              onPointerMove={handleSeekBarMove}
              onPointerLeave={() => setHoverPercent(null)}
            >
              {hoverPercent !== null && effectiveDuration > 0 && (
                <span
                  className="pointer-events-none absolute -top-6 z-10 -translate-x-1/2 rounded bg-black/85 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
                  style={{ left: `${hoverPercent * 100}%` }}
                >
                  {formatTime(hoverPercent * effectiveDuration)}
                </span>
              )}
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/20 transition-all group-hover/seek:h-1.5">
                <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${bufferedPercent}%` }} />
                <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-600 to-rose-400" style={{ width: `${playedPercent}%` }} />
              </div>
              <span
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rounded-full bg-red-500 opacity-0 shadow-[0_0_10px_rgba(225,29,72,0.8)] transition-opacity group-hover/seek:opacity-100"
                style={{ left: `${playedPercent}%` }}
              />
              <input
                aria-label="Seek"
                type="range"
                min={0}
                max={Math.max(effectiveDuration, 1)}
                step={1}
                disabled={effectiveDuration <= 0}
                value={Math.min(displayedTime, Math.max(effectiveDuration, 1))}
                onPointerDown={() => {
                  isScrubbingRef.current = true;
                }}
                onChange={(event) => {
                  const val = Number(event.target.value);
                  seekPreviewRef.current = val;
                  setSeekPreview(val);
                  if (!isScrubbingRef.current) {
                    void seekTo(val);
                  }
                }}
                onPointerUp={(event) => {
                  isScrubbingRef.current = false;
                  const val = seekPreviewRef.current ?? Number(event.currentTarget.value);
                  seekPreviewRef.current = null;
                  void seekTo(val);
                }}
                onKeyUp={(event) => {
                  if (event.key === 'Enter' || event.key.startsWith('Arrow')) {
                    const val = Number(event.currentTarget.value);
                    isScrubbingRef.current = false;
                    seekPreviewRef.current = null;
                    void seekTo(val);
                  }
                }}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
              />
            </div>

            {/* Transport row */}
            <div className="mt-1 flex items-center gap-0.5 text-xs text-white">
              <ControlButton label={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay}>
                {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              </ControlButton>
              <ControlButton label="Back 10 seconds" onClick={() => seekRelative(-10)}>
                <RotateCcw className="h-4 w-4" />
              </ControlButton>
              <ControlButton label="Forward 10 seconds" onClick={() => seekRelative(10)}>
                <RotateCw className="h-4 w-4" />
              </ControlButton>

              <span className="ml-1 font-mono text-[11px] tabular-nums text-white/80">
                {formatTime(displayedTime)} <span className="text-white/35">/ {formatTime(effectiveDuration)}</span>
              </span>

              <div className="ml-auto flex items-center gap-0.5">
                {(mediaType === 'tv' || !!onEpisodeChange) && (
                  <div className="relative mr-1">
                    <button
                      type="button"
                      onClick={() => setOpenMenu((menu) => (menu === 'episodes' ? null : 'episodes'))}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${openMenu === 'episodes' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                      aria-label="Episodes"
                      title="Episodes"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 20h8"/><path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none"/></svg>
                      <span className="hidden sm:inline">S{season} E{episode}</span>
                      <span className="sm:hidden">Ep</span>
                    </button>
                    {openMenu === 'episodes' && (
                      <div className="absolute bottom-full right-0 z-40 mb-3 w-72 overflow-hidden rounded-2xl border border-white/10 bg-[#0b0d16]/96 p-3 shadow-2xl shadow-black/70 backdrop-blur-xl animate-fade-in">
                        <div className="mb-3 flex items-center justify-between">
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-white/50">Episodes</p>
                          <span className="rounded-md bg-red-600/20 px-2 py-0.5 text-[10px] font-bold text-red-300">S{season} · E{episode}</span>
                        </div>

                        <div className="mb-3">
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40">Season</p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSeasonChange?.(Math.max(1, season - 1))}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-white/80 hover:bg-white/10"
                              aria-label="Previous season"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <div className="flex-1 rounded-lg bg-white/[0.06] px-3 py-2 text-center text-sm font-bold text-white">Season {season}</div>
                            <button
                              type="button"
                              onClick={() => onSeasonChange?.(season + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-white/80 hover:bg-white/10"
                              aria-label="Next season"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-white/40">Episode</p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onEpisodeChange?.(Math.max(1, episode - 1))}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-white/80 hover:bg-white/10"
                              aria-label="Previous episode"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <div className="flex-1 rounded-lg bg-white/[0.06] px-3 py-2 text-center text-sm font-bold text-white">Episode {episode}</div>
                            <button
                              type="button"
                              onClick={() => onEpisodeChange?.(episode + 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-white/80 hover:bg-white/10"
                              aria-label="Next episode"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => { onEpisodeChange?.(episode + 1); setOpenMenu(null); }}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/[0.08] px-3 py-2.5 text-xs font-bold text-white hover:bg-white/[0.14]"
                        >
                          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 4 15 12 5 20 5 4" fill="currentColor" stroke="none"/><line x1="19" x2="19" y1="5" y2="19"/></svg>
                          Next Episode
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {(mediaType === 'tv' || !!onEpisodeChange) && (
                  <ControlButton label="Next episode" onClick={() => onEpisodeChange?.(episode + 1)}>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 4 15 12 5 20 5 4" fill="currentColor" stroke="none"/><line x1="19" x2="19" y1="5" y2="19"/></svg>
                  </ControlButton>
                )}

                <div className="group/volume hidden items-center sm:flex">
                  <ControlButton
                    label={isMuted ? 'Unmute' : 'Mute'}
                    onClick={() => setIsMuted((muted) => !muted)}
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : volume < 0.5 ? (
                      <Volume1 className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </ControlButton>
                  <input
                    aria-label="Volume"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(event) => changeVolume(Number(event.target.value))}
                    className="hidden w-16 cursor-pointer accent-red-500 sm:block"
                  />
                </div>

                <ControlButton label="Picture in picture" onClick={() => void togglePip()} className="hidden sm:inline-flex">
                  <PictureInPicture2 className="h-4 w-4" />
                </ControlButton>
                <ControlButton label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFullscreen}>
                  {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                </ControlButton>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
