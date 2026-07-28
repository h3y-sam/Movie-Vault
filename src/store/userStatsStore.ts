import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: number; // 0 to 100
  category: 'movies' | 'tv' | 'time' | 'special';
}

export interface WatchedItem {
  id: number;
  title: string;
  mediaType: 'movie' | 'tv';
  watchedAt: number;
  genreIds?: number[];
}

interface UserStatsState {
  totalWatchTimeMinutes: number;
  watchedCount: number;
  movieCount: number;
  tvCount: number;
  history: WatchedItem[];
  genreCounts: Record<string, number>;
  unlockedBadgeIds: string[];

  // Actions
  recordWatch: (item: { id: number; title: string; mediaType: 'movie' | 'tv'; genreIds?: number[] }) => void;
  addWatchTime: (minutes: number) => void;
  getBadges: () => Badge[];
}

const ALL_BADGES: Omit<Badge, 'unlocked' | 'progress'>[] = [
  {
    id: 'first_stream',
    title: 'First Stream',
    description: 'Played your very first movie or TV episode on StreamVault',
    icon: 'Play',
    category: 'special',
  },
  {
    id: 'cinephile_beginner',
    title: 'Cinephile Apprentice',
    description: 'Watched 5 movies or shows',
    icon: 'Film',
    category: 'movies',
  },
  {
    id: 'cinephile_master',
    title: 'Cinephile Supreme',
    description: 'Watched 25 movies or shows',
    icon: 'Crown',
    category: 'movies',
  },
  {
    id: 'binge_master',
    title: 'Binge Boss',
    description: 'Streamed 10+ TV episodes',
    icon: 'Tv',
    category: 'tv',
  },
  {
    id: 'marathon_runner',
    title: 'Marathon Runner',
    description: 'Accumulated 10+ hours of watch time',
    icon: 'Clock',
    category: 'time',
  },
  {
    id: 'night_owl',
    title: 'Midnight Streamer',
    description: 'Watched a movie after midnight (12 AM - 4 AM)',
    icon: 'Moon',
    category: 'special',
  },
];

export const useUserStatsStore = create<UserStatsState>()(
  persist(
    (set, get) => ({
      totalWatchTimeMinutes: 0,
      watchedCount: 0,
      movieCount: 0,
      tvCount: 0,
      history: [],
      genreCounts: {},
      unlockedBadgeIds: [],

      recordWatch: ({ id, title, mediaType, genreIds }) => {
        const state = get();
        const existingIndex = state.history.findIndex((h) => h.id === id && h.mediaType === mediaType);
        
        let newHistory = [...state.history];
        const now = Date.now();

        if (existingIndex >= 0) {
          newHistory[existingIndex] = { ...newHistory[existingIndex], watchedAt: now };
        } else {
          newHistory.unshift({ id, title, mediaType, watchedAt: now, genreIds });
        }

        const movieCount = newHistory.filter((h) => h.mediaType === 'movie').length;
        const tvCount = newHistory.filter((h) => h.mediaType === 'tv').length;
        const watchedCount = newHistory.length;

        // Check for newly unlocked badges
        const unlocked = [...state.unlockedBadgeIds];
        const currentHour = new Date().getHours();

        if (watchedCount >= 1 && !unlocked.includes('first_stream')) unlocked.push('first_stream');
        if (watchedCount >= 5 && !unlocked.includes('cinephile_beginner')) unlocked.push('cinephile_beginner');
        if (watchedCount >= 25 && !unlocked.includes('cinephile_master')) unlocked.push('cinephile_master');
        if (tvCount >= 10 && !unlocked.includes('binge_master')) unlocked.push('binge_master');
        if (currentHour >= 0 && currentHour < 4 && !unlocked.includes('night_owl')) unlocked.push('night_owl');

        set({
          history: newHistory.slice(0, 100), // Keep recent 100
          watchedCount,
          movieCount,
          tvCount,
          unlockedBadgeIds: unlocked,
        });
      },

      addWatchTime: (minutes) => {
        const state = get();
        const newTotal = state.totalWatchTimeMinutes + minutes;
        const unlocked = [...state.unlockedBadgeIds];

        if (newTotal >= 600 && !unlocked.includes('marathon_runner')) {
          unlocked.push('marathon_runner');
        }

        set({
          totalWatchTimeMinutes: newTotal,
          unlockedBadgeIds: unlocked,
        });
      },

      getBadges: () => {
        const state = get();
        return ALL_BADGES.map((badge) => {
          const unlocked = state.unlockedBadgeIds.includes(badge.id);
          let progress = 0;

          if (badge.id === 'first_stream') progress = Math.min(100, (state.watchedCount / 1) * 100);
          else if (badge.id === 'cinephile_beginner') progress = Math.min(100, (state.watchedCount / 5) * 100);
          else if (badge.id === 'cinephile_master') progress = Math.min(100, (state.watchedCount / 25) * 100);
          else if (badge.id === 'binge_master') progress = Math.min(100, (state.tvCount / 10) * 100);
          else if (badge.id === 'marathon_runner') progress = Math.min(100, (state.totalWatchTimeMinutes / 600) * 100);
          else if (badge.id === 'night_owl') progress = unlocked ? 100 : 0;

          return {
            ...badge,
            unlocked,
            progress: Math.round(progress),
          };
        });
      },
    }),
    {
      name: 'streamvault-user-stats',
    }
  )
);
