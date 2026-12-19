'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { tmdb } from '@/lib/tmdb';

interface GenreTag {
  id: number;
  name: string;
  movies: boolean;
  tv: boolean;
  highlight?: string;
}

const HIGHLIGHTS = ['green', 'gold', 'rose', 'cyan', 'purple'] as const;

function chunk<T>(items: T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size));
  return rows;
}

export default function GenreCloudBanner() {
  const [genres, setGenres] = useState<GenreTag[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([tmdb.getGenres('movie'), tmdb.getGenres('tv')])
      .then(([movieRes, tvRes]) => {
        if (!active) return;
        const byName = new Map<string, GenreTag>();
        for (const genre of movieRes?.genres || []) {
          byName.set(genre.name.toLowerCase(), {
            ...genre,
            movies: true,
            tv: false,
          });
        }
        for (const genre of tvRes?.genres || []) {
          const key = genre.name.toLowerCase();
          const existing = byName.get(key);
          if (existing) {
            existing.tv = true;
          } else {
            byName.set(key, { ...genre, movies: false, tv: true });
          }
        }
        const merged = Array.from(byName.values()).map((genre, index) => ({
          ...genre,
          highlight: index % 3 === 0 ? HIGHLIGHTS[index % HIGHLIGHTS.length] : undefined,
        }));
        setGenres(merged);
      })
      .catch(() => {
        if (active) setGenres([]);
      });
    return () => { active = false; };
  }, []);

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

  const rows = chunk(genres, 8);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 my-16">
      <div className="group relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-[#06090e]/95 p-6 shadow-2xl shadow-black/90 backdrop-blur-2xl sm:p-10">
        {/* Ambient Radial Glow */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[100px]" />

        {/* Top Badges */}
        <div className="relative z-10 mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-400">
            <Heart className="h-3.5 w-3.5 animate-pulse fill-rose-500 text-rose-500" />
            <span>WE LOVE THIS</span>
          </div>

          <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-400 shadow-sm">
            <Sparkles className="h-3 w-3" />
            <span>{genres.length ? `${genres.length} Genres` : 'Genres'}</span>
          </span>
        </div>

        {genres.length ? (
          <div className="relative z-10 space-y-6 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_12%,black_88%,transparent_100%)]">
            {rows.map((row, rowIndex) => (
              <motion.div
                key={rowIndex}
                animate={{ x: rowIndex % 2 === 0 ? ['0%', '-50%'] : ['-50%', '0%'] }}
                transition={{
                  duration: 25 + rowIndex * 5,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="flex items-center gap-8 whitespace-nowrap sm:gap-12"
              >
                {[...row, ...row, ...row, ...row].map((genre, idx) => {
                  const href = genre.movies ? `/movies?genre=${genre.id}` : `/series?genre=${genre.id}`;
                  return (
                    <Link
                      key={`${genre.id}-${genre.name}-${idx}`}
                      href={href}
                      className={`flex items-center gap-8 text-lg tracking-widest transition-all duration-300 hover:scale-110 sm:gap-12 sm:text-2xl md:text-3xl ${getHighlightClass(genre.highlight)}`}
                    >
                      <span>{genre.name.toUpperCase()}</span>
                      <span className="select-none text-sm text-emerald-900/40">•</span>
                    </Link>
                  );
                })}
              </motion.div>
            ))}
          </div>
        ) : (
          <p className="relative z-10 py-8 text-center text-sm font-semibold text-white/50">
            Loading genres…
          </p>
        )}
      </div>
    </div>
  );
}
