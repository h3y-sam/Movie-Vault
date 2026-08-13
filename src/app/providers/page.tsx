'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Globe, Film, Tv, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { tmdb, FEATURED_PROVIDERS, WatchProvider, getImageUrl } from '@/lib/tmdb';
import { Button, Input, Chip, Card } from '@heroui/react';

const REGIONS = [
  { code: 'US', label: 'US', flag: '🇺🇸' },
  { code: 'IN', label: 'India', flag: '🇮🇳' },
  { code: 'GB', label: 'UK', flag: '🇬🇧' },
  { code: 'CA', label: 'Canada', flag: '🇨🇦' },
  { code: 'AU', label: 'Australia', flag: '🇦🇺' },
];

export default function ProvidersHubPage() {
  const [region, setRegion] = useState('US');
  const [mediaType, setMediaType] = useState<'movie' | 'tv'>('movie');
  const [searchQuery, setSearchQuery] = useState('');
  const [providers, setProviders] = useState<WatchProvider[]>(FEATURED_PROVIDERS);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadProviders() {
      setLoading(true);
      try {
        const res = await tmdb.getWatchProviders(mediaType, region);
        if (isMounted && res && Array.isArray(res.results) && res.results.length > 0) {
          // Merge API results with featured styling
          const apiProviders: WatchProvider[] = res.results.map((p: any) => {
            const featuredMatch = FEATURED_PROVIDERS.find((f) => f.provider_id === p.provider_id);
            return {
              provider_id: p.provider_id,
              provider_name: p.provider_name,
              logo_path: p.logo_path,
              badge_color: featuredMatch?.badge_color || '#E50914',
              bg_gradient: featuredMatch?.bg_gradient || 'from-slate-900 via-black to-slate-950',
            };
          });
          setProviders(apiProviders);
        } else if (isMounted) {
          setProviders(FEATURED_PROVIDERS);
        }
      } catch {
        if (isMounted) setProviders(FEATURED_PROVIDERS);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadProviders();
    return () => {
      isMounted = false;
    };
  }, [region, mediaType]);

  const filteredProviders = providers.filter((p) =>
    p.provider_name.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <main className="min-h-screen bg-[var(--sv-bg-dark)] text-white pt-24 pb-20 px-4 md:px-8 max-w-[1440px] mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 mb-8">
        <div className="flex items-center gap-2 text-xs font-bold text-red-500 uppercase tracking-widest">
          <Globe className="w-4 h-4 text-red-500 animate-pulse" />
          <span>Official Network Catalog</span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white drop-shadow-md">
          Streaming Providers
        </h1>
        <p className="text-sm md:text-base text-gray-400 max-w-2xl font-medium">
          Browse movies and TV shows indexed by official streaming platforms & digital networks.
        </p>
      </div>

      {/* Control Bar: Search & Region Tabs */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-8 bg-[#0c0d16] p-4 rounded-2xl border border-white/10 shadow-2xl">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder="Search provider (e.g. Netflix, Prime Video, Hulu)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none focus:border-red-500/50"
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Media Type Toggle */}
          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-white/10">
            <Button
              size="sm"
              variant={mediaType === 'movie' ? 'secondary' : 'ghost'}
              onPress={() => setMediaType('movie')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                mediaType === 'movie' ? 'bg-red-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5 mr-1.5" /> Movies
            </Button>
            <Button
              size="sm"
              variant={mediaType === 'tv' ? 'secondary' : 'ghost'}
              onPress={() => setMediaType('tv')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                mediaType === 'tv' ? 'bg-red-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5 mr-1.5" /> TV Shows
            </Button>
          </div>

          {/* Region Tabs */}
          <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10">
            {REGIONS.map((r) => (
              <Button
                key={r.code}
                size="sm"
                variant={region === r.code ? 'secondary' : 'ghost'}
                onPress={() => setRegion(r.code)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  region === r.code
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span className="mr-1">{r.flag}</span>
                <span>{r.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
          <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">Fetching Streaming Providers...</p>
        </div>
      ) : filteredProviders.length === 0 ? (
        <div className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/10">
          <p className="text-gray-400 text-sm font-semibold">No provider found matching "{searchQuery}"</p>
        </div>
      ) : (
        /* Providers Logo Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredProviders.map((provider) => (
            <Link
              key={provider.provider_id}
              href={`/providers/${provider.provider_id}?type=${mediaType}&region=${region}&name=${encodeURIComponent(provider.provider_name)}&logo=${encodeURIComponent(provider.logo_path || '')}`}
              className="group relative flex flex-col items-center justify-between p-5 rounded-2xl bg-[#0e101d] border border-white/10 hover:border-white/30 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl overflow-hidden"
            >
              {/* Subtle background glow */}
              <div
                className="absolute inset-0 opacity-15 group-hover:opacity-30 transition-opacity duration-300 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at center, ${provider.badge_color || '#E50914'}, transparent 70%)`,
                }}
              />

              {/* Provider Logo Image */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-lg flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform duration-300">
                <img
                  src={getImageUrl(provider.logo_path, 'w185')}
                  alt={provider.provider_name}
                  className="w-full h-full object-cover rounded-xl"
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = '/no-image.svg';
                  }}
                />
              </div>

              {/* Provider Info */}
              <div className="mt-4 text-center w-full z-10">
                <h3 className="text-xs font-bold text-white group-hover:text-red-400 transition-colors line-clamp-1">
                  {provider.provider_name}
                </h3>
                <div className="flex items-center justify-center gap-1 mt-1.5 text-[10px] text-gray-400 group-hover:text-white transition-colors">
                  <span>Browse Catalog</span>
                  <ArrowRight className="w-3 h-3 text-red-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
