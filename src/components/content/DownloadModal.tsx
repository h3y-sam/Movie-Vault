'use client';

import { Download } from 'lucide-react';

interface DownloadModalProps {
  title: string;
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  season?: number;
  episode?: number;
  triggerText?: string;
  triggerClassName?: string;
  variant?: 'button' | 'banner';
}

export default function DownloadModal({
  title,
  mediaType,
  tmdbId,
  season = 1,
  episode = 1,
  triggerText = 'Download',
  triggerClassName,
}: DownloadModalProps) {
  const params = new URLSearchParams({
    title,
    type: mediaType,
    tmdbId: String(tmdbId),
    season: String(season),
    episode: String(episode),
  });

  return (
    <a
      href={`/api/media/download?${params.toString()}`}
      className={triggerClassName || 'inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20'}
      aria-label={`Resolve ${title} download through the MovieBox backend`}
    >
      <Download className="h-4 w-4" />
      {triggerText}
    </a>
  );
}
