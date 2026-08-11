'use client';

import { useEffect, useState } from 'react';
import { WatchmodeSource } from '@/lib/watchmode';
import { ExternalLink, Tv, Sparkles, CheckCircle2 } from 'lucide-react';
import { Chip, Card } from '@heroui/react';

interface WhereToWatchProps {
  tmdbId: number;
  type: 'movie' | 'tv';
  title?: string;
}

const REGIONS = [
  { code: 'US', label: '🇺🇸 USA' },
  { code: 'IN', label: '🇮🇳 India' },
  { code: 'GB', label: '🇬🇧 UK' },
  { code: 'CA', label: '🇨🇦 Canada' },
  { code: 'AU', label: '🇦🇺 Australia' },
];

export default function WhereToWatch({ tmdbId, type, title }: WhereToWatchProps) {
  const [region, setRegion] = useState('US');
  const [sources, setSources] = useState<WatchmodeSource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetch(`/api/watchmode?tmdbId=${tmdbId}&type=${type}&region=${region}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          setSources(data.sources || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Failed to load Watchmode availability:', err);
          setSources([]);
          setLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [tmdbId, type, region]);

  const subSources = sources.filter((s) => s.type === 'sub');
  const freeSources = sources.filter((s) => s.type === 'free');
  const rentBuySources = sources.filter((s) => s.type === 'rent' || s.type === 'buy');

  return (
    <Card
      variant="transparent"
      className="p-5 md:p-6 border border-zinc-200 dark:border-white/10 bg-zinc-900/90 dark:bg-black/60 backdrop-blur-xl rounded-2xl shadow-2xl space-y-5 text-white transition-colors duration-300"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-700/50 dark:border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0 shadow-inner">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm md:text-base font-bold text-white flex items-center gap-2">
              <span>Where to Stream Legally</span>
              <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400 animate-pulse" />
            </h3>
            <p className="text-xs text-zinc-400 font-medium">Official streaming platforms & digital stores</p>
          </div>
        </div>

        {/* Region Selector Pills */}
        <div className="flex items-center gap-1.5 bg-zinc-800/80 dark:bg-zinc-900/90 p-1.5 rounded-xl border border-zinc-700/60 dark:border-white/10 flex-wrap">
          {REGIONS.map((r) => (
            <button
              key={r.code}
              onClick={() => setRegion(r.code)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 ${
                region === r.code
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 scale-105'
                  : 'text-zinc-300 hover:text-white hover:bg-zinc-700/60'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-6 text-center text-xs text-zinc-400 animate-pulse flex items-center justify-center gap-2 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
          <span>Checking official streaming providers for region ({region})...</span>
        </div>
      ) : sources.length === 0 ? (
        <div className="py-4 text-center text-xs text-zinc-400 font-medium bg-zinc-800/30 rounded-xl border border-zinc-800/50 p-4">
          No legal streaming sources listed for this region ({REGIONS.find((r) => r.code === region)?.label || region}). Try selecting another country above.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Subscription sources */}
          {subSources.length > 0 && (
            <div>
              <span className="text-[10px] text-emerald-400 font-black uppercase tracking-wider block mb-2.5">
                Included with Subscription
              </span>
              <div className="flex flex-wrap gap-2">
                {subSources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_sub_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 hover:border-emerald-400 text-xs font-bold text-emerald-300 hover:text-white transition-all shadow-md hover:scale-[1.02] group"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{source.name}</span>
                    {source.web_url && <ExternalLink className="w-3 h-3 text-emerald-400/70 group-hover:text-white shrink-0" />}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Free sources */}
          {freeSources.length > 0 && (
            <div>
              <span className="text-[10px] text-cyan-400 font-black uppercase tracking-wider block mb-2.5">
                Stream Free (Ad-Supported)
              </span>
              <div className="flex flex-wrap gap-2">
                {freeSources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_free_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-cyan-950/60 border border-cyan-500/40 hover:border-cyan-400 text-xs font-bold text-cyan-300 hover:text-white transition-all shadow-md hover:scale-[1.02] group"
                  >
                    <span>{source.name}</span>
                    {source.web_url && <ExternalLink className="w-3 h-3 text-cyan-400/70 group-hover:text-white shrink-0" />}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Rent/Buy sources */}
          {rentBuySources.length > 0 && (
            <div>
              <span className="text-[10px] text-purple-400 font-black uppercase tracking-wider block mb-2.5">
                Rent / Buy Digital
              </span>
              <div className="flex flex-wrap gap-2">
                {rentBuySources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_${source.type}_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-800/80 border border-zinc-700/60 hover:border-blue-500 text-xs font-semibold text-zinc-200 hover:text-white transition-all shadow-sm group"
                  >
                    <span>{source.name}</span>
                    {source.price ? <span className="text-[10px] text-purple-300 font-bold">${source.price}</span> : null}
                    {source.web_url && <ExternalLink className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white shrink-0" />}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
