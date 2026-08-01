'use client';

import { useState, useEffect } from 'react';
import MovieCard from '@/components/content/MovieCard';
import { MediaItem } from '@/types/tmdb.types';
import { tmdb } from '@/lib/tmdb';
import { useSettingsStore } from '@/store/settingsStore';

export default function AnimePage() {
  const [anime, setAnime] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const { kidsMode } = useSettingsStore();

  useEffect(() => {
    async function loadData() {
      try {
        if (page === 1) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        const res = await tmdb.getAnime(page, kidsMode);
        let results = (res.results || []) as MediaItem[];

        if (kidsMode) {
          // Filter out adult/ecchi/romance mature titles when Kids Mode is active
          const adultKeywords = [
            'overflow',
            'hibernating bear',
            'secret mission',
            'souryo',
            'sweet agony',
            'harem',
            'ecchi',
            'hentai',
            'uncles',
            'virginity',
            'no emotion',
          ];
          results = results.filter((item: any) => {
            const title = (item.title || item.name || '').toLowerCase();
            const overview = (item.overview || '').toLowerCase();
            return !adultKeywords.some((kw) => title.includes(kw) || overview.includes(kw));
          });
        }

        if (page === 1) {
          setAnime(results);
        } else {
          setAnime((prev) => [...prev, ...results]);
        }
      } catch (error) {
        console.error('Failed to fetch anime:', error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    }

    loadData();
  }, [page, kidsMode]);

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden" style={{ paddingTop: '100px' }}>
      
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-purple w-[450px] h-[400px] opacity-25 -top-10 right-10" />
        <div className="bg-orb bg-orb-cyan w-[350px] h-[350px] opacity-15 bottom-10 left-10 animate-pulse" />
      </div>

      {/* ── Page Header ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-10">
        <div className="flex items-center gap-3 mb-2 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">Anime</h1>
          <span className="badge-brand text-[9px] font-black tracking-wider px-2.5 py-0.5">
            Otaku Zone 🎌
          </span>
        </div>
        <p className="text-[var(--sv-text-secondary)] text-sm max-w-xl animate-fade-in">
          Top-rated Japanese animation series and movies.
        </p>
      </div>

      {/* ── Anime Grid ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--sv-red)]" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5 animate-fade-in">
              {anime.map((item, index) => (
                <MovieCard key={`anime-${item.id}-${index}`} item={item} index={index} />
              ))}
            </div>

            {anime.length > 0 && (
              <div className="flex items-center justify-center mt-12">
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={loading || loadingMore}
                  className="btn-primary w-full sm:w-auto text-xs font-black uppercase"
                >
                  {loadingMore ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Load More'
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
