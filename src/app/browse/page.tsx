import HeroBanner from '@/components/home/HeroBanner';
import ContentRow from '@/components/home/ContentRow';
import TopTenRow from '@/components/home/TopTenRow';
import ContinueWatchingRow from '@/components/home/ContinueWatchingRow';
import MoodPicker from '@/components/home/MoodPicker';
import { tmdb } from '@/lib/tmdb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function BrowsePage() {
  // Safe helper to prevent any single TMDB failure from crashing the entire page
  const safeFetch = async <T,>(fetchPromise: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fetchPromise;
    } catch (error) {
      console.error('Browse Page TMDB API Fetch Failure:', error);
      return fallback;
    }
  };

  const emptyFallback = { page: 1, results: [] as any[], total_pages: 1, total_results: 0 };

  const [
    trendingRes,
    moviesRes,
    tvRes,
    topRatedRes,
    bollywoodRes,
    animeRes,
    sciFiRes,
    horrorRes,
    comedyRes,
    romanceRes,
    kDramaRes,
    familyRes,
  ] = await Promise.all([
    safeFetch(tmdb.getTrending(), emptyFallback),
    safeFetch(tmdb.getMovies(), emptyFallback),
    safeFetch(tmdb.getTVShows(), emptyFallback),
    safeFetch(tmdb.getTopRated(), emptyFallback),
    safeFetch(tmdb.getBollywood(), emptyFallback),
    safeFetch(tmdb.getAnime(), emptyFallback),
    safeFetch(tmdb.discover('movie', { with_genres: '878', sort_by: 'popularity.desc' }), emptyFallback),
    safeFetch(tmdb.discover('movie', { with_genres: '27,53', sort_by: 'popularity.desc' }), emptyFallback),
    safeFetch(tmdb.discover('movie', { with_genres: '35', sort_by: 'popularity.desc' }), emptyFallback),
    safeFetch(tmdb.discover('movie', { with_genres: '10749', sort_by: 'popularity.desc' }), emptyFallback),
    safeFetch(tmdb.discover('tv', { with_original_language: 'ko', sort_by: 'popularity.desc' }), emptyFallback),
    safeFetch(tmdb.discover('movie', { with_genres: '16,10751', sort_by: 'popularity.desc' }), emptyFallback),
  ]);

  const trending = trendingRes?.results || [];
  const movies = moviesRes?.results || [];
  const tvShows = tvRes?.results || [];
  const topRated = topRatedRes?.results || [];
  const bollywood = bollywoodRes?.results || [];
  const anime = animeRes?.results || [];
  const sciFi = sciFiRes?.results || [];
  const horror = horrorRes?.results || [];
  const comedy = comedyRes?.results || [];
  const romance = romanceRes?.results || [];
  const kDrama = kDramaRes?.results || [];
  const family = familyRes?.results || [];

  // Select the highest-profile blockbuster titles for the hero banner (dynamic like Netflix/Hotstar)
  const allHeroCandidates = [...trending, ...movies, ...tvShows];
  const uniqueCandidates = Array.from(
    new Map(allHeroCandidates.map((item) => [item.id, item])).values()
  );
  const heroItems = uniqueCandidates
    .filter((item) => item.backdrop_path && item.popularity > 20)
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 8);

  const newReleases = [...movies.slice(0, 6), ...tvShows.slice(0, 4)];
  const actionAdventure = trending.filter((item) => item.genre_ids?.includes(28) || item.genre_ids?.includes(12));

  return (
    <div className="min-h-screen overflow-x-hidden">
      <HeroBanner items={heroItems} />

      <div className="mt-6 relative z-10 pb-24 md:pb-12">
        <MoodPicker />
        <ContinueWatchingRow />

        <ContentRow
          title="🔥 Trending Now"
          items={trending}
          seeAllHref="/movies"
          accent="red"
        />

        <TopTenRow
          title="Top 10 in India Today"
          items={[...bollywood.slice(0, 5), ...trending.slice(0, 5)]}
        />

        <ContentRow
          title="Bollywood Hits"
          items={bollywood}
          seeAllHref="/bollywood"
          accent="gold"
        />

        {sciFi.length > 0 && (
          <ContentRow
            title="🚀 Sci-Fi & Superhero Blockbusters"
            items={sciFi}
            seeAllHref="/movies"
            accent="red"
          />
        )}

        <ContentRow
          title="Popular TV Series"
          items={tvShows}
          seeAllHref="/series"
          accent="purple"
        />

        {horror.length > 0 && (
          <ContentRow
            title="🎃 Horror & Thriller Night"
            items={horror}
            seeAllHref="/movies"
            accent="red"
          />
        )}

        <ContentRow
          title="Top Rated of All Time"
          items={topRated}
          seeAllHref="/movies"
          accent="gold"
        />

        {kDrama.length > 0 && (
          <ContentRow
            title="⛩️ K-Drama & Asian Hits"
            items={kDrama}
            seeAllHref="/series"
            accent="purple"
          />
        )}

        {comedy.length > 0 && (
          <ContentRow
            title="😂 Laugh Out Loud Comedies"
            items={comedy}
            seeAllHref="/movies"
            accent="red"
          />
        )}

        <ContentRow
          title="🎌 Anime"
          items={anime}
          seeAllHref="/anime"
          accent="purple"
        />

        {romance.length > 0 && (
          <ContentRow
            title="❤️ Romantic Favorites"
            items={romance}
            seeAllHref="/movies"
            accent="red"
          />
        )}

        {family.length > 0 && (
          <ContentRow
            title="🍿 Family & Animation Magic"
            items={family}
            seeAllHref="/movies"
            accent="gold"
          />
        )}

        <ContentRow
          title="New Arrivals"
          items={newReleases}
          seeAllHref="/movies"
          accent="red"
        />

        {actionAdventure.length > 0 && (
          <ContentRow
            title="Action & Adventure"
            items={actionAdventure}
            seeAllHref="/movies"
            accent="purple"
          />
        )}
      </div>
    </div>
  );
}
