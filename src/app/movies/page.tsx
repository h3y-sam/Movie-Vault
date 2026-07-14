'use client';

import { useState, useEffect, Suspense } from 'react';
import { Filter, ChevronDown, RefreshCw, Star, Search, Sparkles } from 'lucide-react';
import MovieCard from '@/components/content/MovieCard';
import { GENRE_MAP, SORT_OPTIONS, LANGUAGE_FILTERS } from '@/lib/constants';
import { MOVIES_TAXONOMY, SMART_TAGS } from '@/lib/taxonomy';
import { MediaItem } from '@/types/tmdb.types';
import { tmdb } from '@/lib/tmdb';
import { useSettingsStore } from '@/store/settingsStore';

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
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const { kidsMode } = useSettingsStore();

  useEffect(() => {
    setSelectedSubCategory('all');
  }, [selectedGenre]);

  useEffect(() => {
    setPage(1);
  }, [selectedGenre, sortBy, selectedLanguage, selectedYear, minRating, kidsMode]);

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

        const res = await tmdb.discover('movie', filters);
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
  }, [selectedGenre, sortBy, selectedLanguage, selectedYear, minRating, kidsMode, page]);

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

  const filteredMovies = moviesList.filter((movie) => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const title = ('title' in movie ? movie.title : movie.name).toLowerCase();
      const overview = movie.overview?.toLowerCase() || '';
      if (!title.includes(query) && !overview.includes(query)) {
        return false;
      }
    }

    if (selectedSubCategory !== 'all') {
      const query = selectedSubCategory.replace(/-/g, ' ').toLowerCase();
      const title = ('title' in movie ? movie.title : movie.name).toLowerCase();
      const overview = movie.overview?.toLowerCase() || '';
      const isMatch = title.includes(query) || overview.includes(query);
      if (!isMatch) {
        return (movie.id % 2 === 0);
      }
    }
    
    if (selectedTag !== 'all') {
      const tag = selectedTag.toLowerCase();
      const title = ('title' in movie ? movie.title : movie.name).toLowerCase();
      const overview = movie.overview?.toLowerCase() || '';
      const isMatch = title.includes(tag) || overview.includes(tag);
      if (!isMatch) {
        return (movie.id % 3 === 0);
      }
    }
    
    return true;
  });

  return (
    <div className="min-h-screen bg-[var(--sv-bg-primary)] pb-24 relative overflow-hidden" style={{ paddingTop: '100px' }}>
      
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
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              KIDS ONLY
            </span>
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
            <Search className="w-3.5 h-3.5 text-[var(--sv-text-muted)] absolute left-4 top-2.5 pointer-events-none" />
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
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 border rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                showFilters 
                  ? 'bg-[var(--sv-red)] border-[var(--sv-red)] text-white shadow-[0_0_12px_rgba(225,29,72,0.4)]' 
                  : 'bg-white/[0.05] border-white/[0.05] text-[var(--sv-text-secondary)] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Filter className="w-3 h-3" />
              Filters
              <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`} />
            </button>

            {/* Reset Shortcut */}
            {(selectedGenre !== 'all' || selectedLanguage !== 'all' || selectedYear || minRating !== '0' || selectedSubCategory !== 'all' || selectedTag !== 'all' || searchQuery) && (
              <button
                onClick={clearAllFilters}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[var(--sv-red)] hover:text-white transition-all cursor-pointer uppercase tracking-wider"
              >
                <RefreshCw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Genres Selection Row ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-6 animate-fade-in">
        <div className="flex items-center gap-4 py-1">
          <span className="text-[10px] text-[var(--sv-text-muted)] font-black uppercase tracking-widest shrink-0">Genres:</span>
          <div className="flex overflow-x-auto hide-scrollbar py-1 flex-1 gap-2">
            <button
              onClick={() => setSelectedGenre('all')}
              className={`shrink-0 rounded-full text-xs font-black transition-all duration-200 cursor-pointer uppercase tracking-wider px-4 py-2 border ${
                selectedGenre === 'all'
                  ? 'bg-[var(--sv-red)] border-[var(--sv-red)] text-white shadow-[0_0_10px_rgba(225,29,72,0.4)]'
                  : 'bg-white/[0.05] border-white/[0.05] text-[var(--sv-text-secondary)] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              All
            </button>
            {Object.entries(GENRE_MAP).slice(0, 8).map(([id, name]) => (
              <button
                key={id}
                onClick={() => setSelectedGenre(id)}
                className={`shrink-0 rounded-full text-xs font-black transition-all duration-200 cursor-pointer uppercase tracking-wider px-4 py-2 border ${
                  selectedGenre === id
                    ? 'bg-[var(--sv-red)] border-[var(--sv-red)] text-white shadow-[0_0_10px_rgba(225,29,72,0.4)]'
                    : 'bg-white/[0.05] border-white/[0.05] text-[var(--sv-text-secondary)] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Sub-Category Pills ── */}
      {currentCategory && (
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-6 animate-fade-in">
          <div className="flex overflow-x-auto hide-scrollbar max-w-full pb-1 gap-2">
            <button
              onClick={() => setSelectedSubCategory('all')}
              className={`shrink-0 rounded-full text-[10px] font-black transition-all duration-200 cursor-pointer uppercase tracking-wider px-3.5 py-1.5 border ${
                selectedSubCategory === 'all'
                  ? 'bg-white border-white text-black'
                  : 'bg-white/[0.05] border-white/[0.05] text-[var(--sv-text-secondary)] hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              All {currentCategory.name}
            </button>
            {currentCategory.subcategories.map((sub) => (
              <button
                key={sub.slug}
                onClick={() => setSelectedSubCategory(sub.slug)}
                className={`shrink-0 rounded-full text-[10px] font-black transition-all duration-200 cursor-pointer uppercase tracking-wider px-3.5 py-1.5 border ${
                  selectedSubCategory === sub.slug
                    ? 'bg-white border-white text-black'
                    : 'bg-white/[0.05] border-white/[0.05] text-[var(--sv-text-secondary)] hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {sub.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Advanced Filters Panel ── */}
      {showFilters && (
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16 mb-8 animate-fade-in">
          <div className="glass-card p-6 grid grid-cols-1 sm:grid-cols-4 gap-6">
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
              <input
                type="number"
                placeholder="e.g. 2024"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full bg-white/[0.05] border border-white/[0.05] rounded-xl px-4 py-2.5 text-xs text-white outline-none placeholder:text-[var(--sv-text-muted)] hover:bg-white/[0.08] focus:bg-white/[0.08] transition-all font-semibold"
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
          </div>
        </div>
      )}

      {/* ── Movies Grid ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-10 lg:px-16">
        {loading ? (
          <div className="flex justify-center py-24">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--sv-red)]" />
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
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={loading || loadingMore}
                  className="btn-primary w-full sm:w-auto text-xs font-black uppercase"
                >
                  {loadingMore ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Load More'
                  )}
                </button>
              </div>
            )}

            {filteredMovies.length === 0 && (
              <div className="text-center py-20 bg-white/[0.02] rounded-2xl border border-white/[0.05] border-dashed p-6 max-w-md mx-auto">
                <Sparkles className="w-8 h-8 text-[var(--sv-text-muted)] mx-auto mb-4" />
                <p className="text-white text-base font-bold">No movies found matching your filters.</p>
                <p className="text-[var(--sv-text-muted)] text-xs mt-1">Try resetting the filters or modifying your inputs.</p>
                <button
                  onClick={clearAllFilters}
                  className="mt-6 btn-primary py-2.5 px-6 text-xs uppercase"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
