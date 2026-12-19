'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@heroui/react';
import { MovieBoxItem } from '@/lib/movieboxClient';
import MovieBoxCard from '../content/MovieBoxCard';

interface MovieBoxCollectionRowProps {
  title: string;
  items: MovieBoxItem[];
  seeAllHref?: string;
  accent?: 'red' | 'purple' | 'gold' | 'cyan';
  ranked?: boolean;
}

const ACCENT_STYLES: Record<string, { dot: string; seeAll: string }> = {
  red:    { dot: 'bg-red-600', seeAll: 'text-neutral-400 hover:text-white' },
  purple: { dot: 'bg-violet-400', seeAll: 'text-neutral-400 hover:text-white' },
  gold:   { dot: 'bg-amber-400', seeAll: 'text-neutral-400 hover:text-white' },
  cyan:   { dot: 'bg-cyan-400', seeAll: 'text-neutral-400 hover:text-white' },
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'collection';
}

export default function MovieBoxCollectionRow({
  title,
  items,
  seeAllHref,
  accent = 'purple',
  ranked = false,
}: MovieBoxCollectionRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = useState(false);
  const [showRightArrow, setShowRightArrow] = useState(true);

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

  if (!items.length) return null;

  const cleanTitle = title.trim();
  const styles = ACCENT_STYLES[accent];
  const sectionId = `collection-${slugify(cleanTitle)}`;

  return (
    <section id={sectionId} className="collection-row mb-12 scroll-mt-28 md:mb-16">
      <div className="flex items-center justify-between px-6 pt-6 pb-3 md:px-10 lg:px-16">
        <div className="flex items-center gap-2.5">
          <span className={`h-5 w-1 rounded-full opacity-90 shadow-[0_0_8px_currentColor] ${styles.dot}`} aria-hidden="true" />
          <h2 className="text-base font-black uppercase tracking-tight text-[var(--sv-text-primary)] md:text-lg">
            {cleanTitle}
          </h2>
        </div>

        {seeAllHref && (
          <Link
            href={seeAllHref}
            className={`group flex items-center gap-1 text-xs font-medium transition-colors duration-200 ${styles.seeAll}`}
          >
            View Collection
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>

      <div className="group/row relative">
        <div
          className={`pointer-events-none absolute left-0 top-0 bottom-0 z-20 flex w-16 items-center justify-start pl-3 transition-opacity duration-200 ${showLeftArrow ? 'opacity-100' : 'opacity-0'}`}
          style={{ background: 'linear-gradient(to right, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            onPress={() => scroll('left')}
            isIconOnly
            variant="ghost"
            size="sm"
            className="row-arrow pointer-events-auto h-9 w-9 min-w-0 rounded-full border border-white/[0.08] bg-[var(--sv-bg-elevated)]/80 text-white shadow-lg backdrop-blur-sm hover:border-white/15 hover:bg-[var(--sv-bg-elevated)]"
            aria-label={`Scroll ${cleanTitle} left`}
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </Button>
        </div>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 md:gap-4 md:px-10 lg:px-16"
          style={{ paddingTop: '0.5rem', paddingBottom: '1rem' }}
        >
          {items.map((item, index) => (
            ranked ? (
              <div key={`${item.subjectId || item.id}-${index}`} className="group/card relative flex flex-shrink-0 snap-start items-end">
                <span className="z-0 -mr-4 pb-2 text-6xl font-black leading-none tracking-tighter text-white/20 transition-colors duration-300 group-hover/card:text-white/40 md:-mr-6 md:text-8xl">
                  {index + 1}
                </span>
                <MovieBoxCard item={item} index={index} />
              </div>
            ) : (
              <MovieBoxCard key={`${item.subjectId || item.id}-${index}`} item={item} index={index} />
            )
          ))}
        </div>

        <div
          className={`pointer-events-none absolute right-0 top-0 bottom-0 z-20 flex w-16 items-center justify-end pr-3 transition-opacity duration-200 ${showRightArrow ? 'opacity-100' : 'opacity-0'}`}
          style={{ background: 'linear-gradient(to left, var(--sv-bg-primary) 0%, transparent 100%)' }}
        >
          <Button
            onPress={() => scroll('right')}
            isIconOnly
            variant="ghost"
            size="sm"
            className="row-arrow pointer-events-auto h-9 w-9 min-w-0 rounded-full border border-white/[0.08] bg-[var(--sv-bg-elevated)]/80 text-white shadow-lg backdrop-blur-sm hover:border-white/15 hover:bg-[var(--sv-bg-elevated)]"
            aria-label={`Scroll ${cleanTitle} right`}
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </Button>
        </div>
      </div>
    </section>
  );
}
