'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, Play, Plus, Check } from 'lucide-react';
import { TMDBMovie, TMDBTVShow, MediaItem } from '@/types/tmdb.types';
import { getImageUrl, getYear } from '@/lib/tmdb';
import { useWatchlistStore } from '@/store/watchlistStore';
import { Button, Card, Chip, Tooltip, toast } from '@heroui/react';

interface MovieCardProps {
  item: MediaItem;
  index?: number;
}

let cachedHistory: any[] | null = null;
let lastHistoryRead = 0;

function getWatchHistory(): any[] {
  const now = Date.now();
  if (cachedHistory && now - lastHistoryRead < 2000) {
    return cachedHistory;
  }
  try {
    const raw = typeof window !== 'undefined' ? (localStorage.getItem('stremiotv-watch-history') || localStorage.getItem('streamvault-watch-history')) : null;
    cachedHistory = raw ? JSON.parse(raw) : [];
    lastHistoryRead = now;
    return cachedHistory || [];
  } catch {
    return [];
  }
}

export default function MovieCard({ item, index = 0 }: MovieCardProps) {
  const isMovie    = 'title' in item;
  const title      = isMovie ? (item as TMDBMovie).title : (item as TMDBTVShow).name;
  const mediaType  = isMovie ? 'movie' : 'tv';
  const releaseDate = isMovie
    ? (item as TMDBMovie).release_date
    : (item as TMDBTVShow).first_air_date;

  const { addItem, removeItem, isInWatchlist } = useWatchlistStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const inList = mounted ? isInWatchlist(item.id, mediaType) : false;

  const [progressPercent, setProgressPercent] = useState<number>(0);

  useEffect(() => {
    const history = getWatchHistory();
    const found = history?.find((h: any) => h.id === item.id && h.type === mediaType);
    if (found?.progress?.percent) {
      setProgressPercent(found.progress.percent);
    }
  }, [item.id, mediaType]);

  const toggleWatchlist = () => {
    if (inList) {
      removeItem(item.id, mediaType);
      toast('Removed from My List', { variant: 'default' });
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
      toast.success('Added to My List');
    }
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
      <Card variant="transparent" className="p-0 rounded-xl overflow-hidden bg-[var(--sv-bg-card)] shadow-[var(--sv-shadow-card)]">

        {/* Poster */}
        <div className="relative aspect-[2/3] w-full overflow-hidden">
          <img
            src={getImageUrl(item.poster_path, 'w342')}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
          />

          {/* ── Top Badges ── */}
          <div className="absolute top-2 left-2 flex items-center gap-1.5 z-20">
            {/* Rating */}
            <Chip size="sm" variant="soft" color="warning" className="h-5 px-1.5 text-[10px] font-bold bg-black/60 backdrop-blur-md text-[var(--sv-gold)]">
              <Star className="w-2.5 h-2.5 fill-current inline-block mr-0.5" />
              {item.vote_average.toFixed(1)}
            </Chip>
            {/* Hindi badge */}
            {hasHindi && (
              <Chip size="sm" variant="soft" color="danger" className="h-5 px-1.5 text-[8px] font-black bg-[var(--sv-red)]/90 backdrop-blur-md text-white tracking-wider">
                HINDI
              </Chip>
            )}
          </div>

          {/* ── Watchlist / Watch Later Button (HeroUI) ── */}
          <Tooltip>
            <Button
              onPress={toggleWatchlist}
              isIconOnly
              size="sm"
              variant={inList ? 'primary' : 'ghost'}
              className={`absolute top-2 right-2 z-40 w-7 h-7 min-w-0 rounded-full backdrop-blur-md transition-all duration-250 ${
                inList
                  ? 'bg-[var(--sv-violet)] text-white shadow-[0_0_12px_rgba(139,92,246,0.5)] opacity-100'
                  : 'bg-black/50 text-white border border-white/20 opacity-0 group-hover:opacity-100 hover:bg-[var(--sv-red)] hover:text-white hover:border-[var(--sv-red)]'
              }`}
              aria-label={inList ? 'Remove from Watch Later' : 'Add to Watch Later'}
            >
              {inList ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
            </Button>
            <Tooltip.Content>{inList ? 'Remove from My List' : 'Watch Later'}</Tooltip.Content>
          </Tooltip>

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
      </Card>
    </div>
  );
}
