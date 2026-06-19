'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { LiveChannel } from '@/types/livetv';
import HLSPlayer from '@/components/livetv/HLSPlayer';
import ChannelCard from '@/components/livetv/ChannelCard';
import Link from 'next/link';

export default function WatchLivePage() {
  const { channelId } = useParams<{ channelId: string }>();
  const router = useRouter();
  const [channel, setChannel] = useState<LiveChannel | null>(null);
  const [related, setRelated] = useState<LiveChannel[]>([]);
  const [loading, setLoading] = useState(true);
  const [streamError, setStreamError] = useState(false);

  useEffect(() => {
    fetch('/api/livetv')
      .then(r => r.json())
      .then(data => {
        const all: LiveChannel[] = data.channels || [];
        const found = all.find(ch => ch.id === channelId);
        if (!found) {
          router.push('/livetv');
          return;
        }
        setChannel(found);
        // Related: same category, different channel, max 12
        setRelated(
          all.filter(ch => ch.group === found.group && ch.id !== found.id).slice(0, 12)
        );
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [channelId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-sv-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-14 h-14 border-[3px] border-sv-red/30 rounded-full" />
          <div className="absolute inset-0 w-14 h-14 border-[3px] border-sv-red border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (!channel) return null;

  return (
    <main className="min-h-screen bg-[#0b0b0f] text-sv-text pb-10 md:pb-16 pt-20 md:pt-28">
      <div className="max-w-7xl mx-auto px-4 md:px-10">
        {/* Back button */}
        <Link
          href="/livetv"
          className="inline-flex items-center gap-2 text-sv-text-secondary hover:text-sv-text mb-4 md:mb-6 text-sm transition-colors group"
        >
          <svg
            className="w-4 h-4 transition-transform group-hover:-translate-x-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Live TV
        </Link>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 lg:gap-8">
          {/* Player column */}
          <div className="xl:col-span-2 space-y-4 animate-fade-in-up">
            {/* HLS Player */}
            <HLSPlayer
              channel={channel}
              onError={() => setStreamError(true)}
            />

            {/* Channel info bar */}
            <div className="flex items-center gap-3 md:gap-4 p-3 md:p-4 bg-sv-card rounded-xl border border-sv-border">
              {channel.logo && (
                <div className="relative w-10 h-10 md:w-12 md:h-12 flex-shrink-0 rounded-lg bg-sv-bg overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={channel.logo}
                    alt={channel.name}
                    className="w-full h-full object-contain p-1"
                    onError={e => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                  />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h1 className="text-lg md:text-xl font-bold text-sv-text truncate">{channel.name}</h1>
                <div className="flex items-center gap-1.5 md:gap-2 mt-1.5 flex-wrap">
                  <span className="px-1.5 md:px-2 py-0.5 bg-sv-red/15 text-sv-red text-[10px] md:text-xs rounded border border-sv-red/20 font-medium">
                    {channel.group}
                  </span>
                  <span className="px-1.5 md:px-2 py-0.5 bg-sv-elevated text-sv-text-secondary text-[10px] md:text-xs rounded">
                    {channel.language}
                  </span>
                  <span className="flex items-center gap-1 px-1.5 md:px-2 py-0.5 bg-sv-red text-white text-[9px] md:text-[10px] font-bold rounded uppercase tracking-wider">
                    <span className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                </div>
              </div>
            </div>

            {/* Stream error info */}
            {streamError && (
              <div className="p-4 bg-amber-950/40 border border-amber-800/40 rounded-xl">
                <p className="text-amber-200 text-sm font-medium">Stream unavailable?</p>
                <p className="text-amber-400/80 text-xs mt-1">
                  This stream may be temporarily offline or geo-restricted. Try another channel or retry in a few minutes.
                </p>
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={() => {
                      setStreamError(false);
                      window.location.reload();
                    }}
                    className="px-3 py-1.5 bg-amber-600 text-white text-xs rounded hover:bg-amber-700 transition-colors font-medium"
                  >
                    Retry
                  </button>
                  <Link
                    href="/livetv"
                    className="px-3 py-1.5 bg-sv-card text-sv-text text-xs rounded hover:bg-sv-card-hover transition-colors border border-sv-border font-medium"
                  >
                    Browse Channels
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Related channels sidebar */}
          <div className="animate-fade-in mt-2 xl:mt-0">
            <h2 className="text-base md:text-lg font-semibold text-sv-text mb-3 md:mb-4 flex items-center gap-2">
              <span>More {channel.group} Channels</span>
              {related.length > 0 && (
                <span className="text-xs text-sv-text-muted bg-sv-elevated px-2 py-0.5 rounded-full font-normal">
                  {related.length}
                </span>
              )}
            </h2>
            {related.length === 0 ? (
              <p className="text-sv-text-muted text-sm">No other channels in this category.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-2 gap-3">
                {related.map(ch => (
                  <ChannelCard key={ch.id} channel={ch} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
