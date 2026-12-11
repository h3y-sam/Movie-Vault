'use client';

import { useState, useEffect } from 'react';
import NativeStreamPlayer from '@/components/NativeStreamPlayer';
import VaultPlayerCore from '@/components/VaultPlayerCore';
import { Code, Check, Copy, ExternalLink, Server, Play } from 'lucide-react';

export default function HomePage() {
  const [tmdbId, setTmdbId] = useState('550');
  const [type, setType] = useState<'movie' | 'tv'>('movie');
  const [season, setSeason] = useState('1');
  const [episode, setEpisode] = useState('1');
  const [copied, setCopied] = useState(false);
  const [streams, setStreams] = useState<any[]>([]);

  const activeId = parseInt(tmdbId, 10) || 550;
  const embedUrl = `http://localhost:3001/embed/${type}/${activeId}${type === 'tv' ? `?s=${season}&e=${episode}` : ''}`;
  const iframeSnippet = `<iframe src="${embedUrl}" width="100%" height="500" frameborder="0" allowfullscreen></iframe>`;

  useEffect(() => {
    async function loadStreams() {
      try {
        const res = await fetch(`/api/v1/stream/resolve?id=${activeId}&type=${type}&s=${season}&e=${episode}`);
        if (res.ok) {
          const data = await res.json();
          setStreams(data.streams || []);
        }
      } catch (e) {
        console.error('Failed to load streams:', e);
      }
    }
    loadStreams();
  }, [activeId, type, season, episode]);

  const copyCode = () => {
    navigator.clipboard.writeText(iframeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentStream = streams[0] || {
    streamUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    name: 'Vault-CDN Self-Hosted Node 1',
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-6 md:p-12 font-sans max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-6 mb-8">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-600 inline-block animate-pulse" />
            Vault-PrivateStream Server
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Independent Native HLS & HTML5 Video Delivery Engine. (Zero 3rd-Party Relying)
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setType('movie');
              setTmdbId('550');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              tmdbId === '550' ? 'bg-red-600 text-white' : 'bg-white/5 text-neutral-400 hover:bg-white/10'
            }`}
          >
            Fight Club (#550)
          </button>
          <button
            onClick={() => {
              setType('movie');
              setTmdbId('27205');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              tmdbId === '27205' ? 'bg-red-600 text-white' : 'bg-white/5 text-neutral-400 hover:bg-white/10'
            }`}
          >
            Inception (#27205)
          </button>
          <button
            onClick={() => {
              setType('movie');
              setTmdbId('157336');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              tmdbId === '157336' ? 'bg-red-600 text-white' : 'bg-white/5 text-neutral-400 hover:bg-white/10'
            }`}
          >
            Interstellar (#157336)
          </button>
        </div>
      </div>

      {/* Input Controls & Instant Play */}
      <div className="bg-neutral-900/80 p-5 rounded-2xl border border-white/10 mb-8 shadow-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // Forces reload of current ID
            const activeId = parseInt(tmdbId, 10) || 550;
            window.location.href = `http://localhost:3001/embed/${type}/${activeId}${type === 'tv' ? `?s=${season}&e=${episode}` : ''}`;
          }}
          className="flex flex-col md:flex-row items-end gap-4"
        >
          <div className="w-full md:w-32">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase mb-1">Content Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'movie' | 'tv')}
              className="w-full bg-neutral-800 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold outline-none cursor-pointer text-white"
            >
              <option value="movie">Movie</option>
              <option value="tv">TV Series</option>
            </select>
          </div>

          <div className="flex-1 w-full">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase mb-1">TMDB Movie / TV Series ID</label>
            <input
              type="number"
              value={tmdbId}
              onChange={(e) => setTmdbId(e.target.value)}
              placeholder="Enter TMDB ID (e.g. 550, 27205, 157336)"
              className="w-full bg-neutral-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-red-500 transition-colors text-white"
            />
          </div>

          {type === 'tv' && (
            <>
              <div className="w-full md:w-24">
                <label className="block text-[10px] font-bold text-neutral-400 uppercase mb-1">Season</label>
                <input
                  type="number"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full bg-neutral-800 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold outline-none text-white"
                />
              </div>
              <div className="w-full md:w-24">
                <label className="block text-[10px] font-bold text-neutral-400 uppercase mb-1">Episode</label>
                <input
                  type="number"
                  value={episode}
                  onChange={(e) => setEpisode(e.target.value)}
                  className="w-full bg-neutral-800 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold outline-none text-white"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full md:w-auto bg-red-600 hover:bg-red-700 active:scale-95 text-white font-extrabold text-xs px-7 py-3 rounded-xl shadow-lg shadow-red-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
          >
            <Play className="w-4 h-4 fill-white" />
            Play Movie Now
          </button>
        </form>
      </div>

      {/* Live Preview Screen */}
      <div className="mb-8">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-400 mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-red-500" /> Live Self-Hosted Player
          </span>
          <a
            href={embedUrl}
            target="_blank"
            rel="noreferrer"
            className="text-red-500 hover:text-red-400 text-xs flex items-center gap-1 font-semibold"
          >
            Open Standalone <ExternalLink className="w-3 h-3" />
          </a>
        </h2>

        <div className="w-full aspect-video rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black relative">
          <VaultPlayerCore
            key={`${activeId}-${type}-${season}-${episode}`}
            tmdbId={activeId}
            type={type}
            season={parseInt(season, 10) || 1}
            episode={parseInt(episode, 10) || 1}
          />
        </div>
      </div>

      {/* Embed Code */}
      <div className="bg-neutral-900/60 border border-white/5 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold text-neutral-300 flex items-center gap-2">
            <Code className="w-4 h-4 text-red-500" />
            HTML Embed Code (Zero 3rd-Party Ad/Embed Dependency)
          </h3>
          <button
            onClick={copyCode}
            className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy Snippet'}
          </button>
        </div>
        <pre className="bg-black p-3.5 rounded-xl text-xs font-mono text-neutral-300 overflow-x-auto border border-white/5">
          {iframeSnippet}
        </pre>
      </div>
    </div>
  );
}
