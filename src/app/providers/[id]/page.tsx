'use client';

import { use, useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Film, Tv, Loader2, Filter, ChevronLeft, ChevronRight, Globe, Sparkles } from 'lucide-react';
import MovieCard from '@/components/content/MovieCard';
import { tmdb, getImageUrl } from '@/lib/tmdb';
import { GENRE_MAP, TV_GENRE_MAP, SORT_OPTIONS } from '@/lib/constants';
import { MediaItem } from '@/types/tmdb.types';
import { useSettingsStore } from '@/store/settingsStore';
import { filterMediaForMode } from '@/lib/ageRating';
import { Button, Chip, Card } from '@heroui/react';

interface ProviderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ProviderDetailPage({ params }: ProviderDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--sv-bg-dark)]">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
        </div>
      }
    >
      <ProviderDetailContent params={params} />
    </Suspense>
  );
}

function ProviderDetailContent({ params }: ProviderDetailPageProps) {
  const resolvedParams = use(params);
  const providerId = parseInt(resolvedParams.id);
  const searchParams = useSearchParams();
  const router = useRouter();

  const providerName = searchParams.get('name') || 'Streaming Network';
  const initialType = (searchParams.get('type') as 'movie' | 'tv') || 'movie';
  const region = searchParams.get('region') || 'US';
  const logoFromQuery = searchParams.get('logo');

  const [mediaType, setMediaType] = useState<'movie' | 'tv'>(initialType);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [genre, setGenre] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('popularity.desc');
  const [loading, setLoading] = useState(true);
  const [dynamicLogo, setDynamicLogo] = useState<string | null>(logoFromQuery || null);
  const [imageError, setImageError] = useState(false);

  const kidsMode = useSettingsStore((s) => s.kidsMode);
  const [liveGenreList, setLiveGenreList] = useState<Record<string, string>>(
    mediaType === 'movie' ? GENRE_MAP : TV_GENRE_MAP
  );
  const genreList = liveGenreList;

  useEffect(() => {
    let active = true;
    tmdb
      .getGenres(mediaType)
      .then((res) => {
        if (!active || !res?.genres?.length) return;
        setLiveGenreList(Object.fromEntries(res.genres.map((g) => [String(g.id), g.name])));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [mediaType]);

  useEffect(() => {
    let isMounted = true;
    async function loadProviderContent() {
      setLoading(true);
      try {
        const filters: Record<string, string> = {
          sort_by: sortBy,
        };
        if (genre !== 'all') {
          filters.with_genres = genre;
        }

        const [res, providersList] = await Promise.all([
          tmdb.discoverByProvider(mediaType, providerId, region, page, filters),
          tmdb.getWatchProviders(mediaType, region).catch(() => ({ results: [] })),
        ]);

        if (isMounted && providersList && providersList.results) {
          const matchedProvider = providersList.results.find((p: any) => p.provider_id === providerId);
          if (matchedProvider && matchedProvider.logo_path) {
            setDynamicLogo(matchedProvider.logo_path);
          }
        }

        if (isMounted && res) {
          const rawItems = (res.results || []).map((item: any) => ({
            ...item,
            media_type: mediaType,
          }));
          const filtered = filterMediaForMode(rawItems, kidsMode);
          setItems(filtered);
          setTotalPages(Math.min(res.total_pages || 1, 500));
          setTotalResults(res.total_results || 0);
        }
      } catch (err) {
        console.error('Error loading provider catalog:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadProviderContent();
    return () => {
      isMounted = false;
    };
  }, [providerId, mediaType, region, page, genre, sortBy, kidsMode]);

  const activeLogo = dynamicLogo;

  return (
    <main className="min-h-screen bg-[var(--sv-bg-dark)] text-white pt-24 pb-20 px-4 md:px-8 max-w-[1440px] mx-auto">
      {/* Back Button */}
      <div className="mb-6">
        <Link
          href="/providers"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-300 hover:text-white border border-white/10 transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> All Providers
        </Link>
      </div>

      {/* Header Provider Banner */}
      <div className="relative p-6 md:p-8 rounded-3xl bg-[#0c0d18] border border-white/10 overflow-hidden shadow-2xl mb-8">
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            background: `radial-gradient(circle at right top, #E50914, transparent 60%)`,
          }}
        />

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          {/* Logo */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-black/80 border border-white/20 shadow-2xl p-2 shrink-0 flex items-center justify-center">
            {activeLogo && !imageError ? (
              <img
                src={getImageUrl(activeLogo, 'w185')}
                alt={providerName}
                className="w-full h-full object-cover rounded-xl"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-2 text-center">
                <Globe className="w-8 h-8 text-red-500 mb-1" />
                <span className="text-[10px] font-black text-white line-clamp-1 uppercase">{providerName}</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
              <Chip size="sm" variant="soft" color="danger" className="font-bold uppercase text-[10px]">
                Region: {region}
              </Chip>
              <Chip size="sm" variant="soft" color="accent" className="font-bold text-[10px]">
                {totalResults.toLocaleString()} Titles Available
              </Chip>
            </div>

            <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight">
              {providerName}
            </h1>
            <p className="text-xs md:text-sm text-gray-400 font-medium max-w-xl">
              Explore all movies and TV series available on {providerName} in region {region}.
            </p>
          </div>
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8 bg-[#0c0d16] p-4 rounded-2xl border border-white/10 shadow-lg">
        {/* Media Type Switcher */}
        <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10">
          <Button
            size="sm"
            variant={mediaType === 'movie' ? 'secondary' : 'ghost'}
            onPress={() => {
              setMediaType('movie');
              setPage(1);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              mediaType === 'movie' ? 'bg-red-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5 mr-1.5" /> Movies
          </Button>
          <Button
            size="sm"
            variant={mediaType === 'tv' ? 'secondary' : 'ghost'}
            onPress={() => {
              setMediaType('tv');
              setPage(1);
            }}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
              mediaType === 'tv' ? 'bg-red-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5 mr-1.5" /> TV Series
          </Button>
        </div>

        {/* Genre & Sort Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Genre Dropdown */}
          <div className="relative">
            <select
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setPage(1);
              }}
              className="bg-[#141727] border border-white/10 text-white rounded-xl px-4 py-2 text-xs font-bold outline-none cursor-pointer hover:bg-white/10 appearance-none pr-8"
            >
              <option value="all" className="bg-[#0b0c15]">All Genres</option>
              {Object.entries(genreList).map(([id, label]) => (
                <option key={id} value={id} className="bg-[#0b0c15]">
                  {label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="bg-[#141727] border border-white/10 text-white rounded-xl px-4 py-2 text-xs font-bold outline-none cursor-pointer hover:bg-white/10 appearance-none pr-8"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0b0c15]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Loading {providerName} Catalog...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-24 bg-white/[0.02] rounded-2xl border border-white/10">
          <p className="text-gray-400 text-sm font-semibold">No content available for this provider selection.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6 mb-10">
            {items.map((item) => (
              <MovieCard key={item.id} item={item} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-6 border-t border-white/10">
              <Button
                size="sm"
                variant="ghost"
                isDisabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white hover:bg-white/10"
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>

              <span className="text-xs font-bold text-gray-400">
                Page <strong className="text-white">{page}</strong> of <strong className="text-white">{totalPages}</strong>
              </span>

              <Button
                size="sm"
                variant="ghost"
                isDisabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white hover:bg-white/10"
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
