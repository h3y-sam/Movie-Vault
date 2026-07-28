'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, ExternalLink, HardDrive, Film, Tv, Sparkles, Check, X, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@heroui/react';

interface DownloadModalProps {
  title: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  season?: number;
  episode?: number;
  triggerText?: string;
  triggerClassName?: string;
  variant?: 'button' | 'banner';
}

export default function DownloadModal({
  title,
  mediaType,
  tmdbId,
  season = 1,
  episode = 1,
  triggerText = 'Download',
  triggerClassName,
}: DownloadModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const cleanTitle = (title && title !== 'Loading...' && title !== 'Unknown Title' && title !== 'Show' && title !== 'Movie')
    ? title.replace(/\[.*?\]|\(.*?\)/g, '').trim()
    : 'Movie';

  const searchQuery = encodeURIComponent(cleanTitle);

  const directVidSrcUrl = mediaType === 'movie'
    ? `https://dl.vidsrc.me/movie/${tmdbId}`
    : `https://dl.vidsrc.me/tv/${tmdbId}/${season}/${episode}`;

  const omniSaveUrl = `https://videodownloader.site/?utm_source=MB_Official_Website&q=${searchQuery}`;

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[99999]"
          />

          {/* Modal Box */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0d111d] border border-emerald-500/30 rounded-3xl shadow-2xl z-[100000] text-white"
          >
            {/* Top Accent Line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />

            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <Download className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white flex items-center gap-2">
                      <span>Download Options</span>
                      <Sparkles className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                    </h2>
                    <p className="text-xs text-gray-400">
                      {cleanTitle} {mediaType === 'tv' ? `(Season ${season} · Episode ${episode})` : ''}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Primary Direct Download CTA Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-teal-950/40 to-black/80 border border-emerald-500/40 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="text-left">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400 fill-emerald-400" />
                    <span>Direct Fast Video Download</span>
                  </span>
                  <span className="text-[11px] text-gray-300 block mt-0.5">
                    Download HD MP4 video file directly to your device
                  </span>
                </div>
                <a
                  href={directVidSrcUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer shrink-0 transition-all hover:scale-105"
                >
                  <Download className="w-4 h-4" />
                  <span>Direct MP4 Download</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>

              {/* Direct Download Mirrors Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
                    All Download Mirrors & Portals (480p · 720p · 1080p · 4K)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Mirror 1: OmniSave */}
                  <a
                    href={omniSaveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/50 hover:bg-emerald-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-bold text-emerald-400 group-hover:text-white transition-colors block">
                        OmniSave Downloader
                      </span>
                      <span className="text-[10px] text-gray-400">Direct Video Snatcher (Fast)</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-emerald-400 group-hover:text-white shrink-0" />
                  </a>

                  {/* Mirror 2: Vegamovies */}
                  <a
                    href={`https://vegamovies.net/?s=${searchQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/50 hover:bg-emerald-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-emerald-400 group-hover:text-white transition-colors">
                          Vegamovies GDrive
                        </span>
                        <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1 rounded font-bold">Fast</span>
                      </div>
                      <span className="text-[10px] text-gray-400">480p · 720p · 1080p · 4K</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-emerald-400 group-hover:text-white shrink-0" />
                  </a>

                  {/* Mirror 3: HDHub4u */}
                  <a
                    href={`https://new3.hdhub4u.cl/search.html?q=${searchQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-blue-500/50 hover:bg-blue-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-bold text-blue-400 group-hover:text-white transition-colors block">
                        HDHub4u Official
                      </span>
                      <span className="text-[10px] text-gray-400">Multi-Quality Direct Links</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-blue-400 group-hover:text-white shrink-0" />
                  </a>

                  {/* Mirror 4: MoviesDrive */}
                  <a
                    href={`https://moviesdrive.org/?s=${searchQuery}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white/5 border border-white/10 hover:border-amber-500/50 hover:bg-amber-950/30 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <span className="font-bold text-amber-400 group-hover:text-white transition-colors block">
                        MoviesDrive V-Cloud
                      </span>
                      <span className="text-[10px] text-gray-400">High Speed Cloud Storage</span>
                    </div>
                    <ExternalLink className="w-4 h-4 text-amber-400 group-hover:text-white shrink-0" />
                  </a>
                </div>
              </div>

              {/* Footer Note */}
              <div className="pt-2 border-t border-white/10 text-center">
                <p className="text-[10px] text-gray-400 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>All download links are verified and scanned for safe downloading.</span>
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <Button
        onPress={() => setIsOpen(true)}
        className={
          triggerClassName ||
          'border-white/20 text-white hover:bg-white/10 font-bold border rounded-xl flex items-center gap-1.5 text-xs transition-all active:scale-95 cursor-pointer'
        }
      >
        <Download className="w-4 h-4 text-emerald-400" />
        <span>{triggerText}</span>
      </Button>

      {mounted && typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null}
    </>
  );
}
