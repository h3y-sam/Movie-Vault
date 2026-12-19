export interface MovieBoxItem {
  subjectId?: string;
  id?: string;
  title?: string;
  subjectType?: number | string;
  releaseTime?: string | number;
  runtime?: string | null;
  cover?: string;
  poster?: string;
  score?: string | number;
  description?: string;
}

export interface MovieBoxHomeSection {
  title: string;
  type?: string | number;
  items: MovieBoxItem[];
}

export interface MovieBoxSubtitle {
  id?: string;
  lan?: string;
  lanName?: string;
  url?: string;
  format?: string;
}

export interface MovieBoxStream {
  url: string;
  cookie?: string;
  referer?: string;
  duration?: number;
  quality?: string;
  qualityList?: string[];
  subtitles?: MovieBoxSubtitle[];
  isHevc?: boolean;
  isHls?: boolean;
  streamId?: string | number;
}

export const MOVIEBOX_API_BASE = (
  process.env.NEXT_PUBLIC_MOVIEBOX_API_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

function parseJsonSafe<T>(text: string): T {
  // MovieBox IDs are 64-bit integers; JS JSON.parse loses precision (>2^53).
  // Quote big integer tokens so they survive as strings.
  const safe = text.replace(/([:\[,]\s*)(-?\d{16,})(?=\s*[\],}])/g, '$1"$2"');
  return JSON.parse(safe) as T;
}

async function fetchJsonSafe<T>(response: Response): Promise<T> {
  return parseJsonSafe<T>(await response.text());
}

export async function searchMovieBox(query: string, signal?: AbortSignal): Promise<MovieBoxItem[]> {
  const url = new URL(`${MOVIEBOX_API_BASE}/search`);
  url.searchParams.set('q', query);

  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) throw new Error(`MovieBox search failed (${response.status})`);

  const payload = await fetchJsonSafe<any>(response);
  const items = payload?.data?.items ?? payload?.items ?? [];
  if (!Array.isArray(items)) throw new Error('MovieBox returned an unexpected search response');
  return items;
}

export async function getMovieBoxDetail(
  subjectId: string,
  signal?: AbortSignal,
): Promise<MovieBoxItem> {
  const response = await fetch(`${MOVIEBOX_API_BASE}/detail/${encodeURIComponent(subjectId)}`, {
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error(`MovieBox detail request failed (${response.status})`);

  const payload = await fetchJsonSafe<any>(response);
  const item = payload?.data ?? payload;
  if (!item || typeof item !== 'object') throw new Error('MovieBox returned an invalid detail response');
  return item as MovieBoxItem;
}

export async function getMovieBoxStream(
  subjectId: string,
  season: number,
  episode: number,
  quality: string,
  signal?: AbortSignal,
): Promise<MovieBoxStream> {
  const url = new URL(`${MOVIEBOX_API_BASE}/stream/${encodeURIComponent(subjectId)}`);
  url.searchParams.set('season', String(season));
  url.searchParams.set('episode', String(episode));
  url.searchParams.set('quality', quality.toLowerCase());

  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) {
    const payload = await response.text().then((t) => parseJsonSafe<any>(t)).catch(() => null);
    throw new Error(payload?.detail || `MovieBox could not resolve this stream (${response.status})`);
  }

  const payload = await fetchJsonSafe<any>(response);
  if (!payload?.url) throw new Error('MovieBox did not return a playable media URL');
  return payload as MovieBoxStream;
}

export function buildMovieBoxPlaybackUrl(
  subjectId: string,
  stream: MovieBoxStream,
  season: number,
  episode: number,
  quality: string,
): string {
  const upstream = stream.url.toLowerCase();
  const needsTranscode = Boolean(
    stream.isHevc ||
    /\.mpd(?:$|\?)/i.test(stream.url) ||
    /h265|x265|hev1|h\.265|hevc/i.test(upstream),
  );

  if (needsTranscode) {
    const url = new URL(`${MOVIEBOX_API_BASE}/play-compat-hls/${encodeURIComponent(subjectId)}/playlist.m3u8`);
    url.searchParams.set('season', String(season));
    url.searchParams.set('episode', String(episode));
    url.searchParams.set('quality', quality.toLowerCase());
    if (stream.streamId) url.searchParams.set('resource_id', String(stream.streamId));
    return url.toString();
  }

  const url = new URL(`${MOVIEBOX_API_BASE}/proxy-media`);
  url.searchParams.set('url', stream.url);
  if (stream.cookie) url.searchParams.set('cookie', stream.cookie);
  if (stream.referer) url.searchParams.set('referer', stream.referer);
  return url.toString();
}

export function rankMovieBoxResults(
  items: MovieBoxItem[],
  title: string,
  mediaType: 'movie' | 'tv',
  year?: number,
): MovieBoxItem[] {
  const normalize = (value: string) => value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  const wanted = normalize(title);
  const expectedType = mediaType === 'tv' ? 2 : 1;

  const ranked = items
    .filter((item) => item.subjectId || item.id)
    .filter((item) => !item.subjectType || Number(item.subjectType) === expectedType)
    .map((item) => {
      const rawTitle = item.title || '';
      const normalizedTitle = normalize(rawTitle);
      let score = normalizedTitle === wanted ? 100 : 0;
      if (!score && normalizedTitle && wanted) {
        if (normalizedTitle.startsWith(wanted) || wanted.startsWith(normalizedTitle)) score = 75;
        else if (normalizedTitle.includes(wanted) || wanted.includes(normalizedTitle)) score = 55;
      }

      const itemYear = Number(String(item.releaseTime || '').match(/\d{4}/)?.[0] || 0);
      if (year && itemYear === year) score += 20;
      else if (year && itemYear && Math.abs(year - itemYear) > 2) score -= 20;

      // Prefer the plain/original listing for the initial selection. Dubbed versions remain selectable.
      if (!/[\[(][^\])]*(hindi|english|tamil|telugu|dub|multi)[^\])]*[\])]/i.test(rawTitle)) score += 3;
      return { item, score };
    })
    .filter(({ score }) => score > 0);

  const exactMatches = ranked.filter(({ item }) => normalize(item.title || '') === wanted);
  return (exactMatches.length > 0 ? exactMatches : ranked)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ item }) => item);
}

export function movieBoxSourceLabel(item: MovieBoxItem): string {
  const title = item.title || 'MovieBox source';
  const edition = title.match(/[\[(]([^\])]+)[\])]/)?.[1];
  return edition ? `${edition} · ${title}` : title;
}

export function movieBoxMediaType(item: MovieBoxItem): 'movie' | 'tv' {
  const type = Number(item.subjectType);
  return type === 2 || type === 7 ? 'tv' : 'movie';
}

export function movieBoxTypeLabel(item: MovieBoxItem): string {
  const type = Number(item.subjectType);
  if (type === 2) return 'Series';
  if (type === 7) return 'Short TV';
  return 'Movie';
}
