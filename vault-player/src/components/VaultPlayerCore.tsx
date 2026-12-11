'use client';

import { useState } from 'react';
import { Play, Settings, RefreshCw, Volume2, ShieldCheck, Server } from 'lucide-react';
import { PLAYER_PROVIDERS } from '@/lib/providers';

interface PlayerProps {
  tmdbId: number;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

export default function VaultPlayerCore({ tmdbId, type, season = 1, episode = 1 }: PlayerProps) {
  const [providerIndex, setProviderIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [clickShield, setClickShield] = useState(true);

  const currentProvider = PLAYER_PROVIDERS[providerIndex] || PLAYER_PROVIDERS[0];
  const embedUrl = currentProvider.getUrl(tmdbId, type, season, episode);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden group select-none">

      {/* ── Background Video Iframe ── */}
      <iframe
        key={embedUrl}
        src={embedUrl}
        className="w-full h-full border-0 absolute inset-0 z-10"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        onLoad={() => setIsLoading(false)}
      />

      {/* ── Click Shield Shield Layer ── */}
      {clickShield && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setClickShield(false);
          }}
          className="absolute inset-0 z-20 bg-transparent cursor-pointer"
          title="Click to play"
        />
      )}

      {/* ── Loading Overlay ── */}
      {isLoading && (
        <div className="absolute inset-0 z-30 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-neutral-300">
            Connecting to <span className="text-white font-bold">{currentProvider.name}</span>...
          </p>
        </div>
      )}

      {/* ── Top-Right In-Player Engine Switcher ── */}
      <div className="absolute top-4 right-4 z-40">
        <button
          onClick={() => setShowDrawer(!showDrawer)}
          className="px-3.5 py-1.5 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 backdrop-blur-xl text-white text-xs font-bold flex items-center gap-2 transition-all shadow-lg cursor-pointer"
        >
          <Server className="w-3.5 h-3.5 text-red-500" />
          <span>{currentProvider.name}</span>
          <Settings className="w-3.5 h-3.5 text-neutral-400" />
        </button>
      </div>

      {/* ── Engine Drawer Overlay ── */}
      {showDrawer && (
        <div className="absolute top-14 right-4 z-50 w-72 bg-neutral-900/95 border border-white/10 rounded-2xl p-4 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-neutral-300">Select Stream Server</h3>
            <button
              onClick={() => setShowDrawer(false)}
              className="text-neutral-400 hover:text-white text-xs font-bold px-2 py-0.5"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {PLAYER_PROVIDERS.map((p, idx) => {
              const isActive = idx === providerIndex;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setProviderIndex(idx);
                    setIsLoading(true);
                    setShowDrawer(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                    isActive
                      ? 'bg-red-600 text-white font-extrabold shadow-md shadow-red-600/30'
                      : 'bg-white/5 hover:bg-white/10 text-neutral-300'
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-[10px] opacity-75">{p.languages.join(', ')}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
