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
    <Card variant="transparent" className="p-5 border dark:border-white/10 border-gray-200 dark:bg-gradient-to-b dark:from-white/[0.04] dark:to-transparent bg-white rounded-2xl shadow-xl space-y-4 text-gray-900 dark:text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b dark:border-white/10 border-gray-200 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-500 dark:text-blue-400">
            <Tv className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold dark:text-white text-gray-900 flex items-center gap-1.5">
              <span>Where to Stream Legally</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
            </h3>
            <p className="text-[11px] dark:text-[var(--sv-text-muted)] text-gray-600 font-medium">Official streaming platforms & digital stores</p>
          </div>
        </div>

        {/* Region selector */}
        <div className="flex items-center gap-1 dark:bg-black/40 bg-gray-100 p-1 rounded-xl border dark:border-white/10 border-gray-200 flex-wrap">
          {REGIONS.map((r) => (
            <button
              key={r.code}
              onClick={() => setRegion(r.code)}
              className={`px-2 py-1 text-xs font-bold rounded-lg transition-all ${region === r.code
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'dark:text-white/60 text-gray-700 hover:text-blue-600 dark:hover:text-white dark:hover:bg-white/10 hover:bg-gray-200'
                }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-4 text-center text-xs dark:text-white/50 text-gray-600 animate-pulse flex items-center justify-center gap-2">
          <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
          <span>Checking official streaming providers...</span>
        </div>
      ) : sources.length === 0 ? (
        <div className="py-3 text-center text-xs dark:text-white/40 text-gray-600 font-medium">
          No legal streaming sources listed for this region ({REGIONS.find((r) => r.code === region)?.label || region}). Try selecting another region above.
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Subscription sources */}
          {subSources.length > 0 && (
            <div>
              <span className="text-[10px] dark:text-emerald-400 text-emerald-700 font-black uppercase tracking-wider block mb-2">
                Included with Subscription
              </span>
              <div className="flex flex-wrap gap-2">
                {subSources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_sub_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl dark:bg-emerald-950/40 bg-emerald-50 border dark:border-emerald-500/30 border-emerald-300 hover:border-emerald-500 text-xs font-bold dark:text-emerald-300 text-emerald-800 dark:hover:text-white hover:text-emerald-950 transition-all shadow-sm group"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>{source.name}</span>
                    {source.web_url && <ExternalLink className="w-3 h-3 text-emerald-600 shrink-0" />}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Free sources */}
          {freeSources.length > 0 && (
            <div>
              <span className="text-[10px] dark:text-cyan-400 text-cyan-700 font-black uppercase tracking-wider block mb-2">
                Stream Free (Ad-Supported)
              </span>
              <div className="flex flex-wrap gap-2">
                {freeSources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_free_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl dark:bg-cyan-950/40 bg-cyan-50 border dark:border-cyan-500/30 border-cyan-300 hover:border-cyan-500 text-xs font-bold dark:text-cyan-300 text-cyan-800 dark:hover:text-white hover:text-cyan-950 transition-all shadow-sm group"
                  >
                    <span>{source.name}</span>
                    {source.web_url && <ExternalLink className="w-3 h-3 text-cyan-600 shrink-0" />}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Rent/Buy sources */}
          {rentBuySources.length > 0 && (
            <div>
              <span className="text-[10px] dark:text-purple-400 text-purple-700 font-black uppercase tracking-wider block mb-2">
                Rent / Buy Digital
              </span>
              <div className="flex flex-wrap gap-2">
                {rentBuySources.map((source, idx) => (
                  <a
                    key={`${source.source_id}_${source.name}_${source.type}_${idx}`}
                    href={source.web_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl dark:bg-white/5 bg-gray-100 border dark:border-white/10 border-gray-200 hover:border-blue-500 text-xs font-semibold dark:text-white/80 text-gray-800 dark:hover:text-white hover:text-blue-600 transition-all group"
                  >
                    <span>{source.name}</span>
                    {source.price ? <span className="text-[10px] dark:text-purple-300 text-purple-700 font-bold">${source.price}</span> : null}
                    {source.web_url && <ExternalLink className="w-3 h-3 text-gray-400 shrink-0" />}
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
