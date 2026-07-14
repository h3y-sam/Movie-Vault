'use client';

import Link from 'next/link';
import { Bookmark, Sparkles, Plus } from 'lucide-react';
import { useWatchlistStore } from '@/store/watchlistStore';
import MovieCard from '@/components/content/MovieCard';

export default function WatchlistPage() {
  const { items } = useWatchlistStore();

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-hidden" style={{ paddingTop: '100px' }}>
      
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-red w-[500px] h-[400px] opacity-15 -top-20 right-0" />
        <div className="bg-orb bg-orb-purple w-[400px] h-[350px] opacity-10 bottom-20 left-0" />
      </div>

      {/* Page Header */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-8 animate-fade-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">My Lists</h1>
            <p className="text-[var(--sv-text-secondary)] text-sm mt-1">Saved titles to watch later.</p>
          </div>
          
          <button className="flex items-center gap-1.5 bg-gradient-to-r from-[var(--sv-red)] to-[var(--sv-purple)] hover:from-[var(--sv-red-hover)] hover:to-[var(--sv-purple)] text-white text-xs font-bold px-5 py-3 rounded-xl shadow-lg shadow-[var(--sv-red)]/15 hover:shadow-[var(--sv-red)]/25 transition-all duration-200 hover:scale-102 active:scale-98 shrink-0 cursor-pointer">
            <Plus className="w-4.5 h-4.5" />
            Create Watchlist
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/[0.05] pb-4">
          <button className="bg-[var(--sv-red)] text-white text-xs font-bold px-5 py-2 rounded-full cursor-pointer shadow-[0_0_12px_rgba(225,29,72,0.4)]">
            Default List ({items.length})
          </button>
        </div>
      </div>

      {/* Grid Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {items.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5 animate-fade-in">
            {items.map((item, index) => {
              const mediaItem = {
                id: item.tmdbId,
                poster_path: item.posterPath,
                backdrop_path: item.backdropPath || '',
                vote_average: item.voteAverage || 0,
                genre_ids: [],
                overview: '',
                ...(item.mediaType === 'movie' ? { title: item.title } : { name: item.title })
              };

              return <MovieCard key={`${item.mediaType}-${item.tmdbId}`} item={mediaItem as any} index={index} />;
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/[0.05] border-dashed p-8 max-w-lg mx-auto animate-fade-in relative z-10">
            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-white/[0.04] border border-white/[0.05] flex items-center justify-center">
              <Bookmark className="w-6 h-6 text-[var(--sv-text-muted)]" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">This list is empty</h2>
            <p className="text-[var(--sv-text-muted)] text-xs mb-8 max-w-xs mx-auto leading-relaxed">
              No items added to your default watchlist yet. Explore our movies and series to add them!
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href="/movies"
                className="btn-primary py-3 px-6 text-xs uppercase"
              >
                Browse Movies
              </Link>
              <Link
                href="/series"
                className="btn-secondary py-3 px-6 text-xs uppercase"
              >
                Browse TV Shows
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
