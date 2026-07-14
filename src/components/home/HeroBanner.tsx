'use client';

import { useState, useEffect, useCallback } from 'react';
import { Play, Info, Star, Volume2, VolumeX } from 'lucide-react';
import { MediaItem } from '@/types/tmdb.types';
import { getBackdropUrl } from '@/lib/tmdb';
import { GENRE_MAP, TV_GENRE_MAP } from '@/lib/constants';
import Link from 'next/link';

interface HeroBannerProps {
  items?: MediaItem[];
}

export default function HeroBanner({ items = [] }: HeroBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fadeState, setFadeState] = useState<'in' | 'out'>('in');
  const [isPaused, setIsPaused] = useState(false);

  const goToIndex = useCallback((idx: number) => {
    setFadeState('out');
    setTimeout(() => {
      setCurrentIndex(idx);
      setFadeState('in');
    }, 450);
  }, []);

  // Auto-rotate
  useEffect(() => {
    if (items.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      goToIndex((currentIndex + 1) % items.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [items.length, currentIndex, isPaused, goToIndex]);

  const currentItem = items[currentIndex];

  const getMediaInfo = (item: MediaItem) => {
    if (!item) return { title: 'Discover Your Next Story', year: '', type: 'movie', genres: [] as string[] };
    const title = 'title' in item ? item.title : item.name;
    const date  = 'release_date' in item ? item.release_date : item.first_air_date;
    const year  = date ? new Date(date).getFullYear().toString() : '';
    const type  = 'title' in item ? 'movie' : 'tv';
    const map   = type === 'movie' ? GENRE_MAP : TV_GENRE_MAP;
    const genres = (item.genre_ids || []).slice(0, 3).map(id => map[id] || 'Action');
    return { title, year, type, genres };
  };

  const { title, year, type, genres } = currentItem
    ? getMediaInfo(currentItem)
    : { title: 'Discover Your Next Story', year: '', type: 'movie', genres: [] };

  const transitionCls = `transition-all duration-500 ease-in-out ${
    fadeState === 'in' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
  }`;

  return (
    <section
      className="relative w-full min-h-[calc(100vh-var(--sv-navbar-height))] mt-[var(--sv-navbar-height)] flex flex-col justify-end overflow-hidden"
      style={{ background: 'var(--sv-bg-primary)' }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      id="hero-banner"
    >
      {/* ── Backdrop Image ── */}
      {currentItem && (
        <div className="absolute inset-0 z-0">
          <div
            className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700 ease-in-out ${
              fadeState === 'in' ? 'opacity-55 md:opacity-70' : 'opacity-0'
            }`}
            style={{ backgroundImage: `url(${getBackdropUrl(currentItem.backdrop_path, 'original')})` }}
          />

          {/* Multi-layer vignette */}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--sv-bg-primary)] via-[var(--sv-bg-primary)]/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--sv-bg-primary)] via-[var(--sv-bg-primary)]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--sv-bg-primary)]/60 via-transparent to-transparent" />
        </div>
      )}

      {/* No item placeholder orb */}
      {!currentItem && (
        <div
          className="absolute inset-0 z-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="bg-orb bg-orb-red w-[600px] h-[600px] opacity-60" />
          <div className="bg-orb bg-orb-purple w-[400px] h-[400px] opacity-40" />
        </div>
      )}

      {/* ── Content ── */}
      <div className="relative z-10 px-6 md:px-10 lg:px-16 pb-14 pt-12">
        <div className="max-w-3xl">

          {/* Trending badge */}
          <div className={`flex items-center gap-2 mb-4 ${transitionCls}`} style={{ transitionDelay: '0ms' }}>
            <span className="inline-flex items-center gap-1.5 badge-brand text-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sv-red)] animate-pulse" />
              Trending Now
            </span>
            {type === 'tv' && (
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border border-[var(--sv-violet)]/30 bg-[var(--sv-violet)]/10 text-[var(--sv-purple-soft,#a78bfa)]">
                Series
              </span>
            )}
          </div>

          {/* Title */}
          <h1
            className={`text-4xl sm:text-5xl md:text-[3.75rem] lg:text-7xl font-black tracking-tight leading-[1.08] mb-5 text-[var(--sv-text-primary)] text-shadow-hero ${transitionCls}`}
            style={{ transitionDelay: '60ms' }}
          >
            {title}
          </h1>

          {/* Meta row */}
          {currentItem && (
            <div
              className={`flex flex-wrap items-center gap-2.5 mb-5 ${transitionCls}`}
              style={{ transitionDelay: '120ms' }}
            >
              {/* Rating */}
              <span className="flex items-center gap-1 text-xs font-bold text-[var(--sv-gold)] bg-[var(--sv-gold)]/10 border border-[var(--sv-gold)]/25 px-2.5 py-1 rounded-lg">
                <Star className="w-3 h-3 fill-current" />
                {currentItem.vote_average?.toFixed(1) ?? '—'}
              </span>

              {/* Year */}
              {year && (
                <span className="text-xs font-semibold text-[var(--sv-text-secondary)] bg-white/[0.07] px-2.5 py-1 rounded-lg">
                  {year}
                </span>
              )}

              {/* Type */}
              <span className="text-[11px] font-black uppercase tracking-wider capitalize text-[var(--sv-red)] bg-[var(--sv-red)]/10 border border-[var(--sv-red)]/25 px-2.5 py-1 rounded-lg">
                {type === 'movie' ? 'Movie' : 'TV Show'}
              </span>

              {/* Genres */}
              {genres.map((g, i) => (
                <span key={i} className="text-xs text-[var(--sv-text-muted)]">
                  {i > 0 && <span className="mr-2 text-[var(--sv-text-dim)]">·</span>}
                  {g}
                </span>
              ))}
            </div>
          )}

          {/* Overview */}
          {currentItem?.overview && (
            <p
              className={`text-[var(--sv-text-secondary)] text-sm md:text-base max-w-2xl mb-9 leading-relaxed line-clamp-3 ${transitionCls}`}
              style={{ transitionDelay: '180ms' }}
            >
              {currentItem.overview}
            </p>
          )}

          {/* CTA Buttons */}
          {currentItem && (
            <div
              className={`flex flex-wrap items-center gap-3 ${transitionCls}`}
              style={{ transitionDelay: '240ms' }}
            >
              <Link
                href={`/watch/${type}/${currentItem.id}?play=true`}
                id={`hero-play-${currentItem.id}`}
                className="btn-primary"
              >
                <Play className="w-4 h-4 fill-current" />
                Play Now
              </Link>
              <Link
                href={`/detail/${type}/${currentItem.id}`}
                id={`hero-info-${currentItem.id}`}
                className="btn-secondary"
              >
                <Info className="w-4 h-4" />
                More Info
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* ── Slide Indicators + Controls ── */}
      {items.length > 1 && (
        <div className="absolute bottom-5 right-6 md:right-16 z-10 flex items-center gap-3">
          {/* Dot indicators */}
          <div className="flex gap-1.5">
            {items.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToIndex(idx)}
                className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === currentIndex
                    ? 'w-8 bg-[var(--sv-red)] shadow-[0_0_8px_rgba(225,29,72,0.7)]'
                    : 'w-1 bg-white/25 hover:bg-white/50'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Bottom gradient blend into page */}
      <div
        className="absolute bottom-0 left-0 right-0 h-32 z-10 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, var(--sv-bg-primary))' }}
      />
    </section>
  );
}
