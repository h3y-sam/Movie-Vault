'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { LiveChannel } from '@/types/livetv';
import { Radio, RotateCcw, PictureInPicture2 } from 'lucide-react';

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
  const [useProxy, setUseProxy] = useState(false);

  const urls = [channel.streamUrl, ...(channel.alternativeUrls || [])];
  const currentStreamUrl = urls[urlIndex] || channel.streamUrl;

  const getTargetUrl = (url: string, proxy: boolean) => {
    if (!url) return '';
    if (proxy) return `/api/cors-proxy?url=${encodeURIComponent(url)}`;
    return url;
  };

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

  const initPlayer = (streamUrl: string, proxyMode: boolean) => {
    const video = videoRef.current;
    if (!video) return;

    // Destroy previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setIsLoading(true);
    setError(null);

    const targetUrl = getTargetUrl(streamUrl, proxyMode);

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
      });

      hlsRef.current = hls;
      hls.loadSource(targetUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        video.play().catch(() => {});
        setStatus('working');
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.warn(`HLS stream error (proxy=${proxyMode}):`, data);
          // 1. If we tried direct mode and it failed, try proxy mode for the same URL
          if (!proxyMode) {
            console.log('Flipping to CORS proxy mode...');
            setUseProxy(true);
            return;
          }

          // 2. If proxy mode failed too, try next alternative URL
          if (urlIndex < urls.length - 1) {
            console.warn(`Stream failed, trying alternative URL ${urlIndex + 2}/${urls.length}`);
            setUseProxy(false);
            setUrlIndex(prev => prev + 1);
          } else {
            setIsLoading(false);
            setError('Stream unavailable or geo-restricted');
            setStatus('broken');
            onError?.();
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari native HLS
      video.src = targetUrl;
      
      const onLoadedMetadata = () => {
        setIsLoading(false);
        video.play().catch(() => {});
        setStatus('working');
      };
      
      const onVideoError = () => {
        if (!proxyMode) {
          setUseProxy(true);
          return;
        }
        if (urlIndex < urls.length - 1) {
          setUseProxy(false);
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
      setError('HLS playback is not supported in this browser');
      setIsLoading(false);
    }
  };

  // Reset when channel changes
  useEffect(() => {
    setUrlIndex(0);
    setUseProxy(false);
  }, [channel.streamUrl]);

  // Re-init player when URL or Proxy mode changes
  useEffect(() => {
    const cleanupSafari = initPlayer(currentStreamUrl, useProxy);
    return () => {
      hlsRef.current?.destroy();
      if (typeof cleanupSafari === 'function') cleanupSafari();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStreamUrl, useProxy]);

  const handleRetry = () => {
    setUrlIndex(0);
    setUseProxy(false);
    initPlayer(channel.streamUrl, false);
  };

  const toggleProxy = () => {
    setUseProxy(!useProxy);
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
            <div className="w-14 h-14 border-[3px] border-amber-400/30 rounded-full" />
            <div className="absolute inset-0 w-14 h-14 border-[3px] border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="text-white text-sm font-bold">Connecting to {channel.name}...</p>
          <p className="text-gray-400 text-xs mt-1">
            {useProxy ? 'Attempting via CORS Proxy Server...' : 'Attempting Direct HLS Connection...'}
          </p>
        </div>
      )}

      {/* Error overlay */}
      {error && !isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 gap-4 z-10 p-6">
          <Radio className="w-12 h-12 text-red-500 animate-pulse" />
          <div className="text-center space-y-1">
            <p className="text-white font-bold text-lg">{channel.name}</p>
            <p className="text-gray-400 text-xs max-w-sm">
              This channel stream is currently offline, expired, or geo-blocked by the broadcasting host.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 mt-2">
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition-all text-xs shadow-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retry Direct Stream
            </button>
            <button
              onClick={toggleProxy}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-black rounded-lg font-bold transition-all text-xs shadow-lg"
            >
              {useProxy ? '⚡ Try Direct Feed' : '🌐 Try Proxy Bypass'}
            </button>
          </div>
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
          <PictureInPicture2 className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
