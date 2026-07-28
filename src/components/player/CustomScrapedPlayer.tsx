'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Download,
  Settings,
  Zap,
  RotateCcw,
  RotateCw,
  PictureInPicture2,
  Tv,
  Check,
  ExternalLink,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { ScraperSourceResult } from '@/app/api/anime-scraper/route';

interface CustomScrapedPlayerProps {
  title: string;
  episode?: number;
  season?: number;
  streams: ScraperSourceResult[];
  downloads: ScraperSourceResult[];
  onReload?: () => void;
  isLoading?: boolean;
}

export const CustomScrapedPlayer: React.FC<CustomScrapedPlayerProps> = ({
  title,
  episode = 1,
  season = 1,
  streams,
  downloads,
  onReload,
  isLoading = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [currentStreamIndex, setCurrentStreamIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSourceMenu, setShowSourceMenu] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isHlsActive, setIsHlsActive] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const activeStream = streams[currentStreamIndex] || streams[0];

  // Helper to format time into MM:SS or HH:MM:SS
  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Reset controls hide timer
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSpeedMenu(false);
        setShowSourceMenu(false);
        setShowDownloadMenu(false);
      }, 3500);
    }
  };

  // Initialize stream playback
  useEffect(() => {
    if (!activeStream || !videoRef.current) return;

    setPlayerError(null);
    const video = videoRef.current;
    const streamUrl = activeStream.link;

    // Cleanup existing HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (activeStream.type === 'hls' || streamUrl.includes('.m3u8')) {
      setIsHlsActive(true);
      const proxiedUrl = `/api/cors-proxy?url=${encodeURIComponent(streamUrl)}`;

      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsRef.current = hls;
        hls.loadSource(proxiedUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
        });

        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            console.warn('HLS fatal error:', data);
            setPlayerError('HLS stream encountered a network issue. Try switching servers.');
          }
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = proxiedUrl;
        video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    } else {
      setIsHlsActive(false);
      if (activeStream.type === 'mp4') {
        video.src = streamUrl;
        video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeStream]);

  // Video event listeners
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (video.buffered.length > 0) {
        setBuffered(video.buffered.end(video.buffered.length - 1));
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
    };
  }, []);

  // Hotkey keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        toggleMute();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekRelative(5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekRelative(-5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted, volume]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const seekRelative = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.min(Math.max(videoRef.current.currentTime + seconds, 0), duration);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = parseFloat(e.target.value);
    setVolume(newVol);
    setIsMuted(newVol === 0);
    if (videoRef.current) {
      videoRef.current.volume = newVol;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    if (isMuted) {
      videoRef.current.muted = false;
      setIsMuted(false);
      if (volume === 0) setVolume(0.5);
    } else {
      videoRef.current.muted = true;
      setIsMuted(true);
    }
  };

  const changeSpeed = (speed: number) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    setShowSpeedMenu(false);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.warn('PiP failed:', err);
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10 group select-none flex flex-col justify-center items-center"
    >
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 text-red-500 animate-spin" />
          <span className="text-sm font-medium text-white/80">Scraping stream URLs from @justalk/anime-api...</span>
        </div>
      )}

      {/* Error Overlay */}
      {playerError && (
        <div className="absolute inset-0 bg-black/90 z-20 flex flex-col items-center justify-center p-6 text-center gap-3">
          <AlertTriangle className="w-12 h-12 text-yellow-500" />
          <p className="text-white text-base font-semibold">{playerError}</p>
          <button
            onClick={() => {
              const nextIndex = (currentStreamIndex + 1) % streams.length;
              setCurrentStreamIndex(nextIndex);
            }}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-sm font-medium rounded-xl transition shadow-lg flex items-center gap-2"
          >
            <Tv className="w-4 h-4" /> Switch to Next Scraped Server
          </button>
        </div>
      )}

      {/* Video Content */}
      {activeStream?.type === 'iframe' ? (
        <iframe
          src={activeStream.link}
          className="w-full h-full border-0"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          title={title}
        />
      ) : (
        <video
          ref={videoRef}
          onClick={togglePlay}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
        />
      )}

      {/* Center Big Play/Pause Touch Target (For direct HTML5/HLS video) */}
      {activeStream?.type !== 'iframe' && (
        <button
          onClick={togglePlay}
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-2xl transition-all transform duration-200 hover:scale-110 z-10 ${
            isPlaying ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
        </button>
      )}

      {/* Glassmorphic Player Header Bar */}
      <div
        className={`absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/90 via-black/40 to-transparent transition-opacity duration-300 z-20 flex items-center justify-between ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 bg-red-600/90 backdrop-blur-md text-white text-xs font-bold uppercase rounded-md tracking-wider flex items-center gap-1.5 shadow-md">
            <Zap className="w-3.5 h-3.5 fill-current" /> Scraped Stream
          </span>
          <h2 className="text-white text-sm md:text-base font-semibold truncate max-w-xs md:max-w-md">
            {title} {season && episode ? `- S${season} E${episode}` : ''}
          </h2>
        </div>

        {/* Source Switcher Header Pill */}
        <div className="relative">
          <button
            onClick={() => setShowSourceMenu(!showSourceMenu)}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-xs font-medium rounded-xl transition flex items-center gap-2"
          >
            <Tv className="w-3.5 h-3.5 text-red-400" />
            <span className="truncate max-w-[120px]">{activeStream?.source || 'Select Server'}</span>
          </button>

          {/* Source Dropdown Menu */}
          {showSourceMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl p-2 z-40 text-xs">
              <div className="px-2 py-1 text-white/50 font-medium border-b border-white/5 mb-1">
                Scraped Sources ({streams.length})
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {streams.map((st, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setCurrentStreamIndex(idx);
                      setShowSourceMenu(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between transition ${
                      currentStreamIndex === idx
                        ? 'bg-red-600/80 text-white font-medium'
                        : 'text-white/80 hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{st.source}</span>
                    {currentStreamIndex === idx && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Glassmorphic Custom Bottom Controls (HTML5/HLS Mode) */}
      {activeStream?.type !== 'iframe' && (
        <div
          className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/95 via-black/60 to-transparent transition-opacity duration-300 z-20 space-y-2.5 ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Progress Seek Bar */}
          <div className="relative w-full group/seek flex items-center">
            {/* Buffered Bar */}
            <div
              className="absolute h-1.5 bg-white/20 rounded-full transition-all"
              style={{ width: `${duration > 0 ? (buffered / duration) * 100 : 0}%` }}
            />
            {/* Playhead Progress Bar */}
            <div
              className="absolute h-1.5 bg-red-600 rounded-full transition-all"
              style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="relative w-full h-1.5 opacity-0 cursor-pointer z-10"
            />
          </div>

          {/* Controls Bar Row */}
          <div className="flex items-center justify-between text-white">
            {/* Left Controls: Play, Seek, Volume, Time */}
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="p-2 hover:bg-white/10 rounded-full transition text-white"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              <button
                onClick={() => seekRelative(-5)}
                className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition"
                title="Rewind 5s"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                onClick={() => seekRelative(5)}
                className="p-1.5 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition"
                title="Forward 5s"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              {/* Volume Slider Group */}
              <div className="flex items-center gap-2 group/vol">
                <button
                  onClick={toggleMute}
                  className="p-1.5 text-white/80 hover:text-white rounded-full transition"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-16 h-1 bg-white/30 accent-red-600 rounded-lg cursor-pointer"
                />
              </div>

              {/* Time Counter */}
              <div className="text-xs font-mono text-white/80 ml-1">
                {formatTime(currentTime)} / {formatTime(duration)}
              </div>
            </div>

            {/* Right Controls: Speed, Downloads, PiP, Fullscreen */}
            <div className="flex items-center gap-2">
              {/* Speed Selector */}
              <div className="relative">
                <button
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  className="px-2 py-1 text-xs font-semibold text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg transition"
                >
                  {playbackSpeed}x
                </button>
                {showSpeedMenu && (
                  <div className="absolute right-0 bottom-8 bg-neutral-900/95 border border-white/10 rounded-xl p-1.5 shadow-2xl z-40 space-y-1">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => changeSpeed(spd)}
                        className={`w-full text-left px-3 py-1 text-xs rounded-md transition ${
                          playbackSpeed === spd ? 'bg-red-600 text-white' : 'text-white/80 hover:bg-white/10'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Download Dropdown */}
              {downloads.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                    className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition"
                    title="Direct Download Links"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  {showDownloadMenu && (
                    <div className="absolute right-0 bottom-8 w-60 bg-neutral-900/95 border border-white/10 rounded-xl p-2 shadow-2xl z-40 text-xs">
                      <div className="px-2 py-1 text-white/50 font-medium border-b border-white/5 mb-1">
                        Download Links (@justalk)
                      </div>
                      <div className="space-y-1">
                        {downloads.map((dl, idx) => (
                          <a
                            key={idx}
                            href={dl.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full text-left px-2.5 py-1.5 text-white/80 hover:bg-white/10 rounded-lg flex items-center justify-between transition"
                          >
                            <span className="truncate">{dl.source}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-red-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Picture-in-Picture */}
              <button
                onClick={togglePiP}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition"
                title="Picture-in-Picture"
              >
                <PictureInPicture2 className="w-5 h-5" />
              </button>

              {/* Fullscreen */}
              <button
                onClick={toggleFullscreen}
                className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition"
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
