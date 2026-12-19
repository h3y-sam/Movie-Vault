'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Play, Trash2, Clock } from 'lucide-react';
import { getImageUrl } from '@/lib/tmdb';
import { Button, Card } from '@heroui/react';

interface HistoryItem {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  season?: number;
  episode?: number;
  watchedAt: string;
  progress?: {
    currentTime: number;
    duration: number;
    percent: number;
  };
}

export default function ContinueWatchingRow() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        const raw = localStorage.getItem('stremiotv-watch-history') || localStorage.getItem('streamvault-watch-history') || '[]';
        setHistory(JSON.parse(raw));
      } catch { /* ignore */ }
    };
    load();
    window.addEventListener('storage', load);
    return () => window.removeEventListener('storage', load);
  }, []);

  const removeItem = (id: number, type: 'movie' | 'tv') => {
    const updated = history.filter((h) => !(h.id === id && h.type === type));
    setHistory(updated);
    localStorage.setItem('stremiotv-watch-history', JSON.stringify(updated));
    localStorage.removeItem('streamvault-watch-history');
  };

  if (history.length === 0) return null;

  return (
    <section className="mb-10 md:mb-14 animate-fade-in" id="continue-watching-row">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-6 md:px-10 lg:px-16 pt-6 pb-3">
        <div className="w-8 h-8 rounded-xl bg-[var(--sv-violet)]/10 flex items-center justify-center">
          <Clock className="w-4 h-4 text-[var(--sv-violet)]" />
        </div>
        <h2 className="text-sm md:text-base font-extrabold text-[var(--sv-text-primary)] tracking-wide uppercase">
          Continue Watching
        </h2>
      </div>

      {/* Cards */}
      <div
        className="flex gap-3 md:gap-4 overflow-x-auto hide-scrollbar snap-x px-6 md:px-10 lg:px-16"
        style={{ paddingTop: '0.5rem', paddingBottom: '1rem' }}
      >
        {history.map((item) => {
          const watchUrl = item.type === 'movie'
            ? `/watch/movie/${item.id}`
            : `/watch/tv/${item.id}?season=${item.season || 1}&episode=${item.episode || 1}`;
          const subtitle = item.type === 'movie' ? 'Movie' : `S${item.season} · E${item.episode}`;

          return (
            <div
              key={`${item.type}-${item.id}`}
              className="group relative flex-shrink-0 w-[160px] md:w-[200px] snap-start"
            >
              <Card variant="transparent" className="p-0 rounded-xl overflow-hidden border border-[var(--sv-border)] hover:border-[var(--sv-violet)]/30 transition-all duration-300 bg-[var(--sv-bg-card)] shadow-[var(--sv-shadow-card)] hover:shadow-[0_8px_32px_rgba(139,92,246,0.15)]">

                {/* Backdrop / Thumbnail */}
                <div className="relative aspect-video bg-[var(--sv-bg-surface)] overflow-hidden">
                  <img
                    src={getImageUrl(item.backdropPath || item.posterPath, 'w300')}
                    alt={item.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />

                  {/* Hover overlay */}
                  <Link
                    href={watchUrl}
                    className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-250 z-10"
                    aria-label={`Continue watching ${item.title}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-xl transform scale-75 group-hover:scale-100 transition-transform duration-300 ease-out">
                      <Play className="w-4 h-4 text-black fill-black ml-0.5" />
                    </div>
                  </Link>

                  {/* Remove button */}
                  <Button
                    isIconOnly
                    size="sm"
                    variant="ghost"
                    onPress={() => removeItem(item.id, item.type)}
                    className="absolute top-2 right-2 p-1.5 min-w-0 w-7 h-7 rounded-full bg-black/60 backdrop-blur-sm hover:bg-[var(--sv-red)]/80 text-white/70 hover:text-white transition-all duration-200 z-20 opacity-0 group-hover:opacity-100 cursor-pointer"
                    aria-label="Remove from history"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>

                  {/* Progress bar */}
                  {item.progress && item.progress.percent > 0 && (
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15 z-20">
                      <div
                        className="h-full bg-[var(--sv-violet)] rounded-full transition-all duration-300"
                        style={{ width: `${item.progress.percent}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Text */}
                <Card.Content className="p-2.5">
                  <Link href={watchUrl} className="block group/title">
                    <h3 className="text-[12px] font-bold truncate text-[var(--sv-text-primary)] group-hover/title:text-[var(--sv-violet)] transition-colors duration-200">
                      {item.title}
                    </h3>
                  </Link>
                  <p className="text-[10px] text-[var(--sv-text-muted)] mt-0.5 font-medium">
                    {subtitle}
                  </p>
                </Card.Content>
              </Card>
            </div>
          );
        })}
      </div>
    </section>
  );
}
