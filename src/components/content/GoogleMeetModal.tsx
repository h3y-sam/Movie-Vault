'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Video, ExternalLink, Copy, Check, Volume2, Sparkles, X } from 'lucide-react';
import { Button } from '@heroui/react';

interface GoogleMeetModalProps {
  title?: string;
  mediaType?: 'movie' | 'tv';
  triggerText?: string;
  triggerClassName?: string;
}

export default function GoogleMeetModal({
  title,
  mediaType = 'movie',
  triggerText = 'Watch Together (Google Meet)',
  triggerClassName,
}: GoogleMeetModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyPageUrl = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleOpenGoogleMeet = () => {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
  };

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
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#0d111d] border border-white/15 rounded-3xl shadow-2xl z-[100000] text-white"
          >
            {/* Top Accent Line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-emerald-500 to-indigo-500" />

            <div className="p-6 space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                    <Video className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white flex items-center gap-2">
                      <span>Watch Together via Google Meet</span>
                    </h2>
                    <p className="text-xs text-gray-400">
                      {title ? `Streaming: ${title}` : 'Stream in real time with crystal clear audio & video call'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Primary Call to Action */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-950/60 via-indigo-950/40 to-emerald-950/60 border border-blue-500/30 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-left">
                  <span className="text-xs font-bold text-blue-300 block">Instant Call Setup</span>
                  <span className="text-[11px] text-gray-300">Opens a free, instant Google Meet room in a new tab</span>
                </div>
                <a
                  href="https://meet.google.com/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 cursor-pointer shrink-0 transition-all hover:scale-105 active:scale-95"
                >
                  <Video className="w-4 h-4" />
                  <span>Start Google Meet</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>
              </div>

              {/* 3 Step Instruction Guide */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
                  How to Watch Together (3 Quick Steps)
                </span>

                <div className="space-y-2.5 text-xs">
                  {/* Step 1 */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-blue-500/20 border border-blue-500/40 text-blue-400 font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div>
                      <span className="font-bold text-white block mb-0.5">Start Instant Google Meet</span>
                      <p className="text-gray-400 text-[11px]">
                        Click the green <strong>"Start Google Meet"</strong> button above. A new meeting tab will open instantly.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="p-3 rounded-xl bg-white/5 border border-white/5 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div>
                      <span className="font-bold text-white block mb-0.5">Invite Your Friends</span>
                      <p className="text-gray-400 text-[11px]">
                        Copy your meeting link inside Google Meet and send it to your friends. Also send them this movie page link so they can open StreamVault!
                      </p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <div>
                      <span className="font-bold text-emerald-300 block mb-0.5 flex items-center gap-1.5">
                        <span>Share Tab with Audio</span>
                        <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                      </span>
                      <p className="text-gray-300 text-[11px]">
                        Inside Google Meet, click <strong>"Share Screen"</strong> → select <strong>"Chrome Tab"</strong> → choose <strong>this StreamVault tab</strong> → ensure <strong className="text-emerald-400">"Share tab audio"</strong> is checked. Everyone will watch in 1080p HD with sound!
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Share Page Link Quick Copy */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-gray-400 truncate">Movie Page URL:</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={handleCopyPageUrl}
                  className="px-3 py-1.5 text-xs font-bold bg-white/5 hover:bg-white/10 text-gray-200 rounded-xl flex items-center gap-1.5 shrink-0"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Movie Link</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      {/* Trigger Button */}
      <Button
        onPress={() => setIsOpen(true)}
        className={
          triggerClassName ||
          'bg-gradient-to-r from-blue-600 via-indigo-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold px-4 py-2 rounded-xl shadow-lg shadow-indigo-500/25 border border-white/20 flex items-center gap-2 text-xs transition-all active:scale-95 cursor-pointer'
        }
      >
        <Video className="w-4 h-4 text-emerald-300" />
        <span>{triggerText}</span>
        <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
      </Button>

      {/* Render Modal via Portal into document.body */}
      {mounted && typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null}
    </>
  );
}
