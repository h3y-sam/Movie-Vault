'use client';

import { useState, useEffect, useMemo } from 'react';
import { LiveChannel, ChannelCategory } from '@/types/livetv';
import { Radio, Search, SearchX, X } from 'lucide-react';
import ChannelCard from './ChannelCard';
import CategoryTabs from './CategoryTabs';

export default function ChannelGrid() {
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<ChannelCategory>('All');
  const [search, setSearch] = useState('');
  const [channelStatuses, setChannelStatuses] = useState<Record<string, 'working' | 'broken' | 'untested'>>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'working' | 'untested' | 'broken'>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | 'direct' | 'iptv'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [sortByStatus, setSortByStatus] = useState(true);

  // Load channel statuses from localStorage
  const loadStatuses = () => {
    try {
      const saved = localStorage.getItem('sv_channel_statuses');
      if (saved) {
        setChannelStatuses(JSON.parse(saved));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadStatuses();
    window.addEventListener('storage', loadStatuses);
    return () => {
      window.removeEventListener('storage', loadStatuses);
    };
  }, []);

  useEffect(() => {
    fetch('/api/livetv')
      .then(r => r.json())
      .then(data => {
        setChannels(data.channels || []);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load channels. Please try again.');
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    let result = channels.filter(ch => {
      const matchCategory = activeCategory === 'All' || ch.group === activeCategory;
      const matchSearch = !search || ch.name.toLowerCase().includes(search.toLowerCase());
      
      const status = channelStatuses[ch.id] || 'untested';
      const matchStatus = 
        statusFilter === 'all' || 
        (statusFilter === 'working' && status === 'working') ||
        (statusFilter === 'broken' && status === 'broken') ||
        (statusFilter === 'untested' && status === 'untested');

      const matchCountry = 
        countryFilter === 'all' || 
        ch.country.toUpperCase() === countryFilter.toUpperCase();

      const matchProvider = 
        providerFilter === 'all' ||
        (providerFilter === 'direct' && ch.sourceType === 'direct') ||
        (providerFilter === 'iptv' && (ch.sourceType === 'iptv' || !ch.sourceType));

      return matchCategory && matchSearch && matchStatus && matchCountry && matchProvider;
    });

    if (sortByStatus) {
      result = [...result].sort((a, b) => {
        const statusA = channelStatuses[a.id] || 'untested';
        const statusB = channelStatuses[b.id] || 'untested';
        
        // Sort order: working (2), untested (1), broken (0)
        const score = { working: 2, untested: 1, broken: 0 };
        return score[statusB] - score[statusA];
      });
    }

    return result;
  }, [channels, activeCategory, search, channelStatuses, statusFilter, countryFilter, providerFilter, sortByStatus]);

  // Count channels per category
  const counts = useMemo(() => {
    const c: Partial<Record<ChannelCategory, number>> = {};
    channels.forEach(ch => {
      const g = ch.group as ChannelCategory;
      c[g] = (c[g] || 0) + 1;
    });
    c['All'] = channels.length;
    return c;
  }, [channels]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="relative">
          <div className="w-14 h-14 border-[3px] border-sv-red/30 rounded-full" />
          <div className="absolute inset-0 w-14 h-14 border-[3px] border-sv-red border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sv-text-secondary">Loading live channels...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Radio className="w-12 h-12 text-sv-red" />
        <p className="text-sv-text font-semibold">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 bg-sv-red text-white rounded-lg hover:bg-sv-red-hover transition-colors font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search bar */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search TV Channels... e.g. Aaj Tak, ABP News, 9XM, HBO, CNN, Star Sports..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-[#111115] border border-sv-border text-sv-text placeholder-sv-text-muted rounded-xl px-4 py-3 pl-11 focus:outline-none focus:border-sv-red transition-colors"
        />
        <Search className="absolute left-3.5 top-3.5 w-5 h-5 text-sv-text-muted" />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-3 w-6 h-6 flex items-center justify-center text-sv-text-muted hover:text-sv-text rounded-full bg-sv-elevated transition-colors animate-fade-in"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter and Sort controls */}
      <div className="flex flex-col gap-3 p-3 md:p-4 bg-sv-card border border-sv-border rounded-xl shadow-sm">
        {/* Stream Source Provider Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-3 text-xs md:text-sm text-sv-text-secondary pb-3 border-b border-sv-border/50">
          <span className="font-bold text-white shrink-0">Stream Provider:</span>
          <div className="flex bg-sv-bg p-1 rounded-lg border border-sv-border overflow-x-auto hide-scrollbar gap-1 max-w-full">
            {[
              { type: 'all', label: '📺 All Sources' },
              { type: 'direct', label: '⚡ Direct HLS (Official High-Speed)' },
              { type: 'iptv', label: '🌐 Community IPTV' },
            ].map((p) => (
              <button
                key={p.type}
                onClick={() => setProviderFilter(p.type as any)}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all whitespace-nowrap ${
                  providerFilter === p.type
                    ? 'bg-amber-400 text-black shadow-md'
                    : 'text-sv-text-muted hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-3 text-xs md:text-sm text-sv-text-secondary">
            <span className="font-medium shrink-0">Filter Status:</span>
            <div className="flex bg-sv-bg p-1 rounded-lg border border-sv-border overflow-x-auto hide-scrollbar gap-1 max-w-full">
              {(['all', 'working', 'untested', 'broken'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium capitalize transition-all whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-sv-red text-white shadow-md'
                      : 'text-sv-text-muted hover:text-sv-text'
                  }`}
                >
                  {status === 'all' ? 'All' : status === 'working' ? '🟢 Online' : status === 'untested' ? '⚪ Untested' : '🔴 Offline'}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs md:text-sm font-medium text-sv-text-secondary cursor-pointer select-none py-1">
            <input
              type="checkbox"
              checked={sortByStatus}
              onChange={(e) => setSortByStatus(e.target.checked)}
              className="w-4 h-4 rounded border-sv-border text-sv-red focus:ring-sv-red bg-sv-bg cursor-pointer"
            />
            <span>Sort working streams to top</span>
          </label>
        </div>

        {/* Country Filter selection */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:gap-3 text-xs md:text-sm text-sv-text-secondary border-t border-sv-border/50 pt-3">
          <span className="font-medium shrink-0">Country:</span>
          <div className="flex bg-sv-bg p-1 rounded-lg border border-sv-border overflow-x-auto hide-scrollbar gap-1 max-w-full">
            {[
              { code: 'all', label: '🌍 All' },
              { code: 'IN', label: '🇮🇳 India' },
              { code: 'US', label: '🇺🇸 USA' },
              { code: 'GB', label: '🇬🇧 UK' },
              { code: 'CA', label: '🇨🇦 Canada' },
              { code: 'AU', label: '🇦🇺 Australia' }
            ].map((c) => (
              <button
                key={c.code}
                onClick={() => setCountryFilter(c.code)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all whitespace-nowrap ${
                  countryFilter === c.code
                    ? 'bg-sv-red text-white shadow-md'
                    : 'text-sv-text-muted hover:text-sv-text'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <CategoryTabs
        active={activeCategory}
        onChange={setActiveCategory}
        counts={counts}
      />

      {/* Results count */}
      <p className="text-sv-text-muted text-sm">
        {filtered.length} channel{filtered.length !== 1 ? 's' : ''}{' '}
        {activeCategory !== 'All' ? `in ${activeCategory}` : 'available'}
        {search && ` matching "${search}"`}
      </p>

      {/* Channel grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-sv-text-muted bg-sv-card rounded-xl border border-sv-border">
          <SearchX className="w-10 h-10 text-sv-text-muted mb-3 mx-auto" />
          <p>No channels found</p>
          {search && (
            <button
              onClick={() => setSearch('')}
              className="mt-4 px-4 py-2 text-sm text-sv-red hover:underline font-semibold"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map(channel => (
            <ChannelCard 
              key={channel.id} 
              channel={channel} 
              status={channelStatuses[channel.id] || 'untested'}
            />
          ))}
        </div>
      )}
    </div>
  );
}
