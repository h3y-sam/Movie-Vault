import { redirect } from 'next/navigation';

interface EmbedPageProps {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<{ s?: string; e?: string; season?: string; episode?: string; play?: string }>;
}

export default async function StandaloneEmbedPage({ params, searchParams }: EmbedPageProps) {
  const { type, id } = await params;
  const query = await searchParams;
  const mediaType = type === 'tv' ? 'tv' : 'movie';
  const url = new URL(`/watch/${mediaType}/${encodeURIComponent(id)}`, 'http://localhost');
  const season = query.s || query.season;
  const episode = query.e || query.episode;
  if (season) url.searchParams.set('season', season);
  if (episode) url.searchParams.set('episode', episode);
  if (query.play) url.searchParams.set('play', query.play);

  redirect(`${url.pathname}${url.search}`);
}
