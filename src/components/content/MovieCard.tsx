'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Star, Play, Plus, Check } from 'lucide-react';
import { TMDBMovie, TMDBTVShow, MediaItem } from '@/types/tmdb.types';
import { getImageUrl } from '@/lib/tmdb';
import { getYear } from '@/lib/mockData';
import { useWatchlistStore } from '@/store/watchlistStore';

interface MovieCardProps {
  item: MediaItem;
  index?: number;
}

export default function MovieCard({ item, index = 0 }: MovieCardProps) {
  const isMovie    = 'title' in item;
  const title      = isMovie ? (item as TMDBMovie).title : (item as TMDBTVShow).name;
  const mediaType  = isMovie ? 'movie' : 'tv';
  const releaseDate = isMovie
    ? (item as TMDBMovie).release_date
    : (item as TMDBTVShow).first_air_date;

  const { addItem, removeItem, isInWatchlist } = useWatchlistStore();
  const inList = isInWatchlist(item.id, mediaType);

  const [toastMessage, setToastMessage]     = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState<number>(0);

  useEffect(() => {
    const check = () => {
      try {
        const raw = localStorage.getItem('streamvault-watch-history');
        if (!raw) return;
        const history = JSON.parse(raw);
        const found = history.find((h: { id: number; type: string; progress?: { percent?: number } }) => h.id === item.id && h.type === mediaType);
        setProgressPercent(found?.progress?.percent ?? 0);
      } catch {
        /* ignore */
      }
    };
    check();
    window.addEventListener('storage', check);
    return () => window.removeEventListener('storage', check);
  }, [item.id, mediaType]);

  const toggleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inList) {
      removeItem(item.id, mediaType);
      setToastMessage('Removed from My List');
    } else {
      addItem({
        tmdbId: item.id,
        mediaType,
        title,
        posterPath: item.poster_path,
        backdropPath: item.backdrop_path,
        voteAverage: item.vote_average,
        addedAt: new Date().toISOString(),
      });
      setToastMessage('Added to My List');
    }
    setTimeout(() => setToastMessage(null), 2500);
  };

  const isHindiAvailable = (m: MediaItem) => {
    if (m.original_language === 'hi') return true;
    if ('origin_country' in m && (m.origin_country as string[])?.includes('IN')) return true;
    const genres = m.genre_ids || [];
    return genres.some(id => [28, 12, 878, 16].includes(id)) && m.popularity > 25;
  };

  const hasHindi = isHindiAvailable(item);

  return (
    <div
      className="movie-card group relative flex-shrink-0 w-[140px] sm:w-[148px] md:w-[156px] lg:w-[172px] snap-start"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      {/* Full-card click target */}
      <Link
        href={`/watch/${mediaType}/${item.id}?play=true`}
        className="absolute inset-0 z-30 rounded-xl"
        aria-label={`Play ${title}`}
      />

      {/* ── Card Shell ── */}
      <div className="relative rounded-xl overflow-hidden bg-[var(--sv-bg-card)] shadow-[var(--sv-shadow-card)]">

        {/* Poster */}
        <div className="relative aspect-[2/3] w-full overflow-hidden">
          <img
            src={getImageUrl(item.poster_path, 'w342')}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            loading="lazy"
            onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
          />

          {/* ── Top Badges ── */}
          <div className="absolute top-2 left-2 flex items-center gap-1.5 z-20">
            {/* Rating */}
            <div className="flex items-center gap-0.5 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded-md text-[10px] font-bold text-[var(--sv-gold)]">
              <Star className="w-2.5 h-2.5 fill-current" />
              <span>{item.vote_average.toFixed(1)}</span>
            </div>
            {/* Hindi badge */}
            {hasHindi && (
              <div className="bg-[var(--sv-red)]/90 backdrop-blur-md text-white text-[8px] font-black px-1.5 py-0.5 rounded-md tracking-wider">
                HINDI
              </div>
            )}
          </div>

          {/* ── Watchlist Button ── */}
          <button
            onClick={toggleWatchlist}
            className={`absolute top-2 right-2 w-7 h-7 rounded-full border flex items-center justify-center backdrop-blur-md transition-all duration-250 z-40 cursor-pointer ${
              inList
                ? 'bg-[var(--sv-violet)] border-[var(--sv-violet)] text-white opacity-100 shadow-[0_0_12px_rgba(139,92,246,0.5)]'
                : 'bg-black/40 border-white/10 text-white hover:bg-white hover:text-black hover:border-white opacity-0 group-hover:opacity-100'
            }`}
            aria-label={inList ? 'Remove from watchlist' : 'Add to watchlist'}
          >
            {inList ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          </button>

          {/* ── Hover Play Overlay ── */}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 flex items-center justify-center">
            <div className="w-11 h-11 rounded-full bg-white flex items-center justify-center shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-300 ease-out">
              <Play className="w-4 h-4 text-black fill-black ml-0.5" />
            </div>
          </div>

          {/* ── Bottom Gradient + Title ── */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent z-[15] flex flex-col justify-end p-2.5 pointer-events-none">
            <h3 className="text-white text-[11px] font-bold line-clamp-1 leading-snug tracking-tight">
              {title}
            </h3>
            <p className="text-[var(--sv-text-muted)] text-[9px] font-medium mt-0.5">
              {getYear(releaseDate)}
            </p>
          </div>

          {/* ── Progress Bar ── */}
          {progressPercent > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15 z-20">
              <div
                className="h-full bg-[var(--sv-red)] rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Toast Notification ── */}
      {toastMessage && (
        <div className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-[200] animate-slide-in-right">
          <div className="flex items-center gap-2.5 bg-[var(--sv-bg-elevated)]/95 backdrop-blur-xl border border-[var(--sv-violet)]/25 text-white px-4 py-3 rounded-xl shadow-2xl text-xs font-bold">
            <span className="w-5 h-5 rounded-full bg-[var(--sv-violet)]/20 flex items-center justify-center">
              {inList
                ? <Check className="w-3 h-3 text-[var(--sv-violet)]" />
                : <Plus className="w-3 h-3 text-[var(--sv-violet)]" />
              }
            </span>
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
}
