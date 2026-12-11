'use client';

import { use, useState, useEffect } from 'react';
import VaultPlayerCore from '@/components/VaultPlayerCore';

interface EmbedParams {
  params: { type: string; id: string } | Promise<{ type: string; id: string }>;
  searchParams: { s?: string; e?: string } | Promise<{ s?: string; e?: string }>;
}

export default function EmbedPage({ params, searchParams }: EmbedParams) {
  const rawParams = params as any;
  const rawSearchParams = searchParams as any;

  const resolvedParams = typeof rawParams?.then === 'function' ? use(params as Promise<{ type: string; id: string }>) : rawParams;
  const resolvedSearchParams = typeof rawSearchParams?.then === 'function' ? use(searchParams as Promise<{ s?: string; e?: string }>) : rawSearchParams;

  const type = (resolvedParams?.type === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv';
  const tmdbId = parseInt(resolvedParams?.id || '550', 10);
  const season = parseInt(resolvedSearchParams?.s || '1', 10);
  const episode = parseInt(resolvedSearchParams?.e || '1', 10);

  if (isNaN(tmdbId)) {
    return (
      <div className="w-screen h-screen bg-black flex items-center justify-center text-red-500 font-bold text-sm">
        Invalid TMDB ID specified.
      </div>
    );
  }

  return (
    <main className="w-screen h-screen bg-black overflow-hidden m-0 p-0">
      <VaultPlayerCore
        key={`${tmdbId}-${type}-${season}-${episode}`}
        tmdbId={tmdbId}
        type={type}
        season={season}
        episode={episode}
      />
    </main>
  );
}
