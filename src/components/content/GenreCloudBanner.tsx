'use client';

import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import Link from 'next/link';

const GENRE_ROWS = [
  [
    { name: 'ANIMATION', highlight: 'green' },
    { name: 'FANTASY' },
    { name: 'MYSTERY' },
    { name: 'FAMILY', highlight: 'gold' },
    { name: 'DOCUMENTARY' },
    { name: 'THRILLER' },
    { name: 'ROMANCE', highlight: 'rose' },
    { name: 'ADVENTURE' },
  ],
  [
    { name: 'HORROR' },
    { name: 'SCI-FI', highlight: 'gold' },
    { name: 'CRIME' },
    { name: 'ACTION', highlight: 'green' },
    { name: 'COMEDY' },
    { name: 'DRAMA', highlight: 'purple' },
    { name: 'ANIME', highlight: 'cyan' },
    { name: 'BOLLYWOOD', highlight: 'rose' },
  ],
  [
    { name: 'WAR' },
    { name: 'WESTERN' },
    { name: 'HISTORY', highlight: 'green' },
    { name: 'SPORT' },
    { name: 'MUSIC', highlight: 'gold' },
    { name: 'REALITY-TV' },
    { name: 'SUPERHERO', highlight: 'purple' },
    { name: 'K-DRAMA', highlight: 'cyan' },
  ],
];

export default function GenreCloudBanner() {
  const getHighlightClass = (type?: string) => {
    switch (type) {
      case 'green':
        return 'dark:text-emerald-400 text-emerald-600 font-black dark:drop-shadow-[0_0_14px_rgba(52,211,153,0.8)] drop-shadow-[0_2px_6px_rgba(16,185,129,0.3)] scale-105';
      case 'gold':
        return 'dark:text-amber-400 text-amber-600 font-black dark:drop-shadow-[0_0_14px_rgba(251,191,36,0.8)] drop-shadow-[0_2px_6px_rgba(217,119,6,0.3)] scale-105';
      case 'rose':
        return 'dark:text-rose-400 text-rose-600 font-black dark:drop-shadow-[0_0_14px_rgba(244,63,94,0.8)] drop-shadow-[0_2px_6px_rgba(225,29,72,0.3)] scale-105';
      case 'cyan':
        return 'dark:text-cyan-400 text-cyan-700 font-black dark:drop-shadow-[0_0_14px_rgba(34,211,238,0.8)] drop-shadow-[0_2px_6px_rgba(14,165,233,0.3)] scale-105';
      case 'purple':
        return 'dark:text-violet-400 text-violet-700 font-black dark:drop-shadow-[0_0_14px_rgba(167,139,250,0.8)] drop-shadow-[0_2px_6px_rgba(124,58,237,0.3)] scale-105';
      default:
        return 'dark:text-white/35 text-emerald-950/40 dark:hover:text-white hover:text-emerald-900 font-bold transition-colors';
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 my-16">
      <div className="relative rounded-3xl border dark:border-emerald-500/25 border-emerald-500/30 dark:bg-[#080c14]/95 bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/95 backdrop-blur-2xl p-6 sm:p-10 overflow-hidden shadow-2xl dark:shadow-[0_0_50px_rgba(4,7,10,0.9)] group">
        {/* Subtle Ambient Radial Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 dark:bg-emerald-500/10 bg-emerald-400/20 blur-[100px] pointer-events-none rounded-full" />

        {/* Top Badge */}
        <div className="flex items-center justify-between mb-8 relative z-10">
          <div className="flex items-center gap-2 text-xs font-black dark:text-rose-400 text-rose-600 uppercase tracking-widest">
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 animate-pulse" />
            <span>WE LOVE THIS</span>
          </div>

          <span className="text-[11px] font-bold dark:text-emerald-400 text-emerald-700 dark:bg-emerald-500/10 bg-emerald-100/90 px-3 py-1 rounded-full border dark:border-emerald-500/20 border-emerald-500/30 flex items-center gap-1.5 shadow-sm">
            <Sparkles className="w-3 h-3 dark:text-emerald-400 text-emerald-600" />
            <span>Explore 50+ Genres</span>
          </span>
        </div>

        {/* Infinite Scrolling Genre Cloud Matrix */}
        <div className="space-y-6 relative z-10 overflow-hidden py-2">
          {/* Edge Blur Vignettes matching card background */}
          <div className="absolute top-0 bottom-0 left-0 w-16 sm:w-28 bg-gradient-to-r dark:from-[#080c14] from-[#f4fbf7] via-[#f4fbf7]/80 dark:via-[#080c14]/80 to-transparent z-20 pointer-events-none" />
          <div className="absolute top-0 bottom-0 right-0 w-16 sm:w-28 bg-gradient-to-l dark:from-[#080c14] from-[#f4fbf7] via-[#f4fbf7]/80 dark:via-[#080c14]/80 to-transparent z-20 pointer-events-none" />

          {GENRE_ROWS.map((row, rowIndex) => (
            <motion.div
              key={rowIndex}
              animate={{
                x: rowIndex % 2 === 0 ? ['0%', '-50%'] : ['-50%', '0%'],
              }}
              transition={{
                duration: 25 + rowIndex * 5,
                repeat: Infinity,
                ease: 'linear',
              }}
              className="flex items-center gap-8 sm:gap-12 whitespace-nowrap"
            >
              {[...row, ...row, ...row, ...row].map((genre, idx) => (
                <Link
                  key={`${genre.name}_${idx}`}
                  href={`/browse?genre=${encodeURIComponent(genre.name)}`}
                  className={`text-lg sm:text-2xl md:text-3xl tracking-widest transition-all duration-300 hover:scale-110 flex items-center gap-8 sm:gap-12 ${getHighlightClass(
                    genre.highlight
                  )}`}
                >
                  <span>{genre.name}</span>
                  <span className="dark:text-emerald-900/40 text-emerald-400/60 text-sm select-none">•</span>
                </Link>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
