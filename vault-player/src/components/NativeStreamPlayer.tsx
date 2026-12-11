'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Server,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
} from 'lucide-react';

interface NativeStreamPlayerProps {
  streamUrl: string;
  title?: string;
  serverName?: string;
  availableStreams?: { name: string; url: string; quality?: string }[];
  onSelectStream?: (url: string) => void;
}

export default function NativeStreamPlayer({
  streamUrl,
  title = 'Native Self-Hosted Stream',
  serverName = 'Vault-CDN Self-Hosted HLS Node',
  availableStreams = [],
  onSelectStream,
}: NativeStreamPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // HLS stream binding & setup
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    setLoading(true);
    setErrorMsg(null);

    let hls: Hls | null = null;

    if (Hls.isSupported() && (streamUrl.includes('.m3u8') || streamUrl.includes('mux.dev'))) {
      hls = new Hls({ enableWorker: true });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        setDuration(video.duration || 0);
        video.play().then(() => setIsPlaying(true)).catch(() => {
          setIsPlaying(false);
          video.muted = true;
          setIsMuted(true);
          video.play().then(() => setIsPlaying(true)).catch(() => {});
        });
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          setErrorMsg('Stream connection failed. Click Retry or switch Node.');
          setLoading(false);
        }
      });
    } else {
      video.src = streamUrl;
      video.addEventListener('loadeddata', () => {
        setLoading(false);
        setDuration(video.duration || 0);
      });
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [streamUrl]);

  // Video progress time updates
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (newVol: number) => {
    if (!videoRef.current) return;
    setVolume(newVol);
    videoRef.current.volume = newVol;
    setIsMuted(newVol === 0);
    videoRef.current.muted = newVol === 0;
  };

  const handleSeek = (newTime: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const skipSeconds = (seconds: number) => {
    if (!videoRef.current) return;
    handleSeek(Math.min(Math.max(videoRef.current.currentTime + seconds, 0), duration));
  };

  const handleSpeedChange = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
      setIsFullscreen(false);
    } else {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    }
  };

  const formatTime = (timeInSec: number) => {
    if (isNaN(timeInSec)) return '00:00';
    const mins = Math.floor(timeInSec / 60);
    const secs = Math.floor(timeInSec % 60);
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black overflow-hidden group select-none flex items-center justify-center font-sans"
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
        playsInline
      />

      {/* Loading Spinner */}
      {loading && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-30 flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-neutral-300">
            Connecting to <span className="text-white">{serverName}</span>...
          </p>
        </div>
      )}

      {/* Error View */}
      {errorMsg && (
        <div className="absolute inset-0 bg-black/90 backdrop-blur-xl z-40 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm font-bold text-red-500">{errorMsg}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry Stream Connection
          </button>
        </div>
      )}

      {/* ── ALWAYS VISIBLE / HOVER FULL CONTROL BAR ── */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-300 z-20 flex flex-col gap-2.5">

        {/* Timeline Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono font-bold text-neutral-300 w-12">{formatTime(currentTime)}</span>
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            className="flex-1 h-1.5 bg-white/20 accent-red-600 rounded-lg cursor-pointer hover:h-2 transition-all"
          />
          <span className="text-[11px] font-mono font-bold text-neutral-400 w-12 text-right">{formatTime(duration)}</span>
        </div>

        {/* Player Controls Bar */}
        <div className="flex items-center justify-between">

          {/* Left Controls (Play/Pause, Skip 10s, Volume) */}
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center justify-center shadow-lg shadow-red-600/30 transition-transform active:scale-95 cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              onClick={() => skipSeconds(-10)}
              className="text-neutral-300 hover:text-white transition-colors p-1"
              title="Rewind 10s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => skipSeconds(10)}
              className="text-neutral-300 hover:text-white transition-colors p-1"
              title="Forward 10s"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-2 group/vol ml-2">
              <button onClick={toggleMute} className="text-neutral-300 hover:text-white transition-colors">
                {isMuted || volume === 0 ? <VolumeX className="w-4.5 h-4.5 text-red-500" /> : <Volume2 className="w-4.5 h-4.5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-16 h-1 bg-white/30 accent-red-600 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* Right Controls (Server Nodes, Speed, Fullscreen) */}
          <div className="flex items-center gap-3">

            {/* Speed Selector */}
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 cursor-pointer border border-white/10"
              >
                <span>{playbackSpeed}x</span>
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-10 right-0 bg-neutral-900 border border-white/10 rounded-xl p-1.5 shadow-2xl flex flex-col gap-1 w-20 z-50">
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSpeedChange(s)}
                      className={`text-xs py-1 rounded-lg font-bold text-center ${
                        playbackSpeed === s ? 'bg-red-600 text-white' : 'hover:bg-white/10 text-neutral-300'
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Server Node Selector */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-white/10"
            >
              <Server className="w-3.5 h-3.5 text-red-500" />
              <span>{serverName}</span>
            </button>

            {/* Fullscreen Toggle */}
            <button onClick={toggleFullscreen} className="text-neutral-300 hover:text-white transition-colors p-1">
              {isFullscreen ? <Minimize className="w-4.5 h-4.5" /> : <Maximize className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Server Node Selection Drawer */}
      {showSettings && availableStreams.length > 0 && (
        <div className="absolute top-14 right-4 z-50 w-72 bg-neutral-900/95 border border-white/10 rounded-2xl p-4 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-neutral-300">Self-Hosted Stream Nodes</h3>
            <button onClick={() => setShowSettings(false)} className="text-neutral-400 text-xs font-bold">✕</button>
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {availableStreams.map((s) => (
              <button
                key={s.url}
                onClick={() => {
                  if (onSelectStream) onSelectStream(s.url);
                  setShowSettings(false);
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-neutral-200 flex items-center justify-between transition-all"
              >
                <span>{s.name}</span>
                <span className="text-[10px] font-bold text-red-400">{s.quality || 'HLS 1080p'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
