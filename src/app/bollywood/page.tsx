'use client';

import { useState, useEffect } from 'react';
import MovieCard from '@/components/content/MovieCard';
import { MediaItem } from '@/types/tmdb.types';
import { tmdb } from '@/lib/tmdb';

export default function BollywoodPage() {
  const [movies, setMovies] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function loadData() {
      try {
        if (page === 1) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        const res = await tmdb.getBollywood(page);
        if (page === 1) {
          setMovies(res.results);
        } else {
          setMovies((prev) => [...prev, ...res.results]);
        }
      } catch (error) {
        console.error('Failed to fetch bollywood:', error);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    }
    
    loadData();
  }, [page]);

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden" style={{ paddingTop: '100px' }}>
      
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-red w-[500px] h-[450px] opacity-20 -top-20 right-0" />
        <div className="bg-orb bg-orb-purple w-[400px] h-[350px] opacity-15 bottom-20 left-0" />
      </div>

      {/* ── Page Header ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-10">
        <div className="flex items-center gap-3 mb-2 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">Bollywood</h1>
          <span className="badge-brand text-[9px] font-black tracking-wider px-2.5 py-0.5">
            Desi Hits 🇮🇳
          </span>
        </div>
        <p className="text-[var(--sv-text-secondary)] text-sm max-w-xl animate-fade-in">
          The best of Indian cinema — from romance to action thrillers.
        </p>
      </div>

      {/* ── Bollywood Grid ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--sv-red)]" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5 animate-fade-in">
              {movies.map((item, index) => (
                <MovieCard key={`bollywood-${item.id}-${index}`} item={item} index={index} />
              ))}
            </div>

            {movies.length > 0 && (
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
