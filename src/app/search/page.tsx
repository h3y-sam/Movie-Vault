'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search as SearchIcon, ArrowUpDown, Sparkles } from 'lucide-react';
import MovieCard from '@/components/content/MovieCard';
import { tmdb } from '@/lib/tmdb';
import { MediaItem } from '@/types/tmdb.types';
import { useSettingsStore } from '@/store/settingsStore';
import { Button, Card, Skeleton } from '@heroui/react';

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') || '';
  const [inputValue, setInputValue] = useState(query);

  useEffect(() => { setInputValue(query); }, [query]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = inputValue.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  };
  
  const [activeTab, setActiveTab] = useState<'all' | 'movies' | 'tv' | 'anime'>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'year'>('relevance');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [suggestedQuery, setSuggestedQuery] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const { kidsMode } = useSettingsStore();

  // Reset page when search query changes
  useEffect(() => {
    setPage(1);
    setSuggestedQuery(null);
  }, [query]);

  useEffect(() => {
    async function loadData() {
      if (!query.trim()) {
        setResults([]);
        setSuggestedQuery(null);
        return;
      }
      try {
        if (page === 1) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        const res = await tmdb.search(query, page);
        if ((res as any).suggestedQuery) {
          setSuggestedQuery((res as any).suggestedQuery);
        } else {
          setSuggestedQuery(null);
        }
        const rawResults = (res.results || []) as any[];

        const filtered = rawResults
          .filter((item: any) => {
            const type = item.media_type || (item.title ? 'movie' : 'tv');
            if (type !== 'movie' && type !== 'tv') return false;

            if (kidsMode) {
              return item.genre_ids?.some((id: number) => id === 16 || id === 10751 || id === 10762);
            }
            return true;
          })
          .map((item: any) => ({
            ...item,
            media_type: item.media_type || (item.title ? 'movie' : 'tv'),
          }));

        if (page === 1) {
          setResults(filtered);
        } else {
          setResults((prev) => [...prev, ...filtered]);
        }
      } catch (error) {
        console.error('Search failed:', error);
        if (page === 1) {
          setResults([]);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    }
    loadData();
  }, [query, page, kidsMode]);

  const movies = results.filter((item: any) => item.media_type === 'movie' || !!item.title);
  const tvShows = results.filter((item: any) => item.media_type === 'tv' || (!item.title && !!item.name));
  const anime = results.filter((item: any) => item.genre_ids?.includes(16) || item.original_language === 'ja');

  const getFilteredItems = () => {
    switch (activeTab) {
      case 'movies': return movies;
      case 'tv': return tvShows;
      case 'anime': return anime;
      default: return results;
    }
  };

  const getSortedItems = (items: MediaItem[]) => {
    const itemsCopy = [...items];
    if (sortBy === 'rating') {
      return itemsCopy.sort((a, b) => b.vote_average - a.vote_average);
    }
    if (sortBy === 'year') {
      return itemsCopy.sort((a, b) => {
        const dateA = 'release_date' in a ? a.release_date : a.first_air_date;
        const dateB = 'release_date' in b ? b.release_date : b.first_air_date;
        const yearA = dateA ? new Date(dateA).getFullYear() : 0;
        const yearB = dateB ? new Date(dateB).getFullYear() : 0;
        return yearB - yearA;
      });
    }
    return itemsCopy;
  };

  const displayItems = getSortedItems(getFilteredItems());

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden" style={{ paddingTop: '112px' }}>
      
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-purple w-[500px] h-[400px] opacity-15 -top-20 right-0" />
        <div className="bg-orb bg-orb-red w-[400px] h-[350px] opacity-10 bottom-20 left-0" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-8">
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-4">
          {query ? <>Search: <span className="text-[var(--sv-red)]">"{query}"</span></> : <>Find <span className="text-[var(--sv-red)]">Something</span> to Watch</>}
        </h1>

        <form onSubmit={onSubmit} className="mb-5 max-w-2xl">
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 focus-within:border-[var(--sv-red)]/50">
            <SearchIcon className="h-5 w-5 shrink-0 text-[var(--sv-text-muted)]" />
            <input
              type="search"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Search movies, TV shows, anime..."
              className="w-full min-w-0 bg-transparent text-sm text-white outline-none placeholder:text-[var(--sv-text-muted)]"
              autoComplete="off"
              enterKeyHint="search"
              aria-label="Search"
            />
            <button type="submit" className="shrink-0 rounded-xl bg-[var(--sv-red)] px-4 py-2 text-sm font-bold text-white active:scale-95">
              Search
            </button>
          </div>
        </form>

        {suggestedQuery && (
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-bold mb-5 shadow-lg shadow-indigo-950/40 animate-fade-in">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>Smart Match: Displaying typo-tolerant results for "{suggestedQuery}"</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.05] pb-3">
          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            <Button
              onPress={() => setActiveTab('all')}
              size="sm"
              variant={activeTab === 'all' ? 'primary' : 'ghost'}
              className={`font-bold ${activeTab === 'all' ? 'bg-[var(--sv-red)] text-white' : 'text-[var(--sv-text-muted)] hover:text-white'}`}
            >
              All Results ({results.length})
            </Button>
            <Button
              onPress={() => setActiveTab('movies')}
              size="sm"
              variant={activeTab === 'movies' ? 'primary' : 'ghost'}
              className={`font-bold ${activeTab === 'movies' ? 'bg-[var(--sv-red)] text-white' : 'text-[var(--sv-text-muted)] hover:text-white'}`}
            >
              Movies ({movies.length})
            </Button>
            <Button
              onPress={() => setActiveTab('tv')}
              size="sm"
              variant={activeTab === 'tv' ? 'primary' : 'ghost'}
              className={`font-bold ${activeTab === 'tv' ? 'bg-[var(--sv-red)] text-white' : 'text-[var(--sv-text-muted)] hover:text-white'}`}
            >
              TV Shows ({tvShows.length})
            </Button>
            <Button
              onPress={() => setActiveTab('anime')}
              size="sm"
              variant={activeTab === 'anime' ? 'primary' : 'ghost'}
              className={`font-bold ${activeTab === 'anime' ? 'bg-[var(--sv-red)] text-white' : 'text-[var(--sv-text-muted)] hover:text-white'}`}
            >
              Anime ({anime.length})
            </Button>
          </div>

          {/* Sort Dropdown */}
          {results.length > 0 && (
            <div className="flex items-center gap-2 mb-3 md:mb-0">
              <ArrowUpDown className="w-3.5 h-3.5 text-[var(--sv-text-muted)]" />
              <span className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest">Sort by:</span>
              
              <div className="relative bg-white/[0.05] border border-white/[0.05] rounded-xl hover:bg-white/[0.08] transition-all overflow-hidden">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="pl-3 pr-8 py-1.5 text-xs text-white outline-none cursor-pointer bg-transparent font-bold appearance-none"
                >
                  <option value="relevance" className="bg-[var(--sv-bg-card)]">Relevance</option>
                  <option value="rating" className="bg-[var(--sv-bg-card)]">Rating</option>
                  <option value="year" className="bg-[var(--sv-bg-card)]">Year</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {!query ? (
          <div className="text-center py-20">
            <SearchIcon className="w-12 h-12 text-[var(--sv-text-muted)] mx-auto mb-4" />
            <p className="text-[var(--sv-text-secondary)] text-base font-semibold">
              Type something in the search bar to find movies and TV shows.
            </p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl bg-white/5" />
            ))}
          </div>
        ) : displayItems.length > 0 ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {displayItems.map((item, index) => (
                <MovieCard key={`${item.media_type || 'search'}-${item.id}-${index}`} item={item} index={index} />
              ))}
            </div>

            {results.length >= 20 && (
              <div className="flex items-center justify-center mt-12">
                <Button
                  onPress={() => setPage((p) => p + 1)}
                  isDisabled={loading || loadingMore}
                  isPending={loadingMore}
                  size="lg"
                  className="bg-[var(--sv-red)] text-white font-black uppercase text-xs w-full sm:w-auto"
                >
                  Load More
                </Button>
              </div>
            )}
          </>
        ) : (
          <Card variant="transparent" className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/[0.05] border-dashed p-8 max-w-md mx-auto">
            <Sparkles className="w-8 h-8 text-[var(--sv-text-muted)] mx-auto mb-4" />
            <p className="text-white text-base font-bold">
              No results found for &ldquo;{query}&rdquo;
            </p>
            <p className="text-[var(--sv-text-muted)] text-xs mt-1.5 leading-relaxed max-w-xs mx-auto">
              Try checking your spelling or using more general search terms.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--sv-bg-primary)] flex items-center justify-center pt-28">
        <div className="w-8 h-8 border-2 border-[var(--sv-red)] border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
