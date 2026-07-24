'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { MediaItem, TMDBMovie, TMDBTVShow } from '@/types/tmdb.types';
import { getImageUrl } from '@/lib/tmdb';
import { useSettingsStore } from '@/store/settingsStore';
import { Button, Card } from '@heroui/react';

interface TopTenRowProps {
  title: string;
  items: MediaItem[];
}

// Rank-specific styling
const RANK_STYLES: Record<number, { number: string; glow: string }> = {
  0: { number: 'text-[var(--sv-red)]',   glow: '0 0 20px rgba(225,29,72,0.4)'   },
  1: { number: 'text-[var(--sv-gold)]',  glow: '0 0 20px rgba(245,158,11,0.4)'  },
  2: { number: 'text-[var(--sv-violet)]',glow: '0 0 20px rgba(139,92,246,0.4)'  },
};

export default function TopTenRow({ title, items }: TopTenRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { kidsMode } = useSettingsStore();

  const familySafeItems = kidsMode
    ? items.filter((item) => item.genre_ids?.some((id) => id === 16 || id === 10751 || id === 10762))
    : items;

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollRef.current.clientWidth * 0.75 : scrollRef.current.clientWidth * 0.75,
      behavior: 'smooth',
    });
  };

  if (!familySafeItems.length) return null;

  const cleanTitle = title.replace(/^[^a-zA-Z0-9]+/, '').trim();

  return (
    <section className="content-row-container mb-12 md:mb-16" id="top-ten-row">
      {/* ── Header ── */}
      <div className="flex items-center gap-2.5 px-6 md:px-10 lg:px-16 pt-6 pb-3">
        <div className="w-8 h-8 rounded-xl bg-[var(--sv-red)]/10 flex items-center justify-center">
          <Trophy className="w-4 h-4 text-[var(--sv-red)]" />
        </div>
        <h2 className="text-sm md:text-base font-extrabold text-[var(--sv-text-primary)] tracking-wide uppercase">
          {cleanTitle}
        </h2>
      </div>

      {/* ── Scrollable ── */}
      <div className="relative group/row">
        {/* Left fade + arrow */}
        <div
          className="absolute left-0 top-0 bottom-0 z-20 w-16 flex items-center justify-start pl-3 pointer-events-none"
          style={{ background: 'linear-gradient(to right, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => scroll('left')}
            className="pointer-events-auto row-arrow w-9 h-9 min-w-0 rounded-full bg-[var(--sv-bg-elevated)]/80 backdrop-blur-sm border border-white/[0.08] text-white hover:bg-[var(--sv-bg-elevated)] shadow-lg"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </Button>
        </div>

        {/* Cards */}
        <div
          ref={scrollRef}
          className="flex gap-2 md:gap-3 overflow-x-auto hide-scrollbar px-6 md:px-10 lg:px-16 snap-x"
          style={{ paddingTop: '1rem', paddingBottom: '1.25rem' }}
        >
          {familySafeItems.slice(0, 10).map((item, index) => {
            const isMovieItem  = 'title' in item;
            const mediaType    = isMovieItem ? 'movie' : 'tv';
            const itemTitle    = isMovieItem ? (item as TMDBMovie).title : (item as TMDBTVShow).name;
            const rankStyle    = RANK_STYLES[index] ?? { number: 'text-[var(--sv-text-dim)]', glow: 'none' };

            return (
              <Link
                key={`${item.id}-${index}`}
                href={`/detail/${mediaType}/${item.id}`}
                id={`top10-item-${index + 1}`}
                className="flex-shrink-0 flex items-end group/card snap-start"
              >
                {/* Large rank number */}
                <span
                  className={`top-ten-number select-none relative -mr-4 md:-mr-6 z-0 ${rankStyle.number} transition-all duration-300`}
                  style={{
                    WebkitTextStroke: index < 3 ? undefined : undefined,
                    filter: `drop-shadow(${rankStyle.glow})`,
                  }}
                >
                  {index + 1}
                </span>

                {/* Poster card */}
                <Card variant="transparent" className="p-0 relative w-[95px] md:w-[120px] aspect-[2/3] rounded-xl overflow-hidden z-10 group-hover/card:scale-105 transition-transform duration-300 shadow-[var(--sv-shadow-card)]">
                  <img
                    src={getImageUrl(item.poster_path, 'w342')}
                    alt={itemTitle}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = '/no-image.svg'; }}
                  />
                  {/* Inner border ring */}
                  <div className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/[0.08] group-hover/card:ring-[var(--sv-red)]/30 transition-all duration-300" />
                  {/* Bottom gradient */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Right fade + arrow */}
        <div
          className="absolute right-0 top-0 bottom-0 z-20 w-16 flex items-center justify-end pr-3 pointer-events-none"
          style={{ background: 'linear-gradient(to left, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => scroll('right')}
            className="pointer-events-auto row-arrow w-9 h-9 min-w-0 rounded-full bg-[var(--sv-bg-elevated)]/80 backdrop-blur-sm border border-white/[0.08] text-white hover:bg-[var(--sv-bg-elevated)] shadow-lg"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4.5 h-4.5" />
          </Button>
        </div>
      </div>
    </section>
  );
}
