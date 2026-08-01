'use client';

import Link from 'next/link';
import { Bookmark, Plus } from 'lucide-react';
import { useWatchlistStore } from '@/store/watchlistStore';
import MovieCard from '@/components/content/MovieCard';
import { Button, Chip, Card } from '@heroui/react';

export default function WatchlistPage() {
  const { items } = useWatchlistStore();

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden" style={{ paddingTop: '100px' }}>
      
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
          
          <Button
            size="md"
            className="bg-gradient-to-r from-[var(--sv-red)] to-[var(--sv-purple)] text-white font-bold shadow-lg shadow-red-900/20 shrink-0"
          >
            <Plus className="w-4.5 h-4.5" />
            Create Watchlist
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/[0.05] pb-4">
          <Chip size="md" variant="soft" color="danger" className="font-bold">
            Default List ({items.length})
          </Chip>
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
          <Card variant="transparent" className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/[0.05] border-dashed p-8 max-w-lg mx-auto animate-fade-in relative z-10">
            <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-white/[0.04] border border-white/[0.05] flex items-center justify-center">
              <Bookmark className="w-6 h-6 text-[var(--sv-text-muted)]" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">This list is empty</h2>
            <p className="text-[var(--sv-text-muted)] text-xs mb-8 max-w-xs mx-auto leading-relaxed">
              No items added to your default watchlist yet. Explore our movies and series to add them!
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Button
                render={(props) => <Link href="/movies" {...(props as any)} />}
                size="md"
                className="bg-[var(--sv-red)] text-white font-bold uppercase text-xs"
              >
                Browse Movies
              </Button>
              <Button
                render={(props) => <Link href="/series" {...(props as any)} />}
                variant="outline"
                size="md"
                className="border-white/20 text-white font-bold uppercase text-xs"
              >
                Browse TV Shows
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
