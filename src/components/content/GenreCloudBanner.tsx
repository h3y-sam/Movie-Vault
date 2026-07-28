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
        return 'text-emerald-400 font-black drop-shadow-[0_0_14px_rgba(52,211,153,0.8)] scale-105';
      case 'gold':
        return 'text-amber-400 font-black drop-shadow-[0_0_14px_rgba(251,191,36,0.8)] scale-105';
      case 'rose':
        return 'text-rose-400 font-black drop-shadow-[0_0_14px_rgba(244,63,94,0.8)] scale-105';
      case 'cyan':
        return 'text-cyan-400 font-black drop-shadow-[0_0_14px_rgba(34,211,238,0.8)] scale-105';
      case 'purple':
        return 'text-violet-400 font-black drop-shadow-[0_0_14px_rgba(167,139,250,0.8)] scale-105';
      default:
        return 'text-white/30 hover:text-white font-bold transition-colors';
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 my-16">
      <div className="relative rounded-3xl border border-emerald-500/25 bg-[#06090e]/95 backdrop-blur-2xl p-6 sm:p-10 overflow-hidden shadow-2xl shadow-black/90 group">
        {/* Ambient Radial Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 blur-[100px] pointer-events-none rounded-full" />

        {/* Top Badges */}
        <div className="flex items-center justify-between mb-8 relative z-10">
          <div className="flex items-center gap-2 text-xs font-black text-rose-400 uppercase tracking-widest">
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 animate-pulse" />
            <span>WE LOVE THIS</span>
          </div>

          <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 flex items-center gap-1.5 shadow-sm">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>Explore 50+ Genres</span>
          </span>
        </div>

        {/* Infinite Scrolling Genre Cloud Matrix with Alpha Mask */}
        <div className="space-y-6 relative z-10 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]">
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
                  <span className="text-emerald-900/40 text-sm select-none">•</span>
                </Link>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
