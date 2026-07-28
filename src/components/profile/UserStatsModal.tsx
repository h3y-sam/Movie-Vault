'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Film, Tv, Clock, Crown, Play, Moon, X, Sparkles, Award, History, CheckCircle2 } from 'lucide-react';
import { Button, Card } from '@heroui/react';
import { useUserStatsStore, Badge } from '@/store/userStatsStore';

interface UserStatsModalProps {
  triggerText?: string;
  triggerClassName?: string;
}

const BADGE_ICONS: Record<string, any> = {
  Play,
  Film,
  Crown,
  Tv,
  Clock,
  Moon,
};

export default function UserStatsModal({ triggerText = 'Stats & Badges', triggerClassName }: UserStatsModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { totalWatchTimeMinutes, watchedCount, movieCount, tvCount, history, getBadges } = useUserStatsStore();
  const badges = getBadges();
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const hoursWatched = (totalWatchTimeMinutes / 60).toFixed(1);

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
            className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#0d111d] border border-amber-500/20 rounded-3xl shadow-2xl z-[100000] text-white"
          >
            {/* Top Gold Accent Line */}
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-600 to-yellow-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white flex items-center gap-2">
                      <span>Movie Buff Stats & Badges</span>
                      <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
                    </h2>
                    <p className="text-xs text-gray-400">Track your streaming progress and unlock achievement titles</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Top Stats Overview Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Stat 1 */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-950/40 via-black/50 to-black/80 border border-amber-500/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block">Watch Time</span>
                    <span className="text-lg font-black text-white">{hoursWatched} hrs</span>
                  </div>
                </div>

                {/* Stat 2 */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-950/40 via-black/50 to-black/80 border border-blue-500/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
                    <Film className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider block">Titles Streamed</span>
                    <span className="text-lg font-black text-white">{watchedCount} Titles</span>
                  </div>
                </div>

                {/* Stat 3 */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-black/50 to-black/80 border border-emerald-500/30 flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">Badges Unlocked</span>
                    <span className="text-lg font-black text-white">{unlockedCount} / {badges.length}</span>
                  </div>
                </div>
              </div>

              {/* Achievement Badges Section */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  <span>Achievement Badges</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {badges.map((b) => {
                    const IconComp = BADGE_ICONS[b.icon] || Trophy;

                    return (
                      <div
                        key={b.id}
                        className={`p-3.5 rounded-2xl border transition-all ${
                          b.unlocked
                            ? 'bg-gradient-to-r from-amber-950/30 via-yellow-950/20 to-black/80 border-amber-500/40 shadow-lg shadow-amber-950/30'
                            : 'bg-white/5 border-white/5 opacity-60'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              b.unlocked
                                ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-black shadow-md'
                                : 'bg-white/10 text-gray-400'
                            }`}
                          >
                            <IconComp className="w-4.5 h-4.5" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-white truncate">{b.title}</span>
                              {b.unlocked && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-gray-400 leading-snug mt-0.5">{b.description}</p>

                            {/* Progress bar */}
                            {!b.unlocked && (
                              <div className="mt-2.5">
                                <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                                  <span>Progress</span>
                                  <span>{b.progress}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                                    style={{ width: `${b.progress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Streaming History */}
              {history.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-white/10">
                  <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-400" />
                    <span>Recent Activity ({history.length})</span>
                  </h3>

                  <div className="max-h-40 overflow-y-auto space-y-2 pr-1">
                    {history.slice(0, 10).map((h, idx) => (
                      <div
                        key={`${h.id}_${idx}`}
                        className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          {h.mediaType === 'movie' ? (
                            <Film className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                          ) : (
                            <Tv className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                          <span className="font-semibold text-gray-200 truncate">{h.title}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 shrink-0">
                          {new Date(h.watchedAt).toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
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
          'bg-gradient-to-r from-amber-600 via-yellow-600 to-amber-700 hover:from-amber-500 hover:to-yellow-500 text-white font-bold px-3 py-1.5 rounded-xl shadow-md border border-amber-400/30 flex items-center gap-1.5 text-xs transition-all active:scale-95 cursor-pointer'
        }
      >
        <Trophy className="w-3.5 h-3.5 text-yellow-300" />
        <span>{triggerText}</span>
        {mounted && unlockedCount > 0 && (
          <span className="bg-amber-400 text-black font-black text-[10px] px-1.5 py-0.2 rounded-full">
            {unlockedCount}
          </span>
        )}
      </Button>

      {mounted && typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null}
    </>
  );
}
