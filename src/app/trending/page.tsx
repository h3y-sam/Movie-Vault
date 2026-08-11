'use client';

import { useState, useEffect } from 'react';
import { Flame, Star, TrendingUp, Sparkles, Filter, ChevronDown } from 'lucide-react';
import MovieCard from '@/components/content/MovieCard';
import { MediaItem } from '@/types/tmdb.types';
import { tmdb } from '@/lib/tmdb';
import { useSettingsStore } from '@/store/settingsStore';
import { filterMediaForMode } from '@/lib/ageRating';
import { Button, Chip, Skeleton } from '@heroui/react';

export default function TrendingPage() {
  const [timeWindow, setTimeWindow] = useState<'day' | 'week'>('day');
  const [mediaType, setMediaType] = useState<'all' | 'movie' | 'tv'>('all');
  const [trendingList, setTrendingList] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);

  const { kidsMode } = useSettingsStore();

  useEffect(() => {
    let isMounted = true;
    async function fetchTrending() {
      setLoading(true);
      try {
        const response = await tmdb.getTrending(mediaType, timeWindow);
        if (isMounted && response?.results) {
          const filtered = filterMediaForMode(response.results, kidsMode);
          setTrendingList(filtered);
        }
      } catch (err) {
        console.error('Failed to fetch trending content:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchTrending();
    return () => {
      isMounted = false;
    };
  }, [timeWindow, mediaType, kidsMode]);

  return (
    <div className="min-h-screen bg-[#03040a] text-white pt-24 pb-20 px-4 sm:px-6 md:px-10 lg:px-16 max-w-[1536px] mx-auto">
      {/* Page Header Banner */}
      <div className="relative mb-10 p-6 md:p-10 rounded-3xl overflow-hidden bg-gradient-to-r from-rose-950/40 via-red-950/20 to-black/60 border border-rose-500/20 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-black uppercase tracking-wider shadow-lg">
            <Flame className="w-4 h-4 text-rose-500 animate-bounce" />
            <span>Hot Right Now</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
            Trending Today & This Week
          </h1>
          <p className="text-sm md:text-base text-gray-400 max-w-2xl font-medium">
            Discover what millions of viewers around the world are watching right now across Movies and TV Shows.
          </p>

          {/* Quick Filter Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-4">
            <div className="flex items-center p-1 rounded-2xl bg-black/60 border border-white/10">
              <button
                onClick={() => setTimeWindow('day')}
                className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
                  timeWindow === 'day'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                🔥 Trending Today
              </button>
              <button
                onClick={() => setTimeWindow('week')}
                className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
                  timeWindow === 'week'
                    ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                📅 Trending This Week
              </button>
            </div>

            <div className="flex items-center p-1 rounded-2xl bg-black/60 border border-white/10">
              {(['all', 'movie', 'tv'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setMediaType(type)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase transition-all ${
                    mediaType === type
                      ? 'bg-white/15 text-white border border-white/20'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {type === 'all' ? 'All Content' : type === 'movie' ? 'Movies Only' : 'TV Shows Only'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid Content */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-2xl bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : trendingList.length === 0 ? (
        <div className="text-center py-20 bg-white/[0.02] border border-white/10 rounded-3xl p-8">
          <Flame className="w-12 h-12 text-rose-500/50 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No Trending Titles Found</h3>
          <p className="text-xs text-gray-400 mt-1">Try switching between Today and This Week filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
          {trendingList.map((item, index) => (
            <div key={item.id} className="relative group">
              {/* Rank Badge */}
              <div className="absolute top-2 left-2 z-20 w-7 h-7 rounded-xl bg-black/80 backdrop-blur-md border border-rose-500/40 text-rose-400 font-black text-xs flex items-center justify-center shadow-lg">
                #{index + 1}
              </div>
              <MovieCard item={item} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
