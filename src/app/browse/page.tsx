import HeroBanner from '@/components/home/HeroBanner';
import ContinueWatchingRow from '@/components/home/ContinueWatchingRow';
import CollectionRow from '@/components/home/CollectionRow';
import MovieBoxCollectionRow from '@/components/home/MovieBoxCollectionRow';
import { getMovieBoxHomeSections, getMovieBoxRankingsSections } from '@/lib/movieboxServer';
import { MovieBoxHomeSection } from '@/lib/movieboxClient';
import { tmdb } from '@/lib/tmdb';
import { MediaItem } from '@/types/tmdb.types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/* ─────────────────────────────────────────────────────────
   Categorisation — StremioTV browse collections

   Primary source: the bundled MovieBox backend `/home`
   endpoint, whose section order is:

   IN Banner · Hot Short TV · Trending Now · Free Now! ·
   Cinema · Cricket Viral Shorts · Coming Soon ·
   Family Movies in Hindi · Hindi, English and Numbers ·
   Preschool Songs & Early Learning · Indian Stars ·
   Bollywood · South Indian · Hollywood · Indian Drama ·
   Top Anime · Original K-Dramas · Original C-Dramas ·
   Original Western TV · Popular Movie and TV Series

   The TMDB collections below are only a fallback when the
   MovieBox backend is unreachable.
   ───────────────────────────────────────────────────────── */
interface Collection {
  id: string;
  title: string;
  type: 'movie' | 'tv' | 'all';
  fetch: () => Promise<{ results: MediaItem[] }>;
  accent: 'red' | 'purple' | 'gold' | 'cyan';
}

const EMPTY = { page: 1, results: [] as MediaItem[], total_pages: 1, total_results: 0 };

const safeFetch = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
  try { return await p; } catch (e) { console.error('browse collection fetch failed:', e); return fallback; }
};

const FALLBACK_ACCENTS: Collection['accent'][] = ['red', 'purple', 'gold', 'cyan'];

const FALLBACK_COLLECTIONS: Collection[] = [
  { id: 'hot-short-tv', title: 'Hot Short TV', type: 'tv', fetch: () => tmdb.discover('tv', { with_runtime_lte: '45', sort_by: 'popularity.desc' }), accent: 'red' },
  { id: 'trending-now', title: 'Trending Now', type: 'all', fetch: () => tmdb.getTrending('all', 'day'), accent: 'red' },
  { id: 'free-now', title: 'Free Now!', type: 'movie', fetch: () => tmdb.getTopRated('movie'), accent: 'gold' },
  { id: 'cinema', title: 'Cinema', type: 'movie', fetch: () => tmdb.getMovies('now_playing'), accent: 'purple' },
  { id: 'cricket-shorts', title: 'Cricket Viral Shorts', type: 'movie', fetch: () => tmdb.search('cricket'), accent: 'red' },
  { id: 'coming-soon', title: 'Coming Soon', type: 'movie', fetch: () => tmdb.discover('movie', { primary_release_date_gte: new Date().toISOString().split('T')[0], sort_by: 'primary_release_date.asc' }), accent: 'purple' },
  { id: 'family-hindi', title: 'Family Movies in Hindi', type: 'movie', fetch: () => tmdb.discover('movie', { with_original_language: 'hi', with_genres: '16,10751', sort_by: 'popularity.desc' }), accent: 'gold' },
  { id: 'hindi-english-numbers', title: 'Hindi, English and Numbers', type: 'tv', fetch: () => tmdb.discover('tv', { with_original_language: 'hi', with_genres: '10762', sort_by: 'popularity.desc' }), accent: 'cyan' },
  { id: 'preschool-songs', title: 'Preschool Songs & Early Learning', type: 'tv', fetch: () => tmdb.search('nursery rhymes'), accent: 'cyan' },
  { id: 'trending-baby-songs', title: 'Trending Baby Songs & Rhymes', type: 'tv', fetch: () => tmdb.search('baby songs'), accent: 'cyan' },
  { id: 'indian-stars', title: 'Indian Stars', type: 'movie', fetch: () => tmdb.discover('movie', { with_original_language: 'hi', sort_by: 'popularity.desc' }), accent: 'gold' },
  { id: 'bollywood', title: 'Bollywood', type: 'movie', fetch: () => tmdb.getBollywood(), accent: 'red' },
  { id: 'south-indian', title: 'South Indian', type: 'movie', fetch: () => tmdb.discover('movie', { with_original_languages: 'ta,te,ml,kn', sort_by: 'popularity.desc' }), accent: 'purple' },
  { id: 'hollywood', title: 'Hollywood', type: 'movie', fetch: () => tmdb.discover('movie', { with_original_language: 'en', sort_by: 'popularity.desc' }), accent: 'gold' },
  { id: 'indian-drama', title: 'Indian Drama', type: 'tv', fetch: () => tmdb.discover('tv', { with_original_language: 'hi', sort_by: 'popularity.desc' }), accent: 'red' },
  { id: 'top-anime', title: 'Top Anime', type: 'tv', fetch: () => tmdb.getAnime(), accent: 'purple' },
  { id: 'original-k-dramas', title: 'Original K-Dramas', type: 'tv', fetch: () => tmdb.discover('tv', { with_original_language: 'ko', sort_by: 'popularity.desc' }), accent: 'red' },
  { id: 'original-c-dramas', title: 'Original C-Dramas', type: 'tv', fetch: () => tmdb.discover('tv', { with_original_language: 'zh', sort_by: 'popularity.desc' }), accent: 'red' },
  { id: 'original-western-tv', title: 'Original Western TV', type: 'tv', fetch: () => tmdb.discover('tv', { with_original_language: 'en', sort_by: 'popularity.desc' }), accent: 'purple' },
  { id: 'popular-series', title: 'Popular Movie and TV Series', type: 'all', fetch: () => tmdb.getTrending('all', 'week'), accent: 'gold' },
  { id: 'top-rankings', title: 'Top Rankings', type: 'movie', fetch: () => tmdb.getTopRated('movie'), accent: 'red' },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'collection';
}

