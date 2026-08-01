'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, SkipForward } from 'lucide-react';

export default function LogoRevealSplash() {
  const [isVisible, setIsVisible] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // Check session or intro parameter
    const urlParams = new URLSearchParams(window.location.search);
    const hasSeen = sessionStorage.getItem('hasSeenLandingIntro_v3');

    let safetyTimer: NodeJS.Timeout;

    if (urlParams.get('intro') === 'true' || !hasSeen) {
      setIsVisible(true);
      document.body.style.overflow = 'hidden';

      // Fallback safety timeout (3.5s) in case video autoplay is blocked on mobile
      safetyTimer = setTimeout(() => {
        handleFinish();
      }, 3500);
    }

    return () => {
      document.body.style.overflow = '';
      if (safetyTimer) clearTimeout(safetyTimer);
    };
  }, []);

  const handleFinish = () => {
    sessionStorage.setItem('hasSeenLandingIntro_v3', 'true');
    document.body.style.overflow = '';
    setIsVisible(false);
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.body.style.overflow = '';
      }}
    >
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.8, ease: 'easeInOut' } }}
          className="fixed inset-0 z-[9999999] bg-black flex items-center justify-center overflow-hidden"
        >
          {/* Refined & Scaled Video Reveal Animation with Soft Edge Masking */}
          <div className="relative w-full h-full flex items-center justify-center bg-black p-6 sm:p-12">
            <video
              ref={videoRef}
              src="/logo/Stremio_logo_reveal_animation_1080p_202607282225.mp4"
              autoPlay
              playsInline
              muted={isMuted}
              onEnded={handleFinish}
              onError={handleFinish}
              className="w-full max-w-lg md:max-w-xl lg:max-w-2xl max-h-[40vh] md:max-h-[50vh] object-contain bg-black border-none outline-none shadow-none mx-auto"
              style={{
                maskImage: 'radial-gradient(ellipse 85% 80% at center, black 65%, transparent 98%)',
                WebkitMaskImage: 'radial-gradient(ellipse 85% 80% at center, black 65%, transparent 98%)',
              }}
            />

            {/* Edge Feathering Vignettes for Seamless Blending */}
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black via-transparent to-black" />
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-black via-transparent to-black" />
          </div>

          {/* Controls: Mute Toggle & Skip Intro */}
          <div className="absolute bottom-8 right-8 z-[10000000] flex items-center gap-3">
            <button
              onClick={toggleMute}
              className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/15 transition-all cursor-pointer shadow-lg hover:scale-105"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
            </button>

            <button
              onClick={handleFinish}
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider backdrop-blur-md border border-white/20 transition-all flex items-center gap-2 shadow-2xl hover:scale-105 cursor-pointer"
            >
              <span>Skip Intro</span>
              <SkipForward className="w-4 h-4 text-white" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
