import type { MovieBoxHomeSection, MovieBoxItem } from '@/lib/movieboxClient';

export const MOVIEBOX_SERVER_URL = (
  process.env.MOVIEBOX_API_URL ||
  process.env.NEXT_PUBLIC_MOVIEBOX_API_URL ||
  'http://127.0.0.1:8000'
).replace(/\/$/, '');

function parseJsonSafe<T>(text: string): T {
  const safe = text.replace(/([:\\[,]\s*)(-?\d{16,})(?=\s*[\],}])/g, '\"\"');
  return JSON.parse(safe) as T;
}
async function fetchJsonSafe<T>(response: Response): Promise<T> {
  return parseJsonSafe<T>(await response.text());
}
export async function searchMovieBoxServer(query: string): Promise<MovieBoxItem[]> {
  const url = new URL(`${MOVIEBOX_SERVER_URL}/search`);
  url.searchParams.set('q', query);

  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`MovieBox backend returned ${response.status}`);

  const payload = await fetchJsonSafe<any>(response);
  const items = payload?.data?.items ?? payload?.items ?? [];
  if (!Array.isArray(items)) throw new Error('MovieBox backend returned an invalid search payload');
  return items as MovieBoxItem[];
}

function normalizeMovieBoxSections(raw: unknown): MovieBoxHomeSection[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((section) => {
      const item = (section ?? {}) as { title?: unknown; type?: unknown; items?: unknown };
      return {
        title: String(item.title || '').trim(),
        type: item.type as MovieBoxHomeSection['type'],
        items: Array.isArray(item.items) ? (item.items as MovieBoxItem[]) : [],
      };
    })
    .filter((section: MovieBoxHomeSection) => section.title && section.items.length > 0);
}

export async function getMovieBoxHomeSections(): Promise<MovieBoxHomeSection[]> {
  const response = await fetch(`${MOVIEBOX_SERVER_URL}/home`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`MovieBox home request failed (${response.status})`);

  const payload = await fetchJsonSafe<any>(response);
  return normalizeMovieBoxSections(payload?.data?.list ?? payload?.list ?? []);
}

export async function getMovieBoxRankingsSections(): Promise<MovieBoxHomeSection[]> {
  const response = await fetch(`${MOVIEBOX_SERVER_URL}/rankings`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`MovieBox rankings request failed (${response.status})`);

  const payload = await fetchJsonSafe<any>(response);
  return normalizeMovieBoxSections(payload?.data ?? payload?.list ?? []);
}
