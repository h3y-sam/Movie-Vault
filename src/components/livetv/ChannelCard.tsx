'use client';

import { LiveChannel } from '@/types/livetv';
import Image from 'next/image';
import Link from 'next/link';
import { Card, Chip } from '@heroui/react';
import { Play } from 'lucide-react';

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
      <Card variant="transparent" className="group relative p-0 bg-[var(--sv-bg-card)] hover:bg-[var(--sv-bg-card-hover)] rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-2xl border border-[var(--sv-border)] hover:border-[var(--sv-red)]/40 movie-card">
        {/* Logo area */}
        <div className="relative aspect-video bg-[var(--sv-bg-primary)] flex items-center justify-center p-4">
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
            <Chip size="sm" variant="soft" color="danger" className="flex items-center gap-1 px-1.5 py-0.5 bg-[var(--sv-red)] text-white text-[10px] font-bold rounded uppercase tracking-wider shadow">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse inline-block mr-1" />
              LIVE
            </Chip>

            {status && status !== 'untested' && (
              <Chip size="sm" variant="soft" className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-wider shadow ${
                status === 'working' ? 'bg-emerald-600/90 text-emerald-100' : 'bg-zinc-700/90 text-zinc-300'
              }`}>
                <span className={`w-1 h-1 rounded-full inline-block mr-1 ${status === 'working' ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-400'}`} />
                {status === 'working' ? 'Online' : 'Offline'}
              </Chip>
            )}
          </div>

          {/* Stream Provider Type Badge */}
          <div className="absolute top-2 right-2 z-10">
            {channel.sourceType === 'direct' ? (
              <span className="px-1.5 py-0.5 bg-amber-400 text-black text-[9px] font-black rounded shadow uppercase tracking-tight">
                ⚡ DIRECT HD
              </span>
            ) : (
              <span className="px-1.5 py-0.5 bg-white/10 backdrop-blur-md text-gray-300 text-[9px] font-bold rounded border border-white/10 uppercase tracking-tight">
                🌐 IPTV
              </span>
            )}
          </div>

          {/* Play overlay on hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-[var(--sv-red)] flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
            </div>
          </div>
        </div>

        {/* Channel info */}
        <Card.Content className="p-3">
          <p className="text-[var(--sv-text-primary)] font-medium text-sm truncate group-hover:text-white transition-colors">{channel.name}</p>
          <div className="flex items-center justify-between mt-1.5 gap-1.5 flex-wrap">
            <p className="text-[var(--sv-text-muted)] text-xs">{channel.group}</p>
            {channel.country && (
              <Chip size="sm" variant="secondary" className="text-[10px] text-[var(--sv-text-secondary)] bg-[var(--sv-bg-primary)] px-1.5 py-0.5 rounded border border-[var(--sv-border)] font-semibold">
                {COUNTRY_FLAGS[channel.country.toUpperCase()] || '🌍'} {channel.country}
              </Chip>
            )}
          </div>
        </Card.Content>
      </Card>
    </Link>
  );
}
