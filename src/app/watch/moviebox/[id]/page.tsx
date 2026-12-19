'use client';

import { Suspense, use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Star } from 'lucide-react';
import MovieBoxPlayer from '@/components/player/MovieBoxPlayer';
import { EMBED_FALLBACK_PROVIDERS, getEmbedProvider } from '@/lib/embedProviders';
import { tmdb } from '@/lib/tmdb';
import {
  getMovieBoxDetail,
  MovieBoxItem,
  movieBoxMediaType,
  movieBoxTypeLabel,
} from '@/lib/movieboxClient';

interface MovieBoxWatchPageProps {
  params: Promise<{ id: string }>;
}

function MovieBoxWatchContent({ params }: MovieBoxWatchPageProps) {
  const { id } = use(params);
  const subjectId = decodeURIComponent(id);
  const searchParams = useSearchParams();

  const [detail, setDetail] = useState<MovieBoxItem | null>(null);
  const [season, setSeason] = useState(() => Number(searchParams.get('season')) || 1);
  const [episode, setEpisode] = useState(() => Number(searchParams.get('episode')) || 1);
  const [error, setError] = useState('');
  const [playbackSource, setPlaybackSource] = useState<'moviebox' | string>('moviebox');
  const [tmdbId, setTmdbId] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    getMovieBoxDetail(subjectId, controller.signal)
      .then((item) => {
        if (active) setDetail(item);
      })
      .catch((cause) => {
        if (active && !controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not load this title from MovieBox.');
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [subjectId]);

  useEffect(() => {
    if (!detail?.title) return;
    let active = true;
    const expectedType = movieBoxMediaType(detail) === 'tv' ? 'tv' : 'movie';
    const y = String(detail?.releaseTime || '').match(/\d{4}/)?.[0];
    tmdb
      .search(detail.title)
      .then((res) => {
        if (!active) return;
        const results = (res?.results || []).filter((item: any) => item.media_type === expectedType || (expectedType === 'movie' ? 'title' in item : 'name' in item));
        const match = results.find((item: any) => {
          const date = String(item.release_date || item.first_air_date || '');
          return !y || date.startsWith(y);
        }) || results[0];
        if (match?.id) setTmdbId(Number(match.id));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [detail]);

  const rawType = Number(detail?.subjectType);
  const inferredType = (searchParams.get('type') || '').toLowerCase();
  const mediaType = detail ? movieBoxMediaType(detail) : (inferredType === 'tv' || inferredType === 'series' ? 'tv' : 'movie');
  const isShowLike = mediaType === 'tv' || rawType === 7 || rawType === 2 || (((detail as any)?.seasons?.length || 0) > 0) || inferredType === 'tv' || inferredType === 'series';
  const title = detail?.title || 'MovieBox title';
  const poster = detail?.poster || detail?.cover;
  const year = String(detail?.releaseTime || '').match(/\d{4}/)?.[0];
  const score = Number(detail?.score);

  const initialItem = useMemo<MovieBoxItem | undefined>(() => {
    if (!detail) return undefined;
    return {
      ...detail,
      subjectId: String(detail.subjectId || detail.id || subjectId),
      id: String(detail.id || detail.subjectId || subjectId),
      title,
    };
  }, [detail, subjectId, title]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[var(--sv-bg-primary)] pb-20 text-white">
      <div className="mx-auto w-full max-w-6xl px-4 pt-[calc(var(--sv-navbar-height)+2rem)] md:px-6">
        <div className="mb-6 flex items-center gap-3">
          <Link
            href="/browse"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/10"
            aria-label="Back to browse"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-black tracking-tight md:text-3xl">{title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--sv-text-muted)]">
              {detail && <span>{movieBoxTypeLabel(detail)}</span>}
              {year && <span>• {year}</span>}
              {detail?.runtime && <span>• {detail.runtime}</span>}
              {Number.isFinite(score) && score > 0 && (
                <span className="inline-flex items-center gap-1 font-bold text-[var(--sv-gold)]">
                  <Star className="h-3 w-3 fill-current" /> {score.toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm font-semibold text-amber-200">
            {error}. The player below will still try to resolve the stream directly from MovieBox.
          </div>
        )}

        <div className="relative z-10 aspect-video w-full overflow-hidden rounded-2xl border border-white/10 md:rounded-3xl">
          {playbackSource === 'moviebox' || !tmdbId ? (
            <MovieBoxPlayer
              key={`${subjectId}-${season}-${episode}`}
              tmdbId={tmdbId || 0}
              subjectId={subjectId}
              initialItem={initialItem}
              title={title}
              mediaType={isShowLike ? 'tv' : 'movie'}
              year={year ? Number(year) : undefined}
              season={season}
              episode={episode}
              poster={poster}
              onSeasonChange={isShowLike ? setSeason : undefined}
              onEpisodeChange={isShowLike ? setEpisode : undefined}
            />
          ) : (
            <iframe
              key={`${playbackSource}-${tmdbId}-${season}-${episode}`}
              src={(mediaType === 'tv'
                ? getEmbedProvider(playbackSource)?.tvUrl(tmdbId, season, episode)
                : getEmbedProvider(playbackSource)?.movieUrl(tmdbId)) || ''}
              className="absolute inset-0 h-full w-full bg-black"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              title={`${title} - ${getEmbedProvider(playbackSource)?.name || 'Embed server'}`}
            />
          )}
        </div>

        {tmdbId && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/40">Source</span>
            <button
              onClick={() => setPlaybackSource('moviebox')}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${playbackSource === 'moviebox' ? 'border-red-500/60 bg-red-600/20 text-white' : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white'}`}
            >
              MovieBox (Local)
            </button>
            {EMBED_FALLBACK_PROVIDERS.map((provider) => (
              <button
                key={provider.id}
                onClick={() => setPlaybackSource(provider.id)}
                className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${playbackSource === provider.id ? 'border-red-500/60 bg-red-600/20 text-white' : 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08] hover:text-white'}`}
                title={provider.note}
              >
                {provider.name}
              </button>
            ))}
          </div>
        )}

        {mediaType === 'tv' && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <label className="text-xs font-bold text-white/70">
              Season
              <input
                type="number"
                min={1}
                value={season}
                onChange={(event) => setSeason(Math.max(1, Number(event.target.value) || 1))}
                className="ml-2 w-20 rounded-lg border border-white/15 bg-zinc-900 px-2 py-1.5 text-white"
              />
            </label>
            <label className="text-xs font-bold text-white/70">
              Episode
              <input
                type="number"
                min={1}
                value={episode}
                onChange={(event) => setEpisode(Math.max(1, Number(event.target.value) || 1))}
                className="ml-2 w-20 rounded-lg border border-white/15 bg-zinc-900 px-2 py-1.5 text-white"
              />
            </label>
          </div>
        )}

        {detail?.description && (
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-[var(--sv-text-secondary)]">
            {detail.description}
          </p>
        )}
      </div>
    </main>
  );
}

export default function MovieBoxWatchPage(props: MovieBoxWatchPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[var(--sv-bg-primary)] text-white">
          <p className="text-sm font-bold">Loading player…</p>
        </main>
      }
    >
      <MovieBoxWatchContent {...props} />
    </Suspense>
  );
}
