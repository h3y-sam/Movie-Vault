'use client';

import React, { useRef, useEffect } from 'react';
import { Monitor, MonitorOff, Maximize2, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@heroui/react';

interface ScreenShareViewProps {
  stream: MediaStream | null;
  sharerName?: string;
  isLocalSharer?: boolean;
  onStopShare?: () => void;
}

export default function ScreenShareView({
  stream,
  sharerName = 'Member',
  isLocalSharer = false,
  onStopShare,
}: ScreenShareViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = React.useState(false);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream]);

  const toggleFullscreen = () => {
    if (containerRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        containerRef.current.requestFullscreen().catch(() => {});
      }
    }
  };

  const toggleAudio = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
      {stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocalSharer || isMuted}
          className="w-full h-full object-contain"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center p-6 text-gray-400">
          <Monitor className="w-12 h-12 text-rose-500 mb-3 animate-pulse" />
          <h3 className="text-lg font-bold text-white mb-1">Connecting to Screen Share...</h3>
          <p className="text-xs text-gray-400">Receiving live stream with audio from {sharerName}</p>
        </div>
      )}

      {/* Screen Share Overlay Banner */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-3 bg-black/80 backdrop-blur-xl px-4 py-2 rounded-2xl border border-white/15 shadow-2xl">
        <span className="flex h-2.5 w-2.5 relative">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Monitor className="w-3.5 h-3.5 text-rose-400" />
            <span>{isLocalSharer ? 'You are sharing your screen' : `${sharerName} is sharing screen`}</span>
          </span>
          <span className="text-[10px] text-gray-400 font-mono">Live WebRTC Movie Stream • HD Audio</span>
        </div>

        {isLocalSharer && onStopShare && (
          <Button
            size="sm"
            variant="danger"
            onPress={onStopShare}
            className="ml-2 px-3 py-1 text-xs font-bold rounded-xl flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white shadow-lg"
          >
            <MonitorOff className="w-3.5 h-3.5" />
            <span>Stop Sharing</span>
          </Button>
        )}
      </div>

      {/* Controls Overlay */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 bg-black/80 backdrop-blur-xl p-1.5 rounded-2xl border border-white/15 shadow-2xl">
        {!isLocalSharer && (
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={toggleAudio}
            className="p-1.5 min-w-0 w-8 h-8 text-white hover:bg-white/10 rounded-xl"
            aria-label={isMuted ? 'Unmute Stream Audio' : 'Mute Stream Audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </Button>
        )}

        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          onPress={toggleFullscreen}
          className="p-1.5 min-w-0 w-8 h-8 text-white hover:bg-white/10 rounded-xl"
          aria-label="Toggle Fullscreen"
        >
          <Maximize2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
