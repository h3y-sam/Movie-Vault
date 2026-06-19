'use client';

import { LiveChannel } from '@/types/livetv';
import Image from 'next/image';
import Link from 'next/link';

const COUNTRY_FLAGS: Record<string, string> = {
  IN: '🇮🇳',
  US: '🇺🇸',
  GB: '🇬🇧',
  CA: '🇨🇦',
  AU: '🇦🇺',
};

interface ChannelCardProps {
  channel: LiveChannel;
  status?: 'working' | 'broken' | 'untested';
}

export default function ChannelCard({ channel, status }: ChannelCardProps) {
  return (
    <Link href={`/watch-live/${channel.id}`}>
      <div className="group relative bg-sv-card hover:bg-sv-card-hover rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-2xl border border-sv-border hover:border-sv-red/40 movie-card">
        {/* Logo area */}
        <div className="relative aspect-video bg-sv-bg flex items-center justify-center p-4">
          {channel.logo ? (
            <Image
              src={channel.logo}
              alt={channel.name}
              fill
              className="object-contain p-3"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
              unoptimized
            />
          ) : (
            <div className="text-4xl">📺</div>
          )}

          {/* Status badges */}
          <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
            <div className="flex items-center gap-1 px-1.5 py-0.5 bg-sv-red text-white text-[10px] font-bold rounded uppercase tracking-wider shadow">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              LIVE
            </div>
            
            {status && status !== 'untested' && (
              <div className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-wider shadow ${
                status === 'working' ? 'bg-emerald-600/90 text-emerald-100' : 'bg-zinc-700/90 text-zinc-300'
              }`}>
                <span className={`w-1 h-1 rounded-full ${status === 'working' ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-400'}`} />
                {status === 'working' ? 'Online' : 'Offline'}
              </div>
            )}
          </div>

          {/* Play overlay on hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-sv-red flex items-center justify-center shadow-lg">
              <svg className="w-5 h-5 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Channel info */}
        <div className="p-3">
          <p className="text-sv-text font-medium text-sm truncate group-hover:text-white transition-colors">{channel.name}</p>
          <div className="flex items-center justify-between mt-1.5 gap-1.5 flex-wrap">
            <p className="text-sv-text-muted text-xs">{channel.group}</p>
            {channel.country && (
              <span className="text-[10px] text-sv-text-secondary bg-sv-bg px-1.5 py-0.5 rounded border border-sv-border flex items-center gap-1 font-semibold">
                {COUNTRY_FLAGS[channel.country.toUpperCase()] || '🌍'} {channel.country}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
