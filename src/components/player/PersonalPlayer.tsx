'use client';

import React, { useRef, useState } from 'react';
import { Loader2, AlertCircle, Zap, Sparkles, Languages, Maximize, Minimize } from 'lucide-react';
import { Button } from '@heroui/react';

interface ServerOption {
  id: string;
  name: string;
  url: string;
  languages?: string[];
}

interface PersonalPlayerProps {
  // Embed URL for the iframe
  embedUrl: string;
  // Title of the content
  title: string;
  // Name of the currently active server
  serverName: string;
  // Callback when iframe finishes loading
  onIframeLoad: () => void;
  // Whether the loading overlay is active
  iframeLoading: boolean;
  // Dismiss the loading overlay manually
  onDismissLoading: () => void;
  // Whether the server failover warning banner is visible
  serverFailoverWarning: boolean;
  // Dismiss the failover warning
  onDismissFailover: () => void;
  // Switch to next working server
  onSwitchServer: () => void;
  // Whether the click-shield (anti-ad-redirect layer) is active
  clickShieldActive: boolean;
  // Ref forwarded from the parent for the click shield div
  clickShieldRef: React.RefObject<HTMLDivElement | null>;
  // Callback to deactivate click shield on first click
  onDeactivateClickShield: () => void;
  // All available streaming servers for the drawer
  availableServers: ServerOption[];
  // Handler when user picks a server in the drawer
  onSelectServer: (url: string, name: string) => void;
}

export function PersonalPlayer({
  embedUrl,
  title,
  serverName,
  onIframeLoad,
  iframeLoading,
  onDismissLoading,
  serverFailoverWarning,
  onDismissFailover,
  onSwitchServer,
  clickShieldActive,
  clickShieldRef,
  onDeactivateClickShield,
  availableServers,
  onSelectServer,
}: PersonalPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showServerMenu, setShowServerMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-transparent group">

      {/* ── Loading Overlay ────────────────────────────────────────── */}
      {iframeLoading && (
        <div
          onClick={onDismissLoading}
          className="absolute inset-0 bg-[#0b0b0f]/95 flex flex-col items-center justify-center z-10 p-4 text-center cursor-pointer backdrop-blur-sm"
          title="Click to dismiss"
        >
          {/* Pulsing ring animation */}
          <div className="relative mb-5">
            <div className="w-16 h-16 rounded-full border-2 border-[var(--sv-red)]/20 animate-ping absolute inset-0" />
            <div className="w-16 h-16 rounded-full border border-[var(--sv-red)]/40 flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-[var(--sv-red)] animate-spin" />
            </div>
          </div>

          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[var(--sv-red)]" />
            <p className="text-sm text-white font-bold tracking-wide">Resolving stream link...</p>
          </div>
          <p className="text-xs text-neutral-400 font-medium mb-5">Engine: <span className="text-white font-semibold">{serverName}</span></p>

          <div className="px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col items-center gap-2 text-xs font-bold text-amber-300 shadow-lg max-w-sm w-full">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>If video is missing, slow, or fails:</span>
            </div>
            <Button
              size="sm"
              onPress={onSwitchServer}
              className="mt-1 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-black font-extrabold text-[11px] px-4 py-1.5 rounded-xl shadow-md flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 fill-black text-black" />
              ⚡ Try Next Working Server
            </Button>
          </div>
        </div>
      )}

      {/* ── Server Failover Warning Banner ────────────────────────── */}
      {serverFailoverWarning && !iframeLoading && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 bg-black/85 border border-amber-500/50 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-2xl flex items-center gap-3 text-xs text-amber-300 font-bold animate-bounce">
          <span className="flex items-center gap-1 text-[11px]">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400" /> Slow or missing media?
          </span>
          <Button
            size="sm"
            onPress={onSwitchServer}
            className="bg-amber-500 text-black font-black text-[10px] px-2.5 py-0.5 rounded-lg hover:bg-amber-400"
          >
            ⚡ Switch Server
          </Button>
          <button onClick={onDismissFailover} className="text-gray-400 hover:text-white text-xs ml-1">✕</button>
        </div>
      )}

      {/* ── Anti-Ad Click Shield ───────────────────────────────────── */}
      {clickShieldActive && !iframeLoading && (
        <div
          ref={clickShieldRef}
          className="absolute inset-0 z-20 cursor-pointer"
          style={{ background: 'transparent' }}
          title="Click to start player"
          onClick={(e) => { e.stopPropagation(); onDeactivateClickShield(); }}
        />
      )}

      {/* ── The Main Iframe ────────────────────────────────────────── */}
      <iframe
        src={embedUrl}
        className="w-full h-full border-none absolute inset-0"
        allowFullScreen
        referrerPolicy="no-referrer"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        onLoad={onIframeLoad}
      />

      {/* ── Ad-zone Ghost Border Shields ───────────────────────────── */}
      {!iframeLoading && (
        <>
          <div className="absolute top-0 left-0 right-0 h-10 z-30" style={{ pointerEvents: 'all' }}
            onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
          <div className="absolute bottom-0 left-0 right-0 h-10 z-30" style={{ pointerEvents: 'all' }}
            onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
          <div className="absolute top-10 bottom-10 left-0 w-8 z-30" style={{ pointerEvents: 'all' }}
            onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
          <div className="absolute top-10 bottom-10 right-0 w-8 z-30" style={{ pointerEvents: 'all' }}
            onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} />
        </>
      )}

      {/* ── Always-Visible Server Engine Badge (top-right corner) ── */}
      {!iframeLoading && (
        <div className="absolute top-3 right-3 z-[35] flex items-center gap-2">
          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            className="text-white/70 hover:text-white p-1.5 bg-black/50 hover:bg-black/80 backdrop-blur-md rounded-lg border border-white/10 transition-colors"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          </button>

          {/* Server Switcher Pill */}
          <div className="relative">
            <button
              onClick={() => setShowServerMenu((v) => !v)}
              className="flex items-center gap-1.5 bg-black/70 hover:bg-black/90 backdrop-blur-md border border-white/15 px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-white transition-colors shadow-lg"
            >
              <Sparkles className="w-3 h-3 text-[var(--sv-red)]" />
              <span className="truncate max-w-[110px]">{serverName}</span>
              <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
            </button>

            {showServerMenu && (
              <div className="absolute right-0 mt-1.5 w-64 bg-neutral-950/98 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
                <div className="px-3 py-2.5 border-b border-white/[0.08] flex items-center gap-2">
                  <Languages className="w-3.5 h-3.5 text-[var(--sv-red)]" />
                  <span className="text-[11px] font-black text-white uppercase tracking-wider">Streaming Engine</span>
                </div>
                <div className="max-h-72 overflow-y-auto py-1.5 px-1.5 space-y-0.5 custom-scrollbar">
                  {availableServers.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { onSelectServer(s.url, s.name); setShowServerMenu(false); }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center justify-between gap-2 transition-colors ${
                        s.name === serverName
                          ? 'bg-[var(--sv-red)] text-white font-black'
                          : 'text-neutral-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      <span className="truncate">{s.name}</span>
                      {s.languages && s.languages.length > 0 && (
                        <span className={`text-[9px] font-bold shrink-0 px-1.5 py-0.5 rounded-md ${
                          s.name === serverName ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-neutral-400'
                        }`}>
                          {s.languages.join(' · ')}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
