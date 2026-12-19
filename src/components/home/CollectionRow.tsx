'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { MediaItem } from '@/types/tmdb.types';
import { filterMediaForMode } from '@/lib/ageRating';
import { Button } from '@heroui/react';
import { useSettingsStore } from '@/store/settingsStore';
import MovieCard from '../content/MovieCard';

interface CollectionRowProps {
  title: string;
  items: MediaItem[];
  seeAllHref?: string;
  accent: 'red' | 'purple' | 'gold' | 'cyan';
}

const ACCENT_STYLES: Record<string, { dot: string; text: string; seeAll: string }> = {
  red:    { dot: 'bg-red-600', text: 'text-white', seeAll: 'text-neutral-400 hover:text-white' },
  purple: { dot: 'bg-violet-400', text: 'text-white', seeAll: 'text-neutral-400 hover:text-white' },
  gold:   { dot: 'bg-amber-400', text: 'text-white', seeAll: 'text-neutral-400 hover:text-white' },
  cyan:   { dot: 'bg-cyan-400', text: 'text-white', seeAll: 'text-neutral-400 hover:text-white' },
};

export default function CollectionRow({ title, items, seeAllHref, accent = 'purple' }: CollectionRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow]   = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);
  const { kidsMode } = useSettingsStore();

  const familySafeItems = filterMediaForMode(items, kidsMode);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setShowLeftArrow(scrollLeft > 20);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 20);
  };

  if (!familySafeItems.length) return null;

  const cleanTitle = title.replace(/^[^a-zA-Z0-9]+/, '').trim();
  const styles     = ACCENT_STYLES[accent];

  return (
    <section className="collection-row mb-12 md:mb-16">
      {/* ── Section Header ── */}
      <div className="flex items-center justify-between px-6 md:px-10 lg:px-16 pt-6 pb-3">
        <div className="flex items-center gap-2.5">
          {/* Accent indicator */}
          <span className={`w-1 h-5 rounded-full ${styles.dot} shadow-[0_0_8px_currentColor] opacity-90`} aria-hidden="true" />
          <h2 className="text-base md:text-lg font-black text-[var(--sv-text-primary)] tracking-tight uppercase">
            {cleanTitle}
          </h2>
        </div>

        {seeAllHref && (
          <Link
            href={seeAllHref}
            className={`group flex items-center gap-1 text-xs font-medium transition-colors duration-200 ${styles.seeAll}`}
          >
            View Collection
            <ArrowRight className="w-3 h-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      {/* ── Scrollable Row ── */}
      <div className="relative group/row">
        {/* Left fade + arrow */}
        <div
          className={`absolute left-0 top-0 bottom-0 z-20 w-16 flex items-center justify-start pl-3 pointer-events-none transition-opacity duration-200 ${
            showLeftArrow ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ background: 'linear-gradient(to right, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            onPress={() => scroll('left')}
            isIconOnly
            variant="ghost"
            size="sm"
            className="pointer-events-auto row-arrow w-9 h-9 rounded-full bg-[var(--sv-bg-elevated)]/80 backdrop-blur-sm border border-white/[0.08] text-white hover:bg-[var(--sv-bg-elevated)] hover:border-white/15 shadow-lg"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </Button>
        </div>

        {/* Cards */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-3 md:gap-4 overflow-x-auto hide-scrollbar px-6 md:px-10 lg:px-16 snap-x snap-mandatory"
          style={{ paddingTop: '0.5rem', paddingBottom: '1rem' }}
        >
          {familySafeItems.map((item, index) => (
            <MovieCard key={`${item.id}-${index}`} item={item} index={index} />
          ))}
        </div>

        {/* Right fade + arrow */}
        <div
          className={`absolute right-0 top-0 bottom-0 z-20 w-16 flex items-center justify-end pr-3 pointer-events-none transition-opacity duration-200 ${
            showRightArrow ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ background: 'linear-gradient(to left, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            onPress={() => scroll('right')}
            isIconOnly
            variant="ghost"
            size="sm"
            className="pointer-events-auto row-arrow w-9 h-9 rounded-full bg-[var(--sv-bg-elevated)]/80 backdrop-blur-sm border border-white/[0.08] text-white hover:bg-[var(--sv-bg-elevated)] hover:border-white/15 shadow-lg"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4.5 h-4.5" />
          </Button>
        </div>
      </div>
    </section>
  );
}