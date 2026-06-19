'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { LiveChannel } from '@/types/livetv';

interface HLSPlayerProps {
  channel: LiveChannel;
  onError?: () => void;
}

export default function HLSPlayer({ channel, onError }: HLSPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [urlIndex, setUrlIndex] = useState(0);
  const [pipSupported, setPipSupported] = useState(false);
  const [isPip, setIsPip] = useState(false);

  const urls = [channel.streamUrl, ...(channel.alternativeUrls || [])];
  const currentStreamUrl = urls[urlIndex] || channel.streamUrl;

  useEffect(() => {
    const video = videoRef.current;
    if (typeof window !== 'undefined' && document.pictureInPictureEnabled && video) {
      setPipSupported(true);
    }

    if (!video) return;
    const handleEnterPip = () => setIsPip(true);
    const handleLeavePip = () => setIsPip(false);

    video.addEventListener('enterpictureinpicture', handleEnterPip);
    video.addEventListener('leavepictureinpicture', handleLeavePip);

    return () => {
      video.removeEventListener('enterpictureinpicture', handleEnterPip);
      video.removeEventListener('leavepictureinpicture', handleLeavePip);
    };
  }, []);

  const setStatus = (status: 'working' | 'broken') => {
    try {
      const stored = localStorage.getItem('sv_channel_statuses') || '{}';
      const parsed = JSON.parse(stored);
      parsed[channel.id] = status;
      localStorage.setItem('sv_channel_statuses', JSON.stringify(parsed));
      // Dispatch storage event so other components update dynamically
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      console.error(e);
    }
  };

  const proxyUrl = (url: string) =>
    `/api/cors-proxy?url=${encodeURIComponent(url)}`;

  const initPlayer = (streamUrl: string) => {
    const video = videoRef.current;
    if (!video) return;

    // Destroy previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setIsLoading(true);
    setError(null);

    const proxiedUrl = proxyUrl(streamUrl);

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });

      hlsRef.current = hls;
      hls.loadSource(proxiedUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        video.play().catch(() => {});
        setStatus('working');
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          // Try alternative URL if available
          if (urlIndex < urls.length - 1) {
            console.warn(`Stream failed to load, trying fallback URL ${urlIndex + 2}/${urls.length}: ${urls[urlIndex + 1]}`);
            setUrlIndex(prev => prev + 1);
          } else {
            setIsLoading(false);
            setError('Stream failed to load');
            setStatus('broken');
            onError?.();
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      video.src = proxiedUrl;
      
      const onLoadedMetadata = () => {
        setIsLoading(false);
        video.play().catch(() => {});
        setStatus('working');
      };
      
      const onVideoError = () => {
        if (urlIndex < urls.length - 1) {
          console.warn(`Stream failed to load, trying fallback URL ${urlIndex + 2}/${urls.length}: ${urls[urlIndex + 1]}`);
          setUrlIndex(prev => prev + 1);
        } else {
          setIsLoading(false);
          setError('Stream unavailable');
          setStatus('broken');
          onError?.();
        }
      };

      video.addEventListener('loadedmetadata', onLoadedMetadata);
      video.addEventListener('error', onVideoError);

      return () => {
        video.removeEventListener('loadedmetadata', onLoadedMetadata);
        video.removeEventListener('error', onVideoError);
      };
    } else {
      setError('HLS not supported in this browser');
      setIsLoading(false);
    }
  };

  // Reset URL index when channel changes
  useEffect(() => {
    setUrlIndex(0);
  }, [channel.streamUrl]);

  // Load stream when current URL changes
  useEffect(() => {
    const cleanupSafari = initPlayer(currentStreamUrl);
    return () => {
      hlsRef.current?.destroy();
      if (typeof cleanupSafari === 'function') cleanupSafari();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStreamUrl]);

  const handleRetry = () => {
    setUrlIndex(0);
    initPlayer(channel.streamUrl);
  };

  const togglePip = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch (e) {
      console.error('Failed to toggle Picture-in-Picture mode:', e);
    }
  };

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl group/player">
      {/* Video element */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        controls
        playsInline
        autoPlay
      />

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-10">
          <div className="relative mb-5">
            <div className="w-14 h-14 border-[3px] border-sv-red/30 rounded-full" />
            <div className="absolute inset-0 w-14 h-14 border-[3px] border-sv-red border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-white text-sm font-medium">Loading {channel.name}...</p>
          <p className="text-gray-500 text-xs mt-1">Connecting to live stream</p>
        </div>
      )}

      {/* Error overlay */}
      {error && !isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 gap-4 z-10 p-6">
          <div className="text-5xl">📡</div>
          <p className="text-white font-semibold text-lg text-center">{channel.name}</p>
          <p className="text-gray-400 text-sm text-center">
            This stream is currently unavailable or geo-blocked.
          </p>
          <button
            onClick={handleRetry}
            className="px-6 py-2.5 bg-sv-red hover:bg-sv-red-hover text-white rounded-lg font-medium transition-colors text-sm"
          >
            🔄 Retry Stream
          </button>
        </div>
      )}

      {/* LIVE badge — shown when stream is playing */}
      {!error && !isLoading && (
        <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 bg-sv-red text-white text-xs font-bold rounded-md uppercase tracking-wider shadow-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          LIVE
        </div>
      )}

      {/* Picture-in-Picture Button */}
      {!error && !isLoading && pipSupported && (
        <button
          onClick={togglePip}
          title={isPip ? "Exit Picture-in-Picture" : "Picture-in-Picture"}
          className="absolute top-3 right-3 z-10 flex items-center justify-center p-2 bg-black/60 hover:bg-sv-red text-white rounded-lg shadow-lg hover:scale-105 transition-all duration-200 border border-white/10 md:opacity-0 md:group-hover/player:opacity-100"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a2 2 0 01-2 2H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v6z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 19a2 2 0 01-2 2h-6a2 2 0 01-2-2v-4a2 2 0 012-2h6a2 2 0 012 2v4z" />
          </svg>
        </button>
      )}
    </div>
  );
}
