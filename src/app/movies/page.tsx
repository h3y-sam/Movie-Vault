'use client';

import { useState, useEffect, Suspense } from 'react';
import { Filter, ChevronDown, RefreshCw, Star, Search, Sparkles } from 'lucide-react';
import MovieCard from '@/components/content/MovieCard';
import { GENRE_MAP, SORT_OPTIONS, LANGUAGE_FILTERS } from '@/lib/constants';
import { MOVIES_TAXONOMY, SMART_TAGS } from '@/lib/taxonomy';
import { MediaItem } from '@/types/tmdb.types';
import { tmdb } from '@/lib/tmdb';
import { useSettingsStore } from '@/store/settingsStore';
import { filterMediaForMode } from '@/lib/ageRating';
import { Button, Chip, Card, Skeleton, Input } from '@heroui/react';

export default function MoviesPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[#03040a]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#e11d48]" />
      </div>
    }>
      <MoviesContent />
    </Suspense>
  );
}

function MoviesContent() {
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [minRating, setMinRating] = useState<string>('0');
  const [page, setPage] = useState(1);
  
  const [showFilters, setShowFilters] = useState(false);
  const [moviesList, setMoviesList] = useState<MediaItem[]>([]);
  const [genreOptions, setGenreOptions] = useState<Array<{ id: number; name: string }>>(
    Object.entries(GENRE_MAP).map(([id, name]) => ({ id: Number(id), name }))
  );
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const { kidsMode } = useSettingsStore();

  useEffect(() => {
    setSelectedSubCategory('all');
  }, [selectedGenre]);

  useEffect(() => {
    setPage(1);
  }, [selectedGenre, selectedSubCategory, selectedTag, sortBy, selectedLanguage, selectedYear, minRating, kidsMode]);

  useEffect(() => {
    let active = true;
    tmdb
      .getGenres('movie')
      .then((res) => {
        if (active && res?.genres?.length) setGenreOptions(res.genres);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const genre = urlParams.get('genre');
      if (genre) {
        setSelectedGenre(genre);
      }
    }
  }, []);

  useEffect(() => {
    async function loadFilteredData() {
      try {
        if (page === 1) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        const filters: Record<string, string> = {
          sort_by: sortBy,
          page: page.toString(),
        };

        if (selectedGenre !== 'all') {
          filters.with_genres = selectedGenre;
        }

        if (selectedLanguage !== 'all') {
          filters.with_original_language = selectedLanguage;
        }

        if (selectedYear.trim()) {
          filters.primary_release_year = selectedYear;
        }

        if (minRating !== '0') {
          filters['vote_average.gte'] = minRating;
        }

        if (kidsMode) {
          if (selectedGenre !== 'all') {
            filters.with_genres = `${selectedGenre},16`;
          } else {
            filters.with_genres = '16|10751|10762';
          }
        }

        const activeTag = selectedTag !== 'all' ? selectedTag : selectedSubCategory;
        const today = new Date().toISOString().slice(0, 10);
        const tagRules: Record<string, Record<string, string>> = {
          'trending-now': { sort_by: 'popularity.desc' },
          'popular': { sort_by: 'popularity.desc' },
          'top-rated': { sort_by: 'vote_average.desc', 'vote_count.gte': '200' },
          'most-watched': { sort_by: 'popularity.desc' },
          'new-releases': { sort_by: 'primary_release_date.desc', 'primary_release_date.lte': today },
          'coming-soon': { sort_by: 'popularity.desc', 'primary_release_date.gte': today },
          'upcoming': { sort_by: 'popularity.desc', 'primary_release_date.gte': today },
          'classics': { sort_by: 'vote_average.desc', 'primary_release_date.lte': '2005-12-31', 'vote_count.gte': '500' },
          'award-winners': { sort_by: 'vote_average.desc', 'vote_count.gte': '1000' },
          'box-office-hits': { sort_by: 'revenue.desc' },
          'critically-acclaimed': { sort_by: 'vote_average.desc', 'vote_count.gte': '500' },
          'hidden-gems': { sort_by: 'vote_average.desc', 'vote_count.gte': '100', 'vote_count.lte': '1000' },
          'family-night': { sort_by: 'popularity.desc', certification_country: 'US', 'certification.lte': 'PG' },
          'kids': { sort_by: 'popularity.desc', certification_country: 'US', 'certification.lte': 'PG' },
        };
        const rule = activeTag !== 'all' ? tagRules[activeTag] : undefined;
        let res;
        if (rule) {
          res = await tmdb.discover('movie', { ...filters, ...rule });
        } else if (activeTag !== 'all') {
          const query = activeTag.replace(/-/g, ' ').trim();
          const keywordRes = await tmdb.searchKeywords(query);
          const keywordIds = (keywordRes.results || []).map((keyword) => String(keyword.id));
          if (keywordIds.length) {
            filters.with_keywords = keywordIds.join('|');
            res = await tmdb.discover('movie', filters);
          } else {
            const searchRes = await tmdb.search(query, page);
            res = {
              ...searchRes,
              results: (searchRes.results || []).filter((item) => item.media_type === 'movie' || 'title' in item),
            };
          }
        } else {
          res = await tmdb.discover('movie', filters);
        }

        if (page === 1) {
          setMoviesList(res.results || []);
        } else {
          setMoviesList((prev) => [...prev, ...(res.results || [])]);
        }
      } catch (error) {
        console.error('Discover search failed:', error);
        if (page === 1) {
          setMoviesList([]);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    }
    loadFilteredData();
  }, [selectedGenre, selectedSubCategory, selectedTag, sortBy, selectedLanguage, selectedYear, minRating, kidsMode, page]);

  const clearAllFilters = () => {
    setSelectedGenre('all');
    setSelectedSubCategory('all');
    setSelectedTag('all');
    setSearchQuery('');
    setSortBy('popularity.desc');
    setSelectedLanguage('all');
    setSelectedYear('');
    setMinRating('0');
    setPage(1);
  };

  const currentCategory = MOVIES_TAXONOMY.find((cat) => {
    if (selectedGenre === '28') return cat.slug === 'action-adventure';
    if (selectedGenre === '35') return cat.slug === 'comedies';
    if (selectedGenre === '18') return cat.slug === 'dramas';
    if (selectedGenre === '27') return cat.slug === 'horror';
    if (selectedGenre === '878') return cat.slug === 'sci-fi-fantasy';
    if (selectedGenre === '10749') return cat.slug === 'romance';
    if (selectedGenre === '53') return cat.slug === 'thriller-mystery';
    if (selectedGenre === '99') return cat.slug === 'documentaries';
    if (selectedGenre === '10751') return cat.slug === 'family';
    return false;
  });

  const rawFilteredMovies = moviesList.filter((movie) => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const title = ('title' in movie ? movie.title : movie.name).toLowerCase();
      const overview = movie.overview?.toLowerCase() || '';
      if (!title.includes(query) && !overview.includes(query)) {
        return false;
      }
    }

    return true;
  });

  const filteredMovies = filterMediaForMode(rawFilteredMovies, kidsMode);

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-x-hidden" style={{ paddingTop: '100px' }}>
      
      {/* Background orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bg-orb bg-orb-red w-[500px] h-[400px] opacity-20 -top-20 right-0" />
        <div className="bg-orb bg-orb-purple w-[400px] h-[350px] opacity-15 bottom-20 left-0" />
      </div>

      {/* ── Page Header ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-10 animate-fade-in">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight">Movies</h1>
          {kidsMode && (
            <Chip size="sm" variant="soft" color="success" className="font-black uppercase tracking-wider">
              KIDS ONLY
            </Chip>
          )}
        </div>
        <p className="text-[var(--sv-text-secondary)] text-sm mt-1.5 max-w-xl">
          Explore Hollywood blockbusters, independent gems, and international cinema.
        </p>
      </div>

      {/* ── Search & Actions Bar ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-8 animate-fade-in">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.05] pb-5">
          
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Search movies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.05] border border-white/[0.05] focus:border-[var(--sv-violet)]/40 rounded-full pl-10 pr-4 py-2 text-xs text-white placeholder:text-[var(--sv-text-muted)] outline-none hover:bg-white/[0.08] focus:bg-white/[0.08] transition-all font-semibold"
            />
            <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] absolute left-3.5 top-2.5 pointer-events-none" />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3 flex-wrap">
            
            {/* Sort Selector */}
            <div className="relative bg-white/[0.05] border border-white/[0.05] hover:bg-white/[0.08] rounded-full transition-all">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-4 pr-9 py-2 text-xs font-bold uppercase tracking-wider text-white appearance-none cursor-pointer outline-none bg-transparent"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[var(--sv-bg-card)] text-white">
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--sv-text-muted)] absolute right-3.5 top-2.5 pointer-events-none" />
            </div>

            {/* Filter Toggle */}
            <Button
              onPress={() => setShowFilters(!showFilters)}
              size="sm"
              variant={showFilters ? 'primary' : 'ghost'}
              className={`rounded-full px-4 font-bold uppercase tracking-wider ${
                showFilters 
                  ? 'bg-[var(--sv-red)] text-white shadow-lg shadow-red-900/30' 
                  : 'bg-white/[0.05] border border-white/[0.05] text-[var(--sv-text-secondary)] hover:text-white'
              }`}
            >
              <Filter className="w-3 h-3" />
              Filters
              <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`} />
            </Button>

            {/* Reset Shortcut */}
            {(selectedGenre !== 'all' || selectedLanguage !== 'all' || selectedYear || minRating !== '0' || selectedSubCategory !== 'all' || selectedTag !== 'all' || searchQuery) && (
              <Button
                onPress={clearAllFilters}
                size="sm"
                variant="ghost"
                className="text-xs font-bold text-[var(--sv-red)] hover:text-white uppercase tracking-wider"
              >
                <RefreshCw className="w-3 h-3" />
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ── Genres Selection Row ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-6 animate-fade-in">
        <div className="flex items-center gap-4 py-1">
          <span className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest shrink-0">Genres:</span>
          <div className="flex overflow-x-auto hide-scrollbar py-1 flex-1 gap-2">
            <Button
              onPress={() => setSelectedGenre('all')}
              size="sm"
              variant={selectedGenre === 'all' ? 'primary' : 'ghost'}
              className={`shrink-0 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                selectedGenre === 'all'
                  ? 'bg-red-600 text-white shadow-sm shadow-red-600/30'
                  : 'bg-white/5 border border-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
              }`}
            >
              All
            </Button>
            {genreOptions.slice(0, 8).map((genre) => (
              <Button
                key={genre.id}
                onPress={() => setSelectedGenre(String(genre.id))}
                size="sm"
                variant={selectedGenre === String(genre.id) ? 'primary' : 'ghost'}
                className={`shrink-0 rounded-full text-xs font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
                  selectedGenre === String(genre.id)
                    ? 'bg-red-600 text-white shadow-sm shadow-red-600/30'
                    : 'bg-white/5 border border-white/5 text-neutral-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {genre.name}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Sub-Category Pills ── */}
      {currentCategory && (
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-6 animate-fade-in">
          <div className="flex overflow-x-auto hide-scrollbar max-w-full pb-1 gap-2">
            <Button
              onPress={() => setSelectedSubCategory('all')}
              size="sm"
              variant={selectedSubCategory === 'all' ? 'primary' : 'ghost'}
              className={`shrink-0 rounded-full text-[10px] font-black uppercase tracking-wider ${
                selectedSubCategory === 'all'
                  ? 'bg-white text-black'
                  : 'bg-white/[0.05] border border-white/[0.05] text-[var(--sv-text-secondary)] hover:text-white'
              }`}
            >
              All {currentCategory.name}
            </Button>
            {currentCategory.subcategories.map((sub) => (
              <Button
                key={sub.slug}
                onPress={() => setSelectedSubCategory(sub.slug)}
                size="sm"
                variant={selectedSubCategory === sub.slug ? 'primary' : 'ghost'}
                className={`shrink-0 rounded-full text-[10px] font-black uppercase tracking-wider ${
                  selectedSubCategory === sub.slug
                    ? 'bg-white text-black'
                    : 'bg-white/[0.05] border border-white/[0.05] text-[var(--sv-text-secondary)] hover:text-white'
                }`}
              >
                {sub.name}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* ── Advanced Filters Panel ── */}
      {showFilters && (
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-8 animate-fade-in">
          <Card variant="transparent" className="glass-card p-6 grid grid-cols-1 sm:grid-cols-4 gap-6">
            {/* Language */}
            <div className="space-y-2">
              <label className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest">Original Language</label>
              <div className="relative bg-white/[0.05] border border-white/[0.05] rounded-xl overflow-hidden hover:bg-white/[0.08] transition-all">
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 text-xs text-white outline-none cursor-pointer bg-transparent"
                >
                  <option value="all" className="bg-[var(--sv-bg-card)]">All Languages</option>
                  {Object.entries(LANGUAGE_FILTERS).map(([key, value]) => (
                    <option key={value.code} value={value.code} className="bg-[var(--sv-bg-card)]">
                      {value.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[var(--sv-text-muted)] absolute right-3 top-3 pointer-events-none" />
              </div>
            </div>

            {/* Release Year */}
            <div className="space-y-2">
              <label className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest">Release Year</label>
              <Input
                type="number"
                placeholder="e.g. 2024"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full bg-white/[0.05] border border-white/[0.05] rounded-xl px-4 py-2.5 text-xs text-white"
                min="1950"
                max="2027"
              />
            </div>

            {/* Minimum Rating */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest">Minimum Rating</label>
                <span className="text-xs text-[var(--sv-gold)] font-bold flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-sv-gold" />
                  {minRating}+ Rating
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="9"
                step="1"
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="w-full accent-[var(--sv-red)] cursor-pointer bg-white/10 h-1.5 rounded-lg appearance-none"
              />
            </div>

            {/* Smart Tags Mood */}
            <div className="space-y-2">
              <label className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest">Vibe / Mood</label>
              <div className="relative bg-white/[0.05] border border-white/[0.05] rounded-xl overflow-hidden hover:bg-white/[0.08] transition-all">
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 text-xs text-white outline-none cursor-pointer bg-transparent"
                >
                  <option value="all" className="bg-[var(--sv-bg-card)]">Any Vibe</option>
                  {SMART_TAGS.mood.map((tag) => (
                    <option key={tag} value={tag} className="bg-[var(--sv-bg-card)]">
                      {tag}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-[var(--sv-text-muted)] absolute right-3 top-3.5 pointer-events-none" />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ── Movies Grid ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] w-full rounded-xl bg-white/5" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-5">
              {filteredMovies.map((movie, index) => (
                <MovieCard key={`movie-${movie.id}-${index}`} item={movie} index={index} />
              ))}
            </div>

            {filteredMovies.length > 0 && (
              <div className="flex items-center justify-center mt-12">
                <Button
                  onPress={() => setPage((p) => p + 1)}
                  isDisabled={loading || loadingMore}
                  isPending={loadingMore}
                  size="lg"
                  className="bg-[var(--sv-red)] text-white font-black uppercase text-xs w-full sm:w-auto shadow-lg shadow-red-900/30"
                >
                  Load More
                </Button>
              </div>
            )}

            {filteredMovies.length === 0 && (
              <Card variant="transparent" className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/[0.05] border-dashed p-6 max-w-md mx-auto">
                <Sparkles className="w-8 h-8 text-[var(--sv-text-muted)] mx-auto mb-4" />
                <p className="text-white text-base font-bold">No movies found matching your filters.</p>
                <p className="text-[var(--sv-text-muted)] text-xs mt-1">Try resetting the filters or modifying your inputs.</p>
                <Button
                  onPress={clearAllFilters}
                  size="md"
                  className="mt-6 bg-[var(--sv-red)] text-white font-bold uppercase text-xs"
                >
                  Clear Filters
                </Button>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