export default async function BrowsePage() {
  const [trendingRes, homeSections, rankingsSections] = await Promise.all([
    safeFetch(tmdb.getTrending('all', 'week'), EMPTY),
    safeFetch(getMovieBoxHomeSections(), [] as MovieBoxHomeSection[]),
    safeFetch(getMovieBoxRankingsSections(), [] as MovieBoxHomeSection[]),
  ]);

  const trending = trendingRes?.results || [];
  const heroItems = trending
    .filter((item: MediaItem) => item.backdrop_path && item.popularity > 20)
    .sort((a: MediaItem, b: MediaItem) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 8);

  const useMovieBoxSections = Array.isArray(homeSections) && homeSections.length > 0;

  let fallbackById = new Map<string, MediaItem[]>();
  if (!useMovieBoxSections) {
    const results = await Promise.all(
      FALLBACK_COLLECTIONS.map((c) => safeFetch(c.fetch(), EMPTY).then((r) => ({ id: c.id, results: r.results || [] })))
    );
    fallbackById = new Map(results.map((r) => [r.id, r.results]));
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--sv-bg-primary)]">
      {/* ─── IN Banner / Hero ─── */}
      <HeroBanner items={heroItems} />

      <div className="relative z-10 mt-8 pb-24 md:pb-16">
        {/* Continue watching */}
        <ContinueWatchingRow />

        {useMovieBoxSections ? (
          [...homeSections, ...rankingsSections].map((section: MovieBoxHomeSection, sectionIndex: number) => {
            const seen = new Set<string>();
            const items = (section.items || []).filter((item) => {
              const subjectId = String(item.subjectId || item.id || '');
              const itemTitle = String(item.title || '').trim();
              if (!subjectId || !itemTitle || itemTitle.toLowerCase() === 'unknown' || seen.has(subjectId)) return false;
              seen.add(subjectId);
              return true;
            });
            if (!items.length) return null;

            const accent = FALLBACK_ACCENTS[sectionIndex % FALLBACK_ACCENTS.length];
            return (
              <MovieBoxCollectionRow
                key={`${section.title}-${sectionIndex}`}
                title={section.title}
                items={items}
                accent={accent}
                ranked={section.title.trim().toLowerCase().includes('top rankings')}
                seeAllHref={`#collection-${slugify(section.title)}`}
              />
            );
          })
        ) : (
          FALLBACK_COLLECTIONS.map((collection) => {
            const items = fallbackById.get(collection.id) || [];
            const familySafe = items.filter((item: MediaItem) => {
              if ('adult' in item && item.adult) return false;
              const isMovie = 'title' in item;
              const t = (isMovie ? item.title : item.name || '').toLowerCase();
              return !/(porn|xxx|sex|nsfw|18\+)/i.test(t);
            });
            if (!familySafe.length) return null;

            return (
              <CollectionRow
                key={collection.id}
                title={collection.title}
                items={familySafe}
                accent={collection.accent}
                seeAllHref={`/search?q=${encodeURIComponent(collection.title)}`}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
